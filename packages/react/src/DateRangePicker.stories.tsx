import type { Meta, StoryObj } from '@storybook/react-vite';
import { DateRangePicker } from './DateRangePicker';

const meta = {
  title: 'Dates/DateRangePicker',
  component: DateRangePicker,
  tags: ['autodocs'],
  args: { label: 'Sprint window', today: '2026-11-20' }
} satisfies Meta<typeof DateRangePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A start and end date, both still empty. */
export const Default: Story = {};

/** A saved window loaded into both fields. */
export const WithValue: Story = {
  args: { value: { start: '2026-11-15', end: '2026-11-21' } }
};

/** A window that cannot be edited while a request is pending. */
export const Disabled: Story = { args: { disabled: true } };

/** A planned window that can be read and copied but not changed. */
export const ReadOnly: Story = {
  args: { value: { start: '2026-11-15', end: '2026-11-21' }, readOnly: true }
};

/** An incomplete window with a message under the fields. */
export const Invalid: Story = {
  args: { error: 'Choose both dates', errorMessage: 'The window needs a start and an end date.' }
};

/** A window that must be supplied before the form can be submitted. */
export const Required: Story = { args: { required: true } };

/** Dense filter bars. */
export const Small: Story = { args: { size: 'sm' } };

/** The default height for a form field. */
export const Medium: Story = { args: { size: 'md' } };

/** Touch-friendly fields on mobile. */
export const Large: Story = { args: { size: 'lg' } };

/** An always-visible calendar for a full-page report filter. */
export const Inline: Story = { args: { inline: true, defaultMonth: '2026-11-01' } };

/** Shortcuts for the most common report windows. */
export const WithPresets: Story = {
  args: {
    presets: [
      { label: 'Next 7 days', start: '2026-11-15', end: '2026-11-21' },
      { label: 'This month', start: '2026-11-01', end: '2026-11-30' }
    ]
  }
};

/** A sprint window with shortcuts, a bounded range and a hint. */
export const Realistic: Story = {
  args: {
    label: 'Reporting period',
    today: '2026-11-20',
    defaultMonth: '2026-11-01',
    value: { start: '2026-11-15', end: '2026-11-21' },
    min: '2026-11-01',
    max: '2026-11-30',
    disabledDates: ['2026-11-12'],
    disabledDays: [0, 6],
    hint: 'Pick a window inside the current month.',
    clearable: true,
    required: true,
    fullWidth: true,
    size: 'md',
    presets: [
      { label: 'Next 7 days', start: '2026-11-15', end: '2026-11-21' },
      { label: 'This month', start: '2026-11-01', end: '2026-11-30' }
    ]
  }
};
