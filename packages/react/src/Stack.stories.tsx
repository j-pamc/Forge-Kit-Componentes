import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from './Badge';
import { Stack } from './Stack';

const meta = {
  title: 'Layout/Stack',
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'One-dimensional flow with token spacing. `direction`, `gap`, `align`, `justify` and `wrap`; `as` keeps the right native element.'
      }
    }
  }
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const items = ['Plan', 'Build', 'Review', 'Ship'];

export const Column: Story = {
  render: () => (
    <Stack gap="sm">
      {items.map((item) => (
        <Badge key={item}>{item}</Badge>
      ))}
    </Stack>
  )
};

export const RowWrapped: Story = {
  render: () => (
    <Stack direction="row" gap="sm" wrap>
      {items.map((item) => (
        <Badge key={item}>{item}</Badge>
      ))}
    </Stack>
  )
};

export const Between: Story = {
  render: () => (
    <Stack direction="row" justify="between" align="center">
      <Badge variant="primary">Left</Badge>
      <Badge variant="neutral">Right</Badge>
    </Stack>
  )
};
