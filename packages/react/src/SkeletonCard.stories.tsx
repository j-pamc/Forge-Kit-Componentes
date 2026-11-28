import type { Meta, StoryObj } from '@storybook/react-vite';
import { SkeletonCard } from './Skeleton';

const meta = {
  title: 'Data Displays/SkeletonCard',
  component: SkeletonCard,
  tags: ['autodocs'],
  args: {
    lines: 3
  },
  argTypes: {
    lines: { control: 'number' }
  }
} satisfies Meta<typeof SkeletonCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const LoadingArticle: Story = {
  args: { lines: 5 },
  render: (args) => (
    <div aria-busy="true" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
      <SkeletonCard {...args} />
      <span>Loading article…</span>
    </div>
  )
};

export const SingleLine: Story = {
  args: { lines: 1 }
};

export const Empty: Story = {
  args: { lines: 0 },
  render: (args) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
      <SkeletonCard {...args} />
      <span>No placeholder lines</span>
    </div>
  )
};
