import type { Meta, StoryObj } from '@storybook/react-vite';
import { WorkspaceTabs } from './WorkspaceTabs';

const meta = {
  title: 'Components/WorkspaceTabs',
  component: WorkspaceTabs,
  tags: ['autodocs'],
  args: {
    label: 'Open files',
    tabs: [
      { id: 'a', label: 'app.tsx' },
      { id: 'b', label: 'index.ts' }
    ]
  }
} satisfies Meta<typeof WorkspaceTabs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Active: Story = {
  args: {
    label: 'Open files',
    defaultActive: 'b',
    tabs: [
      { id: 'a', label: 'app.tsx' },
      { id: 'b', label: 'index.ts' }
    ]
  }
};
export const Dirty: Story = {
  args: {
    label: 'Open files',
    tabs: [
      { id: 'a', label: 'app.tsx' },
      { id: 'b', label: 'index.ts', dirty: true }
    ]
  }
};
export const Closable: Story = {
  args: {
    label: 'Open files',
    tabs: [
      { id: 'a', label: 'app.tsx', closable: true },
      { id: 'b', label: 'index.ts', closable: true, dirty: true }
    ],
    onClose: () => {}
  }
};
export const WithAdd: Story = {
  args: {
    label: 'Open files',
    tabs: [
      { id: 'a', label: 'app.tsx', closable: true },
      { id: 'b', label: 'index.ts', closable: true }
    ],
    onClose: () => {},
    onAdd: () => {}
  }
};
