import type { Meta, StoryObj } from '@storybook/react-vite';
import { VisuallyHidden } from './VisuallyHidden';

const meta = {
  title: 'Utilities/VisuallyHidden',
  component: VisuallyHidden,
  tags: ['autodocs']
} satisfies Meta<typeof VisuallyHidden>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <p>
      The sentence below is read by screen readers but not shown:
      <VisuallyHidden>Orders are sorted by date.</VisuallyHidden>
    </p>
  )
};

export const AsDiv: Story = {
  args: { as: 'div' },
  render: (args) => <VisuallyHidden {...args}>Hidden block</VisuallyHidden>
};
