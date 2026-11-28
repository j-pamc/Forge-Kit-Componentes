import type { Meta, StoryObj } from '@storybook/react-vite';
import { FilterBar } from './FilterBar';
import { TreeTable, fieldsFromColumns } from './TreeTable';

const meta = {
  title: 'Components/TreeTable',
  component: TreeTable,
  tags: ['autodocs'],
  args: {
    label: 'Budget',
    caption: 'Q4 budget by department',
    columns: [
      { id: 'name', header: 'Item', align: 'start' },
      { id: 'owner', header: 'Owner' },
      { id: 'cost', header: 'Cost', align: 'end' }
    ],
    rows: [
      {
        id: 'dev',
        cells: { name: 'Development', owner: 'Grace Hopper', cost: '120' },
        children: [
          { id: 'fe', cells: { name: 'Frontend', owner: 'Ana Silva', cost: '70' } },
          { id: 'be', cells: { name: 'Backend', owner: 'Bruno Costa', cost: '50' } }
        ]
      },
      {
        id: 'ops',
        cells: { name: 'Operations', owner: 'Katherine Johnson', cost: '30' },
        children: [{ id: 'support', cells: { name: 'Support', owner: 'Carla Dias', cost: '30' } }]
      }
    ]
  }
} satisfies Meta<typeof TreeTable>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Collapsed rows; use it when the top-level totals are enough. */
export const Default: Story = {
  parameters: { docs: { description: { story: 'Use the default tree table for a compact budget summary.' } } }
};

/** Expanded branch; use it when one group needs immediate detail. */
export const Expanded: Story = {
  args: { defaultExpanded: ['dev'] },
  parameters: { docs: { description: { story: 'Open a branch that the reader must see first.' } } }
};

/** Selected row; use it when a detail panel describes one row. */
export const Selected: Story = {
  args: { defaultExpanded: ['dev'], defaultSelected: 'fe' },
  parameters: { docs: { description: { story: 'Mark the row that a detail panel is describing.' } } }
};

/** Centered column; use it for short values such as status or counts. */
export const Centered: Story = {
  args: {
    columns: [
      { id: 'name', header: 'Item', align: 'start' },
      { id: 'owner', header: 'Owner', align: 'center' },
      { id: 'cost', header: 'Cost', align: 'end' }
    ]
  },
  parameters: { docs: { description: { story: 'Center short values to make a column easier to scan.' } } }
};

/** Visible caption; use it when the table needs a heading in the content flow. */
export const WithCaption: Story = {
  args: { defaultExpanded: ['dev'], caption: 'Costs in USD thousands, excluding tax' },
  parameters: { docs: { description: { story: 'Add a caption when the units or scope need explaining.' } } }
};

/** CRM pipeline table with owners, aligned numbers and an expanded branch. */
export const Realistic: Story = {
  args: {
    label: 'Pipeline by owner',
    caption: 'Open deals in USD thousands',
    defaultExpanded: ['enterprise'],
    defaultSelected: 'renewal',
    columns: [
      { id: 'name', header: 'Segment', align: 'start' },
      { id: 'owner', header: 'Owner' },
      { id: 'deals', header: 'Deals', align: 'center' },
      { id: 'value', header: 'Value', align: 'end' }
    ],
    rows: [
      {
        id: 'enterprise',
        cells: { name: 'Enterprise', owner: 'Ana Silva', deals: '18', value: '640' },
        children: [
          { id: 'new', cells: { name: 'New business', owner: 'Ana Silva', deals: '11', value: '410' } },
          { id: 'renewal', cells: { name: 'Renewals', owner: 'Bruno Costa', deals: '7', value: '230' } }
        ]
      },
      {
        id: 'midmarket',
        cells: { name: 'Mid-market', owner: 'Carla Dias', deals: '24', value: '280' },
        children: [{ id: 'expansion', cells: { name: 'Expansion', owner: 'Carla Dias', deals: '9', value: '120' } }]
      }
    ]
  },
  parameters: { docs: { description: { story: 'Use this configuration for a grouped CRM pipeline table.' } } }
};

/** Filter bar composition for large hierarchies. */
export const WithFilterBar: Story = {
  render: (args) => <TreeTable {...args} filterBar={<FilterBar fields={fieldsFromColumns(args.columns)} />} />,
  parameters: { docs: { description: { story: 'Use a filter bar when the hierarchy has many rows.' } } }
};
