import type { Meta, StoryObj } from '@storybook/react-vite';
import { SkeletonTableRow } from './Skeleton';

/**
 * Placeholder rows for a table that is still loading. It renders `<tr>` rows of `<td>` cells
 * that each hold a `Skeleton`, so place it inside a `<tbody>`; the stories below wrap it in a table.
 */
const meta = {
  title: 'Data Displays/SkeletonTableRow',
  component: SkeletonTableRow,
  tags: ['autodocs'],
  args: {
    rows: 3,
    columns: 4
  },
  argTypes: {
    rows: { control: { type: 'number', min: 1 } },
    columns: { control: { type: 'number', min: 1 } }
  },
  decorators: [
    (Story) => (
      <table style={{ inlineSize: '100%', borderCollapse: 'separate', borderSpacing: '0 0.5rem' }}>
        <tbody>
          <Story />
        </tbody>
      </table>
    )
  ]
} satisfies Meta<typeof SkeletonTableRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Compact: Story = {
  args: { rows: 2, columns: 3 }
};

export const Wide: Story = {
  args: { rows: 5, columns: 6 }
};

export const SingleCell: Story = {
  args: { rows: 1, columns: 1 }
};
