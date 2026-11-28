import type { Meta, StoryObj } from '@storybook/react-vite';
import { Hierarchy } from './Hierarchy';

const meta = {
  title: 'Components/Hierarchy',
  component: Hierarchy,
  tags: ['autodocs'],
  args: {
    label: 'Company',
    defaultValue: {
      id: 'ada',
      label: 'Ada Lovelace',
      role: 'CEO',
      description: 'Leads the company and the board',
      avatar: 'AL',
      children: [
        {
          id: 'grace',
          label: 'Grace Hopper',
          role: 'CTO',
          tone: 'info',
          children: [
            { id: 'alan', label: 'Alan Turing', role: 'Engineering lead' },
            { id: 'margaret', label: 'Margaret Hamilton', role: 'Software lead' }
          ]
        },
        { id: 'katherine', label: 'Katherine Johnson', role: 'CFO', tone: 'success' }
      ]
    }
  }
} satisfies Meta<typeof Hierarchy>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Org chart; use it for reporting lines and team structure. */
export const Org: Story = {
  args: { layout: 'org' },
  parameters: { docs: { description: { story: 'Use the org layout for reporting lines.' } } }
};

/** Mind map; use it to branch one idea into related topics. */
export const Mind: Story = {
  args: {
    label: 'Launch plan',
    layout: 'mind',
    defaultValue: {
      id: 'launch',
      label: 'Launch',
      children: [
        {
          id: 'product',
          label: 'Product',
          children: [
            { id: 'scope', label: 'Scope' },
            { id: 'design', label: 'Design' }
          ]
        },
        { id: 'market', label: 'Market' },
        { id: 'team', label: 'Team' }
      ]
    }
  },
  parameters: { docs: { description: { story: 'Use the mind layout for one central idea with branches.' } } }
};

/** Sideways tree; use it when labels are long or the tree is wide. */
export const Horizontal: Story = {
  args: { layout: 'org', orientation: 'horizontal' },
  parameters: { docs: { description: { story: 'Use horizontal orientation for wide or deeply nested trees.' } } }
};

/** Collapsed branch; use a default collapsed id to keep the first view short. */
export const Collapsible: Story = {
  args: { layout: 'org', collapsible: true, defaultCollapsed: ['grace'] },
  parameters: { docs: { description: { story: 'Collapse large branches until the reader expands them.' } } }
};

/** Selected node; use a controlled selection when a detail pane is open. */
export const Selected: Story = {
  args: { layout: 'org', selected: 'grace', collapsible: true },
  parameters: { docs: { description: { story: 'Mark the node that a detail pane is describing.' } } }
};

/** Compact nodes; use smaller dimensions for a dense diagram. */
export const CustomSize: Story = {
  args: { layout: 'org', nodeWidth: 160, nodeHeight: 52, height: 260 },
  parameters: { docs: { description: { story: 'Shrink nodes when the hierarchy sits beside other content.' } } }
};

/** CRM account hierarchy with roles, tones, descriptions and a collapsed branch. */
export const Realistic: Story = {
  args: {
    label: 'Account team',
    layout: 'org',
    orientation: 'horizontal',
    collapsible: true,
    defaultCollapsed: ['success'],
    defaultValue: {
      id: 'sponsor',
      label: 'Dora Chen',
      role: 'Executive sponsor',
      description: 'Approves the renewal',
      tone: 'success',
      children: [
        {
          id: 'owner',
          label: 'Miguel Santos',
          role: 'Account owner',
          description: 'Owns the relationship',
          tone: 'info',
          children: [
            { id: 'cs', label: 'Priya Nair', role: 'Customer success' },
            { id: 'support', label: 'Tom Price', role: 'Support lead' }
          ]
        },
        {
          id: 'success',
          label: 'Renewal team',
          role: 'Commercial',
          children: [
            { id: 'legal', label: 'Legal review' },
            { id: 'finance', label: 'Finance review' }
          ]
        }
      ]
    }
  },
  parameters: { docs: { description: { story: 'Use this configuration for a CRM account team map.' } } }
};
