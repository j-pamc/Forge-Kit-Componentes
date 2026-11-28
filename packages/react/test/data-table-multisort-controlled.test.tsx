import { describe, it, expect, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { DataTable, type DataTableQuery, type DataTableSort } from '../src';

afterEach(cleanup);

type Row = { id: string; name: string; team: string; score: number };
const rows: Row[] = [
  { id: 'a', name: 'Ada', team: 'B', score: 2 },
  { id: 'b', name: 'Bob', team: 'A', score: 3 },
  { id: 'c', name: 'Cy', team: 'A', score: 1 }
];
const columns = [
  { id: 'name', header: 'Name', cell: (row: Row) => row.name, sortValue: (row: Row) => row.name, sortable: true },
  { id: 'team', header: 'Team', cell: (row: Row) => row.team, sortValue: (row: Row) => row.team, sortable: true },
  { id: 'score', header: 'Score', cell: (row: Row) => row.score, sortValue: (row: Row) => row.score, sortable: true }
];

function Controlled() {
  const [sorts, setSorts] = useState<DataTableSort[]>([{ columnId: 'team', direction: 'asc' }]);
  return (
    <DataTable
      caption="People"
      data={rows}
      columns={columns}
      getRowId={(row) => row.id}
      multiSort
      query={{ sorts }}
      onQueryChange={(next: DataTableQuery) => setSorts(next.sorts)}
    />
  );
}

describe('DataTable — multi-column sort with a controlled query', () => {
  it('keeps a second level added with Shift+click when the parent stores the sorts', async () => {
    render(<Controlled />);
    const header = screen.getByRole('columnheader', { name: /Score/ });
    fireEvent.click(header.querySelector('button') ?? header, { shiftKey: true });
    await waitFor(() =>
      expect(screen.getByRole('columnheader', { name: /Score/ }).textContent).toMatch(/2/)
    );
    const order = screen.getAllByRole('row').slice(1).map((row) => row.textContent ?? '');
    expect(order[0]).toContain('Cy');
    expect(order[1]).toContain('Bob');
    expect(order[2]).toContain('Ada');
  });
});
