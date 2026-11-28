import type { Meta, StoryObj } from '@storybook/react-vite';
import { Avatar, AvatarGroup } from './Avatar';

const meta = {
  title: 'Components/Avatar',
  component: Avatar,
  tags: ['autodocs'],
  args: { name: 'Ada Lovelace' }
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Initials: Story = {};
export const Online: Story = { args: { status: 'online' } };
export const Busy: Story = { args: { status: 'busy' } };
export const Away: Story = { args: { status: 'away' } };
export const Offline: Story = { args: { status: 'offline' } };
export const Square: Story = { args: { shape: 'square' } };
export const Small: Story = { args: { size: 'sm' } };
export const Medium: Story = { args: { size: 'md' } };
export const Large: Story = { args: { size: 'lg' } };
export const Realistic: Story = {
  args: {
    name: 'Maya Chen',
    status: 'away',
    size: 'lg',
    shape: 'square',
    color: '#ffffff',
    background: '#7A8B3A'
  }
};
export const Group: Story = {
  render: () => (
    <AvatarGroup>
      <Avatar name="Ada Lovelace" status="online" />
      <Avatar name="Grace Hopper" status="busy" />
      <Avatar name="Alan Turing" />
    </AvatarGroup>
  )
};
