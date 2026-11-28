import type { Meta, StoryObj } from '@storybook/react-vite';
import { Tooltip } from './Tooltip';
import { Button } from './Button';

const meta = {
  title: 'Overlays/Tooltip',
  component: Tooltip,
  tags: ['autodocs'],
  args: {
    content: 'Keyboard shortcut for the command panel',
    trigger: <Button variant="ghost">Hover me</Button>
  }
} satisfies Meta<typeof Tooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const TopPlacement: Story = { args: { placement: 'top' } };
export const NoDelay: Story = { args: { delay: 0 } };
