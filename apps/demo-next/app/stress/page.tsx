'use client';

import { DataTable, Heading, type DataTableColumn } from '@forgekc/react';

type StressRow = { id: string; name: string; team: string; score: number };

const ROWS: StressRow[] = Array.from({ length: 10000 }, (_, index) => ({
  id: `row-${index}`,
  name: `Task ${index + 1}`,
  team: ['Design', 'Platform', 'Data', 'Support'][index % 4]!,
  score: (index * 37) % 100
}));

const COLUMNS: DataTableColumn<StressRow>[] = [
  { id: 'name', header: 'Task', cell: (row) => row.name },
  { id: 'team', header: 'Team', cell: (row) => row.team },
  { id: 'score', header: 'Score', cell: (row) => row.score, align: 'end' }
];

/** Stress scenario for R6: one page of 10,000 rows, windowed by DataTable `virtual`. */
export default function StressPage() {
  return (
    <section>
      <Heading level={1}>Stress test: 10,000 rows</Heading>
      <DataTable
        caption="Windowed rows"
        columns={COLUMNS}
        data={ROWS}
        getRowId={(row) => row.id}
        defaultQuery={{ pageSize: ROWS.length }}
      />
    </section>
  );
}
