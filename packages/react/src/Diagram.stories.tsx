import type { Meta, StoryObj } from '@storybook/react-vite';
import { Diagram } from './Diagram';

const meta = {
  title: 'Components/Diagram',
  component: Diagram,
  tags: ['autodocs'],
  args: {
    label: 'Release flow',
    nodes: [
      { id: 'plan', label: 'Plan', description: 'Decide scope' },
      { id: 'build', label: 'Build', badge: 'Running', tone: 'info' },
      { id: 'docs', label: 'Docs' },
      { id: 'ship', label: 'Ship' }
    ],
    edges: [
      { from: 'plan', to: 'build' },
      { from: 'plan', to: 'docs' },
      { from: 'build', to: 'ship' },
      { from: 'docs', to: 'ship' }
    ]
  }
} satisfies Meta<typeof Diagram>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Layered: Story = {};
export const LeftToRight: Story = { args: { direction: 'right', arrows: true } };
export const Tree: Story = { args: { layout: 'tree' } };
export const WithMinimap: Story = { args: { minimap: true } };
export const WithExport: Story = { args: { export: true } };
export const WithEdgeLabels: Story = {
  args: {
    direction: 'right',
    arrows: true,
    edges: [
      { from: 'plan', to: 'build', label: 'approved' },
      { from: 'build', to: 'ship', label: 'green' }
    ]
  }
};
export const WithoutControls: Story = { args: { controls: false } };
export const Empty: Story = { args: { nodes: [], edges: [] } };
