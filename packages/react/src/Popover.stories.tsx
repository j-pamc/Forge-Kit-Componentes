import type { Meta, StoryObj } from '@storybook/react-vite';
import { Popover } from './Popover';
import { Button } from './Button';

const meta = {
  title: 'Overlays/Popover',
  component: Popover,
  tags: ['autodocs'],
  args: {
    title: 'Members',
    children: 'Ada Lovelace and Grace Hopper are members of Apollo.'
  },
  render: (args) => (
    <Popover {...args} trigger={<Button variant="secondary">Members</Button>} />
  )
} satisfies Meta<typeof Popover>;

export default meta;
type Story = StoryObj<typeof Popover>;

export const Default: Story = {};
export const WithoutArrow: Story = { args: { arrow: false } };
export const Modal: Story = { args: { modal: true } };
export const TopPlacement: Story = { args: { placement: 'top' } };
export const BottomPlacement: Story = { args: { placement: 'bottom' } };
export const WithOffset: Story = { args: { offset: 12 } };
export const WithAccessibleName: Story = { args: { 'aria-label': 'Project members' } };
export const Realistic: Story = {
  args: {
    title: 'Apollo members',
    placement: 'bottom-start',
    arrow: true,
    offset: 8,
    children: 'Maya Chen (owner), Leo Martins and Priya Nair.'
  }
};
