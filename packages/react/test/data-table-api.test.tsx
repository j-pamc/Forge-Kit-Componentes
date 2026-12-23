// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest';
import { createRef } from 'react';
import { act, render, screen, fireEvent, cleanup, within, waitFor } from '@testing-library/react';
import {
  DataTable,
  ConfirmProvider,
  type DataTableColumn,
  type DataTableHandle,
  type DataTableLoader
} from '../src';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.useRealTimers();
});

type Person = { id: string; name: string; age: number };

const ALL: Person[] = Array.from({ length: 25 }, (_, index) => ({
  id: `p${index + 1}`,
  name: `Person ${String(index + 1).padStart(2, '0')}`,
  age: 20 + index
}));

const columns: DataTableColumn<Person>[] = [
  { id: 'name', header: 'Name', cell: (row) => row.name, sortable: true, sortValue: (row) => row.name },
  { id: 'age', header: 'Age', cell: (row) => row.age, sortable: true, sortValue: (row) => row.age }
];

const bodyRows = (container: HTMLElement) => container.querySelectorAll('tbody tr');
const firstCell = (container: HTMLElement) => bodyRows(container)[0]?.querySelector('td')?.textContent;

const makeLoader = () =>
  vi.fn<DataTableLoader<Person>>(async (query) => {
    const rows = [...ALL];
    if (query.sort) {
      const factor = query.sort.direction === 'asc' ? 1 : -1;
      rows.sort((a, b) => (a.age - b.age) * factor);
    }
    return {
      rows: rows.slice((query.page - 1) * query.pageSize, query.page * query.pageSize),
      total: rows.length
    };
  });

// The menu opens synchronously on click, so getBy is enough — no findBy polling.
const openRowMenu = (container: HTMLElement, label: string) => {
  fireEvent.click(within(bodyRows(container)[0] as HTMLElement).getByRole('button', { name: /actions/i }));
  fireEvent.click(screen.getByRole('menuitem', { name: label }));
};

/** The loader is scheduled with setTimeout(0); advance fake time instead of sleeping. */
const advanceTimers = async (ms = 0) => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
};

describe('DataTable data as an array', () => {
  it('sorts and pages in the browser without any outside state', () => {
    const { container } = render(
      <DataTable columns={columns} data={ALL} getRowId={(row) => row.id} caption="People" />
    );
    expect(bodyRows(container)).toHaveLength(10);
    fireEvent.click(within(container).getByRole('button', { name: /Age/ }));
    fireEvent.click(within(container).getByRole('button', { name: /Age/ }));
    expect(firstCell(container)).toBe('Person 25');
  });

  it('reports every query change once and honours defaultQuery', async () => {
    const onQueryChange = vi.fn();
    const { container } = render(
      <DataTable
        columns={columns}
        data={ALL}
        getRowId={(row) => row.id}
        defaultQuery={{ pageSize: 5 }}
        onQueryChange={onQueryChange}
      />
    );
    expect(bodyRows(container)).toHaveLength(5);
    fireEvent.click(within(container).getByRole('button', { name: /Age/ }));
    await waitFor(() => expect(onQueryChange).toHaveBeenCalledTimes(1));
    expect(onQueryChange.mock.calls[0]![0]).toMatchObject({
      page: 1,
      pageSize: 5,
      sort: { columnId: 'age', direction: 'asc' }
    });
  });
});

describe('DataTable data as a loader', () => {
  it('loads the first page, shows the total and loads the next page', async () => {
    const load = makeLoader();
    const { container } = render(
      <DataTable columns={columns} data={load} getRowId={(row) => row.id} caption="People" />
    );
    await waitFor(() => expect(bodyRows(container)).toHaveLength(10));
    expect(load).toHaveBeenCalledTimes(1);
    expect(load.mock.calls[0]![0]).toMatchObject({ page: 1, pageSize: 10 });
    fireEvent.click(screen.getByRole('button', { name: /next/i }));
    await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
    expect(load.mock.calls[1]![0].page).toBe(2);
    await waitFor(() => expect(firstCell(container)).toBe('Person 11'));
  });

  it('asks the loader for a sorted first page after a sort click', async () => {
    const load = makeLoader();
    const { container } = render(<DataTable columns={columns} data={load} getRowId={(row) => row.id} />);
    await waitFor(() => expect(bodyRows(container)).toHaveLength(10));
    fireEvent.click(within(container).getByRole('button', { name: /Age/ }));
    await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
    expect(load.mock.calls[1]![0]).toMatchObject({ page: 1, sort: { columnId: 'age', direction: 'asc' } });
  });

  it('shows the error state and retries the loader', async () => {
    const load = vi
      .fn<DataTableLoader<Person>>()
      .mockRejectedValueOnce(new Error('Server down'))
      .mockResolvedValue({ rows: ALL.slice(0, 3), total: 3 });
    const { container } = render(<DataTable columns={columns} data={load} getRowId={(row) => row.id} />);
    await screen.findByText('Server down');
    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    await waitFor(() => expect(bodyRows(container)).toHaveLength(3));
  });

  it.each([
    ['throws before returning a promise', (): never => { throw new Error('Not ready'); }, 'Not ready'],
    ['returns nothing', (): unknown => undefined, 'The request failed'],
    ['resolves without rows', (): unknown => Promise.resolve({}), 'The request failed']
  ] as const)('ends in the error state when the loader %s, and Retry works', async (_name, bad, message) => {
    const load = vi.fn().mockImplementationOnce(bad).mockResolvedValue({ rows: ALL.slice(0, 3), total: 3 });
    const { container } = render(<DataTable columns={columns} data={load as unknown as DataTableLoader<Person>} getRowId={(row) => row.id} />);
    const retry = await screen.findByRole('button', { name: /retry/i });
    expect(screen.getAllByText(message).length).toBeGreaterThan(0);
    fireEvent.click(retry);
    await waitFor(() => expect(bodyRows(container)).toHaveLength(3));
  });

  it('aborts the previous request when a new query replaces it', async () => {
    const signals: AbortSignal[] = [];
    const load: DataTableLoader<Person> = (_query, { signal }) => {
      signals.push(signal);
      if (signals.length === 1) return Promise.resolve({ rows: ALL.slice(0, 10), total: 25 });
      return new Promise(() => {});
    };
    render(<DataTable columns={columns} data={load} getRowId={(row) => row.id} />);
    await screen.findByRole('button', { name: /Age/ });
    fireEvent.click(screen.getByRole('button', { name: /Age/ }));
    await waitFor(() => expect(signals).toHaveLength(2));
    expect(signals[0]!.aborted).toBe(true);
    expect(signals[1]!.aborted).toBe(false);
  });

  it('reload() on the ref runs the loader again', async () => {
    const load = makeLoader();
    const ref = createRef<DataTableHandle>();
    render(<DataTable ref={ref} columns={columns} data={load} getRowId={(row) => row.id} />);
    await waitFor(() => expect(load).toHaveBeenCalledTimes(1));
    ref.current!.reload();
    await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
    expect(ref.current!.getQuery().page).toBe(1);
  });
});

describe('DataTable actions', () => {
  it('runs a promise-returning row action, then reloads the table', async () => {
    const load = makeLoader();
    const run = vi.fn((_row: Person) => Promise.resolve());
    const { container } = render(
      <ConfirmProvider>
        <DataTable
          columns={columns}
          data={load}
          getRowId={(row) => row.id}
          actions={{ row: [{ id: 'open', label: 'Open', run }] }}
        />
      </ConfirmProvider>
    );
    await waitFor(() => expect(bodyRows(container)).toHaveLength(10));
    openRowMenu(container, 'Open');
    await waitFor(() => expect(run).toHaveBeenCalledTimes(1));
    expect(run.mock.calls[0]![0]).toMatchObject({ id: 'p1' });
    await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
  });

  it('does not reload after an action with reload set to false', async () => {
    // Fake timers make the "no later reload" check deterministic and instant: any
    // reload would schedule the loader's setTimeout(0), which we advance below.
    vi.useFakeTimers();
    const load = makeLoader();
    const run = vi.fn((_row: Person) => Promise.resolve());
    const { container } = render(
      <ConfirmProvider>
        <DataTable
          columns={columns}
          data={load}
          getRowId={(row) => row.id}
          actions={{ row: [{ id: 'quiet', label: 'Quiet', reload: false, run }] }}
        />
      </ConfirmProvider>
    );
    await advanceTimers();
    expect(bodyRows(container)).toHaveLength(10);
    openRowMenu(container, 'Quiet');
    expect(run).toHaveBeenCalledTimes(1);
    await advanceTimers(50);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('sends a rejected action to onError and keeps the table', async () => {
    const onError = vi.fn();
    const { container } = render(
      <ConfirmProvider>
        <DataTable
          columns={columns}
          data={ALL}
          getRowId={(row) => row.id}
          actions={{
            row: [{ id: 'fail', label: 'Fail', run: () => Promise.reject(new Error('nope')) }],
            onError
          }}
        />
      </ConfirmProvider>
    );
    openRowMenu(container, 'Fail');
    await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
    expect(onError.mock.calls[0]![1]).toBe('fail');
    expect(bodyRows(container)).toHaveLength(10);
  });
});

describe('DataTable persist', () => {
  it('saves the sort and restores it on the next mount', async () => {
    const first = render(
      <DataTable columns={columns} data={ALL} getRowId={(row) => row.id} persist="people" />
    );
    fireEvent.click(within(first.container).getByRole('button', { name: /Name/ }));
    await waitFor(() => expect(window.localStorage.getItem('fkc:datatable:people')).toContain('"name"'));
    first.unmount();

    const second = render(
      <DataTable columns={columns} data={ALL} getRowId={(row) => row.id} persist="people" />
    );
    await waitFor(() => {
      const saved = JSON.parse(window.localStorage.getItem('fkc:datatable:people')!);
      expect(saved.sort).toEqual({ columnId: 'name', direction: 'asc' });
    });
    expect(firstCell(second.container)).toBe('Person 01');
  });

  it('restoring the saved query does not call onQueryChange', async () => {
    vi.useFakeTimers();
    window.localStorage.setItem(
      'fkc:datatable:quiet',
      JSON.stringify({ sort: { columnId: 'name', direction: 'asc' }, pageSize: 10, filters: {}, globalFilter: '' })
    );
    const onQueryChange = vi.fn();
    const view = render(
      <DataTable columns={columns} data={ALL} getRowId={(row) => row.id} persist="quiet" onQueryChange={onQueryChange} />
    );
    await advanceTimers(20);
    expect(firstCell(view.container)).toBe('Person 01');
    expect(onQueryChange).not.toHaveBeenCalled();
    fireEvent.click(within(view.container).getByRole('button', { name: /Name/ }));
    await advanceTimers();
    expect(onQueryChange).toHaveBeenCalledTimes(1);
  });

  it('ignores corrupt storage and stores nothing without persist', () => {
    window.localStorage.setItem('fkc:datatable:bad', '{not json');
    const { container } = render(
      <DataTable columns={columns} data={ALL} getRowId={(row) => row.id} persist="bad" />
    );
    expect(firstCell(container)).toBe('Person 01');
    cleanup();
    render(<DataTable columns={columns} data={ALL} getRowId={(row) => row.id} />);
    expect(window.localStorage.length).toBe(1);
  });
});

describe('DataTable bulk actions with an array', () => {
  it('gives the bulk action the selected rows of the array', async () => {
    const run = vi.fn((_rows: Person[]) => {});
    const { container } = render(
      <ConfirmProvider>
        <DataTable
          columns={columns}
          data={ALL}
          getRowId={(row) => row.id}
          selection="multiple"
          actions={{ bulk: [{ id: 'go', label: 'Go', run }] }}
        />
      </ConfirmProvider>
    );
    fireEvent.click(within(container).getAllByRole('checkbox')[1]!);
    fireEvent.click(screen.getByRole('button', { name: 'Go' }));
    await waitFor(() => expect(run).toHaveBeenCalledTimes(1));
    expect(run.mock.calls[0]![0].map((row) => row.id)).toEqual(['p1']);
  });
});

describe('DataTable cursor paging and fill', () => {
  const cursorLoader = () =>
    vi.fn<DataTableLoader<Person>>(async (query) => {
      const start = query.cursor ? Number(query.cursor) : 0;
      const rows = ALL.slice(start, start + query.pageSize);
      const next = start + query.pageSize;
      return { rows, nextCursor: next < ALL.length ? String(next) : null };
    });

  it('sends the cursor of the next page and shows Previous and Next without a total', async () => {
    const load = cursorLoader();
    const { container } = render(<DataTable columns={columns} data={load} getRowId={(row) => row.id} />);
    await waitFor(() => expect(bodyRows(container)).toHaveLength(10));
    expect(load.mock.calls[0]![0].cursor).toBeUndefined();
    expect(container.querySelector('.fkc-pagination__status')!.textContent).toBe('Page 1');
    expect(container.querySelector('table')!.getAttribute('aria-rowcount')).toBe('-1');

    fireEvent.click(screen.getByRole('button', { name: /next/i }));
    await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
    expect(load.mock.calls[1]![0]).toMatchObject({ page: 2, cursor: '10' });
    await waitFor(() => expect(firstCell(container)).toBe('Person 11'));

    fireEvent.click(screen.getByRole('button', { name: /next/i }));
    await waitFor(() => expect(load.mock.calls[2]![0]).toMatchObject({ page: 3, cursor: '20' }));
    await waitFor(() => expect(bodyRows(container)).toHaveLength(5));
    expect((screen.getByRole('button', { name: /next/i }) as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: /previous/i }));
    await waitFor(() => expect(load.mock.calls[3]![0]).toMatchObject({ page: 2, cursor: '10' }));
  });

  it('starts again from the first page when the sort changes', async () => {
    const load = cursorLoader();
    const { container } = render(<DataTable columns={columns} data={load} getRowId={(row) => row.id} />);
    await waitFor(() => expect(bodyRows(container)).toHaveLength(10));
    fireEvent.click(screen.getByRole('button', { name: /next/i }));
    await waitFor(() => expect(firstCell(container)).toBe('Person 11'));
    fireEvent.click(within(container).getByRole('button', { name: /Age/ }));
    await waitFor(() => expect(load.mock.calls.at(-1)![0]).toMatchObject({ page: 1, sort: { columnId: 'age', direction: 'asc' } }));
    expect(load.mock.calls.at(-1)![0].cursor).toBeUndefined();
  });

  it('fill marks the root so the rows scroll inside the container', () => {
    const { container } = render(<DataTable columns={columns} data={ALL} getRowId={(row) => row.id} fill />);
    expect(container.querySelector('.fkc-data-table')!.hasAttribute('data-fkc-fill')).toBe(true);
  });
});

describe('DataTable persist in the address', () => {
  afterEach(() => window.history.replaceState(null, '', '/'));

  it('writes the view to the address without adding history entries', async () => {
    const before = window.history.length;
    const { container } = render(
      <DataTable
        columns={columns}
        data={ALL}
        getRowId={(row) => row.id}
        persist={{ key: 'people', storage: 'url' }}
      />
    );
    fireEvent.click(within(container).getByRole('button', { name: /Age/ }));
    await waitFor(() => expect(window.location.search).toContain('people.sort=age%3Aasc'));
    fireEvent.click(screen.getByRole('button', { name: /next/i }));
    await waitFor(() => expect(window.location.search).toContain('people.page=2'));
    expect(window.history.length).toBe(before);
  });

  it('restores page, size and sort from the address', async () => {
    window.history.replaceState(null, '', '/?people.page=2&people.size=5&people.sort=age%3Adesc&other=1');
    const { container } = render(
      <DataTable
        columns={columns}
        data={ALL}
        getRowId={(row) => row.id}
        persist={{ key: 'people', storage: 'url' }}
      />
    );
    await waitFor(() => expect(bodyRows(container)).toHaveLength(5));
    expect(firstCell(container)).toBe('Person 20');
    expect(window.location.search).toContain('other=1');
  });

  it('ignores malformed parameters', async () => {
    window.history.replaceState(null, '', '/?people.page=abc&people.size=-3&people.sort=nonsense');
    const { container } = render(
      <DataTable columns={columns} data={ALL} getRowId={(row) => row.id} persist={{ key: 'people', storage: 'url' }} />
    );
    expect(bodyRows(container)).toHaveLength(10);
    expect(firstCell(container)).toBe('Person 01');
  });
});

describe('DataTable root and error texts', () => {
  it('forwards root DOM props and style to the table root', () => {
    const { container } = render(
      <DataTable
        columns={columns}
        data={ALL}
        getRowId={(row) => row.id}
        id="people-table"
        data-testid="people"
        style={{ maxInlineSize: '40rem' }}
      />
    );
    const root = container.querySelector<HTMLElement>('.fkc-data-table')!;
    expect(root.id).toBe('people-table');
    expect(root.dataset.testid).toBe('people');
    expect(root.style.maxInlineSize).toBe('40rem');
  });

  it('uses the requestFailed text when the loader rejects without a message', async () => {
    const load = vi.fn<DataTableLoader<Person>>().mockRejectedValue({});
    render(
      <DataTable
        columns={columns}
        data={load}
        getRowId={(row) => row.id}
        texts={{ requestFailed: 'Pedido falhou' }}
      />
    );
    expect(await screen.findByText('Pedido falhou')).toBeTruthy();
  });
});
