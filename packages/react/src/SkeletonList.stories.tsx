import type { Meta, StoryObj } from '@storybook/react-vite';
import { SkeletonList } from './Skeleton';

const meta = {
  title: 'Data Displays/SkeletonList',
  component: SkeletonList,
  tags: ['autodocs'],
  args: {
    lines: 4
  },
  argTypes: {
    lines: { control: 'number' }
  }
} satisfies Meta<typeof SkeletonList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const LongList: Story = {
  args: { lines: 8 }
};

export const LoadingFeed: Story = {
  args: { lines: 5 },
  render: (args) => (
    <div aria-busy="true" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
      <SkeletonList {...args} />
      <span>Loading activity…</span>
    </div>
  )
};

export const Empty: Story = {
  args: { lines: 0 },
  render: (args) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
      <SkeletonList {...args} />
      <span>No placeholder lines</span>
    </div>
  )
};
