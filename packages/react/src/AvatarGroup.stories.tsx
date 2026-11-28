import type { Meta, StoryObj } from '@storybook/react-vite';
import { Avatar, AvatarGroup } from './Avatar';

const meta = {
  title: 'Data Displays/AvatarGroup',
  component: AvatarGroup,
  tags: ['autodocs'],
  args: {
    max: 3
  },
  argTypes: {
    max: { control: 'number' }
  }
} satisfies Meta<typeof AvatarGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args) => (
    <AvatarGroup {...args}>
      <Avatar name="Ada Lovelace" status="online" />
      <Avatar name="Grace Hopper" status="busy" />
      <Avatar name="Alan Turing" status="away" />
    </AvatarGroup>
  )
};

export const LimitedToTwo: Story = {
  args: { max: 2 },
  render: (args) => (
    <AvatarGroup {...args}>
      <Avatar name="Ada Lovelace" status="online" />
      <Avatar name="Grace Hopper" status="busy" />
      <Avatar name="Alan Turing" status="away" />
      <Avatar name="Katherine Johnson" status="offline" />
      <Avatar name="Margaret Hamilton" status="online" />
    </AvatarGroup>
  )
};

export const CustomOverflowText: Story = {
  args: { max: 3, texts: { more: '{count} teammates' } },
  render: (args) => (
    <AvatarGroup {...args}>
      <Avatar name="Ada Lovelace" size="sm" status="online" />
      <Avatar name="Grace Hopper" size="sm" status="busy" />
      <Avatar name="Alan Turing" size="sm" />
      <Avatar name="Katherine Johnson" size="sm" status="away" />
      <Avatar name="Margaret Hamilton" size="sm" status="offline" />
      <Avatar name="Barbara Liskov" size="sm" status="online" />
    </AvatarGroup>
  )
};

export const Empty: Story = {
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
      <AvatarGroup />
      <span>No collaborators yet</span>
    </div>
  )
};
