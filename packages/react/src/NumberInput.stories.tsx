import type { Meta, StoryObj } from '@storybook/react-vite';
import { NumberInput } from './NumberInput';

const meta = {
  title: 'Components/NumberInput',
  component: NumberInput,
  tags: ['autodocs'],
  args: { label: 'Quantity', defaultValue: 1, min: 0, max: 99 }
} satisfies Meta<typeof NumberInput>;

export default meta;
type Story = StoryObj<typeof meta>;

/** An integer with step buttons and a bounded range. */
export const Default: Story = {};

/** A saved quantity loaded into the field. */
export const WithValue: Story = { args: { defaultValue: 12 } };

/** A quantity that cannot be edited while the order is being saved. */
export const Disabled: Story = { args: { disabled: true } };

/** A quantity that can be read and copied but not changed. */
export const ReadOnly: Story = { args: { readOnly: true } };

/** A value outside the allowed range with a message below the field. */
export const Invalid: Story = {
  args: { error: 'Value out of range', errorMessage: 'Enter a number between 0 and 99.' }
};

/** A quantity that must be supplied before the form can be submitted. */
export const Required: Story = { args: { required: true } };

/** Dense order rows. */
export const Small: Story = { args: { size: 'sm' } };

/** The default height for a form field. */
export const Medium: Story = { args: { size: 'md' } };

/** Touch-friendly step buttons on mobile. */
export const Large: Story = { args: { size: 'lg' } };

/** A typed-only value, such as a compact inline editor. */
export const WithoutButtons: Story = { args: { showButtons: false } };

/** A seat count with a range, a hint and a single-unit step. */
export const Realistic: Story = {
  args: {
    label: 'Seats on this plan',
    defaultValue: 12,
    min: 1,
    max: 99,
    step: 1,
    precision: 0,
    hint: 'Between 1 and 99 seats.',
    required: true,
    showButtons: true,
    size: 'md'
  }
};

/** The accepted range shown as help text. */
export const WithHint: Story = { args: { hint: 'Between 0 and 99' } };

/** A fractional amount with a half-unit step. */
export const Decimal: Story = { args: { defaultValue: 1.5, step: 0.5, precision: 1 } };

/** A monetary amount formatted for the current locale. */
export const Currency: Story = {
  args: {
    label: 'Price',
    defaultValue: 1234.5,
    locale: 'en-US',
    format: { style: 'currency', currency: 'USD' }
  }
};
