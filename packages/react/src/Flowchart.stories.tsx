import type { Meta, StoryObj } from '@storybook/react-vite';
import { Flowchart } from './Flowchart';

const meta = {
  title: 'Components/Flowchart',
  component: Flowchart,
  tags: ['autodocs'],
  args: {
    model: {
      version: 1,
      notation: 'flowchart',
      name: 'Expense approval',
      nodes: [
        { id: 'start', kind: 'start', label: 'Receipt received' },
        { id: 'check', kind: 'process', label: 'Check the receipt' },
        { id: 'ok', kind: 'decision', label: 'Valid?' },
        { id: 'pay', kind: 'io', label: 'Send the payment' },
        { id: 'reject', kind: 'process', label: 'Ask for a new receipt' },
        { id: 'end', kind: 'end', label: 'Done' }
      ],
      edges: [
        { id: 'e1', from: 'start', to: 'check' },
        { id: 'e2', from: 'check', to: 'ok' },
        { id: 'e3', from: 'ok', to: 'pay', label: 'yes' },
        { id: 'e4', from: 'ok', to: 'reject', label: 'no' },
        { id: 'e5', from: 'pay', to: 'end' },
        { id: 'e6', from: 'reject', to: 'check' }
      ]
    }
  }
} satisfies Meta<typeof Flowchart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithExecution: Story = {
  args: {
    execution: {
      nodes: { start: 'done', check: 'done', ok: 'active', pay: 'pending', reject: 'pending', end: 'pending' },
      edges: { e1: 'done', e2: 'done', e3: 'pending', e4: 'pending' }
    }
  }
};
export const WithProblems: Story = {
  args: {
    model: {
      version: 1,
      notation: 'flowchart',
      nodes: [
        { id: 'a', kind: 'process', label: 'Collect the data' },
        { id: 'd', kind: 'decision', label: 'Enough?' },
        { id: 'lost', kind: 'process', label: 'Forgotten step' }
      ],
      edges: [{ id: 'e1', from: 'a', to: 'd' }]
    }
  }
};
export const FromJson: Story = {
  args: {
    model: undefined,
    json: '{"version":1,"notation":"flowchart","nodes":[{"id":"a","kind":"start","label":"Begin"},{"id":"b","kind":"end","label":"Finish"}],"edges":[{"id":"e1","from":"a","to":"b"}]}'
  }
};
export const Horizontal: Story = { args: { direction: 'right' } };
export const WithMinimapAndExport: Story = { args: { minimap: true, export: true } };
export const Unreadable: Story = { args: { model: undefined, json: '{ not json' } };
