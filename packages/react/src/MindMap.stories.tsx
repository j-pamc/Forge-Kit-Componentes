import type { Meta, StoryObj } from '@storybook/react-vite';
import { MindMap } from './MindMap';

const meta = {
  title: 'Components/MindMap',
  component: MindMap,
  tags: ['autodocs'],
  args: {
    label: 'Launch plan',
    root: {
      id: 'idea',
      label: 'Launch',
      children: [
        { id: 'product', label: 'Product', children: [{ id: 'scope', label: 'Scope' }, { id: 'design', label: 'Design' }] },
        { id: 'market', label: 'Market' },
        { id: 'people', label: 'People' },
        { id: 'budget', label: 'Budget' }
      ]
    }
  }
} satisfies Meta<typeof MindMap>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const CollapsedBranch: Story = { args: { defaultCollapsed: ['product'] } };
export const NotCollapsible: Story = { args: { collapsible: false } };
export const WithMinimap: Story = { args: { minimap: true } };
