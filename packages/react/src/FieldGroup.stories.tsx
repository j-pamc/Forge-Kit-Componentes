import type { Meta, StoryObj } from '@storybook/react-vite';
import { FieldGroup } from './FieldGroup';
import { Input } from './Input';

const meta = {
  title: 'Forms/FieldGroup',
  component: FieldGroup,
  tags: ['autodocs'],
  args: { label: 'Billing address' }
} satisfies Meta<typeof FieldGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TwoFields: Story = {
  render: (args) => (
    <FieldGroup {...args}>
      <Input label="Street" />
      <Input label="City" />
    </FieldGroup>
  )
};

export const WithError: Story = {
  render: () => (
    <FieldGroup label="Billing address" error="Street and city are required">
      <Input label="Street" error="Required" />
      <Input label="City" error="Required" />
    </FieldGroup>
  )
};
