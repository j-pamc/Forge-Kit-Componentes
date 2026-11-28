import type { Meta, StoryObj } from '@storybook/react-vite';
import { Collapse } from './Collapse';

const meta = {
  title: 'Components/Collapse',
  component: Collapse,
  tags: ['autodocs'],
  args: {
    trigger: 'More details',
    children: 'Extra information appears here.'
  }
} satisfies Meta<typeof Collapse>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = {};

export const Open: Story = { args: { defaultOpen: true } };

export const KeepMountedFalse: Story = { args: { keepMounted: false } };

export const Disabled: Story = { args: { disabled: true } };
