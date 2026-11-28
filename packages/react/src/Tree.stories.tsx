import type { Meta, StoryObj } from '@storybook/react-vite';
import { FilterBar } from './FilterBar';
import { Tree } from './Tree';

const meta = {
  title: 'Components/Tree',
  component: Tree,
  tags: ['autodocs'],
  args: {
    label: 'Files',
    nodes: [
      {
        id: 'src',
        label: 'src',
        children: [
          { id: 'app', label: 'app.tsx' },
          { id: 'index', label: 'index.ts' }
        ]
      },
      { id: 'readme', label: 'README.md' },
      {
        id: 'docs',
        label: 'docs',
        children: [{ id: 'guide', label: 'guide.md' }]
      }
    ]
  }
} satisfies Meta<typeof Tree>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Small: Story = { args: { size: 'sm' } };
export const Expanded: Story = { args: { defaultExpanded: ['src'] } };
export const Selected: Story = { args: { defaultSelected: 'readme' } };
export const Checkable: Story = { args: { checkable: true } };
export const MixedCheckbox: Story = {
  args: { checkable: true, defaultExpanded: ['src'], defaultChecked: ['app'] }
};
export const Disabled: Story = {
  args: {
    nodes: [
      { id: 'src', label: 'src', children: [{ id: 'app', label: 'app.tsx' }] },
      { id: 'readme', label: 'README.md', disabled: true }
    ]
  }
};
export const CollapsedBranches: Story = {
  args: {
    label: 'Project files',
    defaultExpanded: [],
    nodes: [
      {
        id: 'design',
        label: 'Design',
        children: [{ id: 'screens', label: 'Screens', children: [{ id: 'checkout', label: 'checkout.fig' }] }]
      },
      { id: 'brief', label: 'Project brief.md' }
    ]
  }
};
export const Columns: Story = {
  args: {
    label: 'Budget',
    caption: 'Project budget',
    columns: [
      { id: 'name', header: 'Item' },
      { id: 'cost', header: 'Cost', align: 'end' }
    ],
    nodes: [
      {
        id: 'dev',
        label: 'Development',
        cells: { name: 'Development', cost: '120' },
        children: [
          { id: 'fe', label: 'Frontend', cells: { name: 'Frontend', cost: '70' } },
          { id: 'be', label: 'Backend', cells: { name: 'Backend', cost: '50' } }
        ]
      },
      { id: 'ops', label: 'Operations', cells: { name: 'Operations', cost: '30' } }
    ]
  }
};
export const ColumnsExpanded: Story = {
  args: {
    label: 'Budget',
    columns: [
      { id: 'name', header: 'Item' },
      { id: 'cost', header: 'Cost', align: 'end' }
    ],
    nodes: [
      {
        id: 'dev',
        label: 'Development',
        cells: { name: 'Development', cost: '120' },
        children: [
          { id: 'fe', label: 'Frontend', cells: { name: 'Frontend', cost: '70' } },
          { id: 'be', label: 'Backend', cells: { name: 'Backend', cost: '50' } }
        ]
      },
      { id: 'ops', label: 'Operations', cells: { name: 'Operations', cost: '30' } }
    ],
    defaultExpanded: ['dev'],
    defaultSelected: 'fe'
  }
};
export const Realistic: Story = {
  args: {
    label: 'Apollo workspace',
    size: 'md',
    checkable: true,
    defaultExpanded: ['delivery'],
    defaultChecked: ['frontend', 'docs'],
    defaultSelected: 'frontend',
    nodes: [
      {
        id: 'discovery',
        label: 'Discovery',
        children: [{ id: 'research', label: 'Research notes' }]
      },
      {
        id: 'delivery',
        label: 'Delivery',
        children: [
          { id: 'frontend', label: 'Frontend' },
          { id: 'api', label: 'API contract' },
          { id: 'docs', label: 'Release notes' }
        ]
      }
    ]
  }
};
export const ColumnsWithFilterBar: Story = {
  args: {
    label: 'Budget',
    columns: [
      { id: 'name', header: 'Item' },
      { id: 'cost', header: 'Cost', align: 'end' }
    ],
    nodes: [
      {
        id: 'dev',
        label: 'Development',
        cells: { name: 'Development', cost: '120' },
        children: [{ id: 'fe', label: 'Frontend', cells: { name: 'Frontend', cost: '70' } }]
      }
    ]
  },
  render: (args) => (
    <Tree
      {...args}
      filterBar={
        <FilterBar
          fields={(args.columns ?? []).map((column) => ({
            id: column.id,
            label: column.header,
            type: 'text',
            get: (node: { cells?: Record<string, unknown> }) => node.cells?.[column.id]
          }))}
        />
      }
    />
  )
};
