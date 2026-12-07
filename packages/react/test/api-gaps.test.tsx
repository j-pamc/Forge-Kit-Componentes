/**
 * Audit 2026-11 — API that was missing: AppShell navbar/aside slots
 * and the React FocusScope. (Accordion keeps defaultValue: defaultOpen is reserved for open/onOpenChange.)
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, cleanup, screen, fireEvent, waitFor } from '@testing-library/react';
import { AppShell, DataTable, DatePicker, Sidebar, Select, FocusScope, DialogProvider, useDialog } from '../src';

afterEach(cleanup);

describe('AppShell navbar and aside slots', () => {
  it('keeps the header banner after the navbar when both are supplied', () => {
    render(
      <AppShell navbar={<header aria-label="Top">Nav</header>} header={<span>Head</span>}>
        <p>Body</p>
      </AppShell>
    );
    const row = document.querySelector('.fkc-app-shell__header')!;
    expect(row.tagName).toBe('DIV');
    expect(row.firstElementChild?.tagName).toBe('HEADER');
    expect(row.textContent).toBe('NavHead');
    expect(row.querySelectorAll('header')).toHaveLength(2);
    expect(screen.getByText('Head').closest('header')).not.toBeNull();
    expect(screen.getAllByRole('banner')).toHaveLength(2);
  });

  it('renders the aside as a complementary landmark and flags the shell', () => {
    render(
      <AppShell aside={<span>Related</span>}>
        <p>Body</p>
      </AppShell>
    );
    expect(screen.getByRole('complementary').textContent).toBe('Related');
    expect(document.querySelector('.fkc-app-shell')!.hasAttribute('data-fkc-aside')).toBe(true);
  });
});

describe('FocusScope (React)', () => {
  it('moves focus to the first tabbable on mount and restores it on unmount', () => {
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();
    const { unmount } = render(
      <FocusScope>
        <button type="button">Inside</button>
      </FocusScope>
    );
    expect(document.activeElement?.textContent).toBe('Inside');
    unmount();
    expect(document.activeElement).toBe(opener);
    opener.remove();
  });

  it('does not steal focus with autoFocus={false}', () => {
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();
    render(
      <FocusScope autoFocus={false}>
        <button type="button">Inside</button>
      </FocusScope>
    );
    expect(document.activeElement).toBe(opener);
    opener.remove();
  });
});

describe('dialog.open (useDialog)', () => {
  it('opens a dialog from code and resolves with the value passed to close()', async () => {
    let result: unknown = 'pending';
    function Trigger() {
      const dialog = useDialog();
      return (
        <button
          type="button"
          onClick={async () => {
            result = await dialog.open<string>({
              title: 'Rename',
              content: ({ close }) => (
                <button type="button" onClick={() => close('saved')}>
                  Save
                </button>
              )
            });
          }}
        >
          Open
        </button>
      );
    }
    render(
      <DialogProvider>
        <Trigger />
      </DialogProvider>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(await screen.findByRole('button', { name: 'Save' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(result).toBe('saved'));
    expect(screen.queryByRole('button', { name: 'Save' })).toBeNull();
  });

  it('warns and resolves undefined without a provider', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    let value: unknown = 'x';
    function Probe() {
      const dialog = useDialog();
      return (
        <button type="button" onClick={async () => { value = await dialog.open({ content: 'hi' }); }}>
          Go
        </button>
      );
    }
    render(<Probe />);
    fireEvent.click(screen.getByRole('button', { name: 'Go' }));
    await waitFor(() => expect(value).toBeUndefined());
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});

describe('Select editable virtual (R6)', () => {
  // Still far larger than the rendered window (< 60), so virtualization is exercised,
  // without building thousands of option objects on every worker.
  const many = Array.from({ length: 600 }, (_, i) => ({ value: `v${i}`, label: `Option ${i}` }));

  it('renders only a window of the options when the list is long', () => {
    render(<Select editable label="Big" options={many} />);
    fireEvent.focus(screen.getByRole('combobox'));
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Option' } });
    const rendered = screen.getAllByRole('option');
    expect(rendered.length).toBeGreaterThan(0);
    expect(rendered.length).toBeLessThan(60);
    expect(rendered[0]!.getAttribute('aria-setsize')).toBe('600');
    expect(rendered[0]!.getAttribute('aria-posinset')).toBe('1');
  });

  // Legitimately heavy: this test deliberately renders every option of the two
  // non-virtual lists (20 + 300) in one go, so give it room under a loaded machine.
  it('keeps every option in the DOM for short lists and with virtual={false}', () => {
    const few = many.slice(0, 20);
    render(<Select editable label="Few" options={few} />);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Option' } });
    expect(screen.getAllByRole('option')).toHaveLength(20);
    cleanup();
    render(<Select editable label="Off" options={many.slice(0, 300)} virtual={false} />);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Option' } });
    expect(screen.getAllByRole('option')).toHaveLength(300);
  }, 15000);
});

describe('Select virtual (R6)', () => {
  // Long enough to force the virtual window (< 60) while keeping the fixture small.
  const many = Array.from({ length: 600 }, (_, i) => ({ value: `v${i}`, label: `Choice ${i}` }));

  it('renders only a window of a long list and exposes the full size to AT', () => {
    render(<Select label="Big" options={many} />);
    fireEvent.click(screen.getByRole('combobox'));
    const rendered = screen.getAllByRole('option');
    expect(rendered.length).toBeLessThan(60);
    expect(rendered[0]!.getAttribute('aria-setsize')).toBe('600');
  });

  it('keeps all options when the list is short or virtual={false}', () => {
    render(<Select label="Few" options={many.slice(0, 10)} />);
    fireEvent.click(screen.getByRole('combobox'));
    expect(screen.getAllByRole('option')).toHaveLength(10);
    cleanup();
    render(<Select label="Off" options={many.slice(0, 250)} virtual={false} />);
    fireEvent.click(screen.getByRole('combobox'));
    expect(screen.getAllByRole('option')).toHaveLength(250);
  });
});

describe('DataTable virtual rows (R6)', () => {
  type Row = { id: string; name: string };
  // More rows than the virtual window (< 60) — enough to prove windowing and spacer rows.
  const rows: Row[] = Array.from({ length: 600 }, (_, i) => ({ id: `r${i}`, name: `Row ${i}` }));
  const columns = [{ id: 'name', header: 'Name', cell: (row: Row) => row.name }];

  it('renders only a window of a long page, with aria-rowindex and spacer rows', () => {
    const { container } = render(
      <DataTable columns={columns} data={rows} getRowId={(row) => row.id} defaultQuery={{ pageSize: 600 }} caption="Big" />
    );
    const dataRows = container.querySelectorAll('tbody tr[data-fkc-row]');
    expect(dataRows.length).toBeGreaterThan(0);
    expect(dataRows.length).toBeLessThan(60);
    expect(dataRows[0]!.getAttribute('aria-rowindex')).toBe('2');
    expect(container.querySelector('tr[data-fkc-spacer]')).not.toBeNull();
    expect(screen.getByRole('table').getAttribute('aria-rowcount')).toBe('600');
  });

  it('keeps every row for short pages and with virtual={false}', () => {
    const { container } = render(
      <DataTable columns={columns} data={rows.slice(0, 40)} getRowId={(row) => row.id} defaultQuery={{ pageSize: 40 }} caption="Short" />
    );
    expect(container.querySelectorAll('tbody tr[data-fkc-row]')).toHaveLength(40);
    cleanup();
    const off = render(
      <DataTable columns={columns} data={rows.slice(0, 300)} getRowId={(row) => row.id} defaultQuery={{ pageSize: 300 }} pagination={{ virtual: false }} caption="Off" />
    );
    expect(off.container.querySelectorAll('tbody tr[data-fkc-row]')).toHaveLength(300);
  });
});

describe('DatePicker presets and inline', () => {
  it('a preset button sets the date and reports it', () => {
    const changes: unknown[] = [];
    render(
      <DatePicker
        label="Due"
        presets={[{ label: 'Launch day', date: '2026-12-01' }]}
        onChange={(date) => changes.push(date)}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Launch day' }));
    expect(changes).toEqual(['2026-12-01']);
    expect((screen.getByLabelText('Year') as HTMLInputElement).value).toBe('2026');
  });

  it('inline renders the calendar in the flow and has no popover toggle', () => {
    const changes: unknown[] = [];
    const { container } = render(
      <DatePicker label="Due" inline defaultMonth="2026-12-01" onChange={(date) => changes.push(date)} />
    );
    expect(container.querySelector('.fkc-calendar')).not.toBeNull();
    expect(container.querySelector('.fkc-date-picker__toggle')).toBeNull();
    expect(container.querySelector('.fkc-date-picker')!.hasAttribute('data-fkc-inline')).toBe(true);
  });
});

describe('Sidebar variant and persist', () => {
  const items = [{ id: 'home', label: 'Home', href: '/', icon: <span>H</span> }];

  it('exposes the variant as a data attribute (push by default)', () => {
    const { container, rerender } = render(<Sidebar items={items} />);
    expect(container.querySelector('.fkc-sidebar')!.getAttribute('data-fkc-variant')).toBe('push');
    rerender(<Sidebar items={items} variant="overlay" />);
    expect(container.querySelector('.fkc-sidebar')!.getAttribute('data-fkc-variant')).toBe('overlay');
  });

  it('persists the collapsed state and restores it on the next mount', async () => {
    window.localStorage.removeItem('fkc-sidebar:t');
    const first = render(<Sidebar items={items} persist="t" />);
    fireEvent.click(first.container.querySelector('.fkc-sidebar__toggle')!);
    expect(window.localStorage.getItem('fkc-sidebar:t')).toBe('true');
    first.unmount();
    const second = render(<Sidebar items={items} persist="t" />);
    await waitFor(() => expect(second.container.querySelector('.fkc-sidebar')!.hasAttribute('data-fkc-collapsed')).toBe(true));
    window.localStorage.removeItem('fkc-sidebar:t');
  });
});

describe('FocusScope — audit fixes', () => {
  it('does not take focus back when autoFocus was off and focus never entered the scope', async () => {
    const { render: r, cleanup: c } = await import('@testing-library/react');
    const { FocusScope } = await import('../src');
    const outside = document.createElement('button');
    const other = document.createElement('button');
    document.body.append(outside, other);
    outside.focus();
    const view = r(
      <FocusScope autoFocus={false}>
        <button>inside</button>
      </FocusScope>
    );
    other.focus();
    view.unmount();
    expect(document.activeElement).toBe(other);
    outside.remove();
    other.remove();
    c();
  });

  it('keeps a consumer className merged and a trap switched on after mount', async () => {
    const { render: r, fireEvent: f, cleanup: c } = await import('@testing-library/react');
    const { FocusScope } = await import('../src');
    const view = r(
      <FocusScope autoFocus={false} className="mine">
        <button>one</button>
        <button>two</button>
      </FocusScope>
    );
    expect(view.container.firstElementChild!.className).toBe('fkc-focus-scope mine');
    view.rerender(
      <FocusScope autoFocus={false} className="mine" trap>
        <button>one</button>
        <button>two</button>
      </FocusScope>
    );
    const buttons = view.container.querySelectorAll('button');
    buttons[1]!.focus();
    const notPrevented = f.keyDown(buttons[1]!, { key: 'Tab' });
    expect(notPrevented).toBe(false); // the trap now owns Tab and wraps to the first button
    expect(document.activeElement).toBe(buttons[0]);
    c();
  });
});
