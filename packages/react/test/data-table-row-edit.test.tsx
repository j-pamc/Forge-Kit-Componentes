// @vitest-environment jsdom
// Row editing of DataTable: interaction="row-edit" edits every editable cell of one row, then saves or cancels.
// Spec: spec/components/DataTable.md (interaction row-edit, onRowEdit).
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, within, waitFor } from '@testing-library/react';
import { DataTable, type DataTableColumn } from '../src';

afterEach(cleanup);

type Person = { id: string; name: string; age: number };
const ROWS: Person[] = [
  { id: 'a', name: 'Ada', age: 36 },
  { id: 'b', name: 'Alan', age: 41 }
];

const columns: DataTableColumn<Person>[] = [
  { id: 'name', header: 'Name', cell: (r) => r.name, editable: true, validate: (v) => (v.trim() ? null : 'Name is required') },
  { id: 'age', header: 'Age', cell: (r) => r.age, editable: true },
  { id: 'id', header: 'Id', cell: (r) => r.id }
];

const setup = (onRowEdit = vi.fn()) => {
  const view = render(
    <DataTable
      columns={columns}
      data={ROWS}
      getRowId={(r) => r.id}
      interaction="row-edit"
      onRowEdit={onRowEdit}
    />
  );
  return { ...view, onRowEdit };
};

const editors = (container: HTMLElement) => container.querySelectorAll('tbody input.fkc-data-table__edit-input');

describe('DataTable interaction="row-edit"', () => {
  it('shows an Edit button per row and no editor until it is used', () => {
    const { container } = setup();
    expect(screen.getByRole('button', { name: 'Edit row 1' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Edit row 2' })).toBeTruthy();
    expect(editors(container)).toHaveLength(0);
  });

  it('turns every editable cell of that row into a labelled input and offers Save and Cancel', () => {
    const { container } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Edit row 1' }));
    const inputs = editors(container);
    expect(inputs).toHaveLength(2);
    expect((screen.getByRole('textbox', { name: 'Name' }) as HTMLInputElement).value).toBe('Ada');
    expect((screen.getByRole('textbox', { name: 'Age' }) as HTMLInputElement).value).toBe('36');
    expect(screen.getByRole('button', { name: 'Save' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeTruthy();
    // the other row stays read-only and its Edit button is unavailable while one row is open
    expect((screen.getByRole('button', { name: 'Edit row 2' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('saves the changed values with onRowEdit and closes the editor', async () => {
    const { container, onRowEdit } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Edit row 1' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), { target: { value: 'Ada L.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(onRowEdit).toHaveBeenCalledTimes(1));
    const change = onRowEdit.mock.calls[0]![0];
    expect(change.rowId).toBe('a');
    expect(change.row).toEqual(ROWS[0]);
    expect(change.values).toEqual({ name: 'Ada L.', age: '36' });
    await waitFor(() => expect(editors(container)).toHaveLength(0));
  });

  it('cancels with the button or with Escape and reports nothing', () => {
    const { container, onRowEdit } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Edit row 1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(editors(container)).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'Edit row 1' }));
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Name' }), { key: 'Escape' });
    expect(editors(container)).toHaveLength(0);
    expect(onRowEdit).not.toHaveBeenCalled();
  });

  it('saves with Enter from a field', async () => {
    const { onRowEdit } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Edit row 1' }));
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Age' }), { key: 'Enter' });
    await waitFor(() => expect(onRowEdit).toHaveBeenCalledTimes(1));
  });

  it('blocks the save while a validation fails and announces the message', () => {
    const { container, onRowEdit } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Edit row 1' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), { target: { value: '  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onRowEdit).not.toHaveBeenCalled();
    expect(editors(container)).toHaveLength(2);
    expect(screen.getByText('Name is required')).toBeTruthy();
    expect(screen.getByRole('textbox', { name: 'Name' }).getAttribute('aria-invalid')).toBe('true');
  });

  it('shows a pending state while a promise runs and closes when it resolves', async () => {
    let resolve: () => void = () => {};
    const onRowEdit = vi.fn(() => new Promise<void>((done) => (resolve = done)));
    const { container } = setup(onRowEdit);
    fireEvent.click(screen.getByRole('button', { name: 'Edit row 1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect((screen.getByRole('button', { name: 'Save' }) as HTMLButtonElement).disabled).toBe(true));
    expect(container.querySelector('tbody tr[aria-busy="true"]')).toBeTruthy();
    resolve();
    await waitFor(() => expect(editors(container)).toHaveLength(0));
  });

  it('stays open with the message when the promise rejects, and can try again', async () => {
    const onRowEdit = vi
      .fn()
      .mockRejectedValueOnce(new Error('Server refused'))
      .mockResolvedValueOnce(undefined);
    const { container } = setup(onRowEdit);
    fireEvent.click(screen.getByRole('button', { name: 'Edit row 1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await screen.findByText('Server refused');
    expect(editors(container)).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(editors(container)).toHaveLength(0));
    expect(onRowEdit).toHaveBeenCalledTimes(2);
  });

  it('puts focus on the first editor and returns it to the Edit button on close', async () => {
    setup();
    const edit = screen.getByRole('button', { name: 'Edit row 1' });
    fireEvent.click(edit);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Name' })));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Edit row 1' })));
  });

  it('is announced politely', async () => {
    const { container } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Edit row 1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(within(container).getAllByRole('status').some((s) => /saved/i.test(s.textContent ?? ''))).toBe(true));
  });
});
