import type { Meta, StoryObj } from '@storybook/react-vite';
import { FlowEditor } from './FlowEditor';

const meta = {
  title: 'Components/FlowEditor',
  component: FlowEditor,
  tags: ['autodocs'],
  args: {
    defaultValue: {
      version: 1,
      notation: 'flowchart',
      name: 'Expense approval',
      nodes: [
        { id: 'start', kind: 'start', label: 'Receipt received', x: 120, y: 0 },
        { id: 'check', kind: 'process', label: 'Check the receipt', x: 120, y: 112 },
        { id: 'ok', kind: 'decision', label: 'Valid?', x: 120, y: 224 },
        { id: 'pay', kind: 'io', label: 'Send the payment', x: 0, y: 336 },
        { id: 'reject', kind: 'process', label: 'Ask for a new receipt', x: 240, y: 336 },
        { id: 'end', kind: 'end', label: 'Done', x: 0, y: 448 }
      ],
      edges: [
        { id: 'edge-1', from: 'start', to: 'check' },
        { id: 'edge-2', from: 'check', to: 'ok' },
        { id: 'edge-3', from: 'ok', to: 'pay', label: 'yes' },
        { id: 'edge-4', from: 'ok', to: 'reject', label: 'no' },
        { id: 'edge-5', from: 'pay', to: 'end' }
      ]
    }
  }
} satisfies Meta<typeof FlowEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Bpmn: Story = {
  args: {
    defaultValue: {
      version: 1,
      notation: 'bpmn',
      name: 'Order handling',
      nodes: [
        { id: 'start', kind: 'startEvent', label: 'Order received', x: 0, y: 0 },
        { id: 'review', kind: 'userTask', label: 'Review the order', x: 0, y: 112 },
        { id: 'stock', kind: 'exclusiveGateway', label: 'In stock?', x: 0, y: 224 },
        { id: 'ship', kind: 'serviceTask', label: 'Ship the goods', x: 0, y: 336 },
        { id: 'end', kind: 'endEvent', label: 'Order closed', x: 0, y: 448 }
      ],
      edges: [
        { id: 'edge-1', from: 'start', to: 'review' },
        { id: 'edge-2', from: 'review', to: 'stock' },
        { id: 'edge-3', from: 'stock', to: 'ship', label: 'yes' },
        { id: 'edge-4', from: 'ship', to: 'end' }
      ]
    }
  }
};
export const Empty: Story = {
  args: { defaultValue: { version: 1, notation: 'flowchart', name: 'New flow', nodes: [], edges: [] } }
};
export const ReadOnly: Story = { args: { readOnly: true } };
export const FewKinds: Story = { args: { kinds: ['process', 'decision'] } };
export const Tall: Story = { args: { height: 640, minimap: true } };
