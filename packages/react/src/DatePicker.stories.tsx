import type { Meta, StoryObj } from '@storybook/react-vite';
import { DatePicker } from './DatePicker';

const meta = {
  title: 'Dates/DatePicker',
  component: DatePicker,
  tags: ['autodocs'],
  args: { label: 'Due date', today: '2026-11-20' }
} satisfies Meta<typeof DatePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A single date the user has not chosen yet. */
export const Default: Story = {};

/** A saved date that is loaded into the field. */
export const WithValue: Story = { args: { value: '2026-11-08' } };

/** A date that cannot be changed while the request is pending. */
export const Disabled: Story = { args: { disabled: true } };

/** A scheduled date that can be read and copied but not changed. */
export const ReadOnly: Story = { args: { value: '2026-11-08', readOnly: true } };

/** A missing or out-of-range date with a message under the field. */
export const Invalid: Story = {
  args: { error: 'Choose a due date before saving', errorMessage: 'The due date is required.' }
};

/** A date that must be supplied before the form can be submitted. */
export const Required: Story = { args: { required: true } };

/** Dense task rows. */
export const Small: Story = { args: { size: 'sm', value: '2026-11-08' } };

/** Touch-friendly input on mobile. */
export const Large: Story = { args: { size: 'lg', value: '2026-11-08' } };

/** An always-visible calendar inside a filter panel. */
export const InlineMode: Story = {
  args: { inline: true, label: 'Due date', today: '2026-11-20', defaultMonth: '2026-11-01' }
};

/** Two months side by side, for picking across a month boundary. */
export const TwoMonths: Story = {
  args: { inline: true, numberOfMonths: 2, label: 'Travel dates', today: '2026-11-20', defaultMonth: '2026-11-01' }
};

/** A start and end date chosen in one calendar. */
export const RangeMode: Story = {
  args: { mode: 'range', label: 'Sprint window', today: '2026-11-20' }
};

/** A delivery date limited to working days, with a saved value and a hint. */
export const Realistic: Story = {
  args: {
    label: 'Delivery date',
    today: '2026-11-20',
    defaultMonth: '2026-11-01',
    value: '2026-11-18',
    min: '2026-11-05',
    max: '2026-11-25',
    disabledDates: ['2026-11-12', '2026-11-23'],
    disabledDays: [0, 6],
    hint: 'Working days only, between 5 and 25 November.',
    clearable: true,
    required: true,
    size: 'md'
  }
};

/** A localized field where the segments follow the Portuguese order. */
export const PortugueseOrder: Story = {
  args: { locale: 'pt-AO', value: '2026-11-08' },
  parameters: {
    docs: { description: { story: 'pt-AO renders DD/MM/YYYY (the DOM follows the locale).' } }
  }
};

/** A date that must fall inside a fixed booking window. */
export const WithBounds: Story = { args: { min: '2026-11-05', max: '2026-11-25' } };

/** The default height for a form field. */
export const Medium: Story = { args: { size: 'md', value: '2026-11-08' } };
