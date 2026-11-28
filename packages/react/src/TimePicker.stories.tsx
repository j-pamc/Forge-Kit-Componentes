import type { Meta, StoryObj } from '@storybook/react-vite';
import { TimePicker } from './TimePicker';

const meta = {
  title: 'Components/TimePicker',
  component: TimePicker,
  tags: ['autodocs'],
  args: { label: 'Start time', defaultValue: '09:30' }
} satisfies Meta<typeof TimePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A 24-hour time with hour and minute segments. */
export const Default: Story = {};

/** A saved time loaded into the segments. */
export const WithValue: Story = { args: { defaultValue: '14:15' } };

/** A time that cannot be changed while the meeting is being saved. */
export const Disabled: Story = { args: { disabled: true } };

/** A scheduled time that can be read but not changed. */
export const ReadOnly: Story = { args: { readOnly: true } };

/** A time outside the allowed window with a message under the field. */
export const Invalid: Story = {
  args: { defaultValue: '18:00', error: 'Pick a time before 17:00.' }
};

/** A time that must be supplied before the form can be submitted. */
export const Required: Story = { args: { required: true } };

/** Dense booking rows. */
export const Small: Story = { args: { size: 'sm' } };

/** The default height for a form field. */
export const Medium: Story = { args: { size: 'md' } };

/** Touch-friendly segments on mobile. */
export const Large: Story = { args: { size: 'lg' } };

/** An am/pm clock for locales that use it. */
export const TwelveHour: Story = { args: { defaultValue: '13:05', format: '12h' } };

/** A precise timestamp that includes seconds. */
export const WithSeconds: Story = { args: { defaultValue: '09:30:45', seconds: true } };

/** A meeting start time bounded to office hours, in quarter-hour steps. */
export const Realistic: Story = {
  args: {
    label: 'Meeting start',
    defaultValue: '09:30',
    min: '09:00',
    max: '17:00',
    step: 15,
    format: '24h',
    seconds: false,
    clearable: true,
    required: true,
    size: 'md',
    hint: 'Office hours are 09:00 to 17:00.'
  }
};

/** Five-minute increments for a booking grid. */
export const StepFive: Story = { args: { step: 5 } };

/** Quarter-hour increments for a meeting agenda. */
export const StepFifteen: Story = { args: { step: 15 } };

/** An am/pm clock that also shows seconds. */
export const TwelveHourWithSeconds: Story = {
  args: { defaultValue: '13:05:45', format: '12h', seconds: true }
};

/** The accepted window shown as help text. */
export const WithHint: Story = {
  args: { hint: 'Office hours are 09:00 to 17:00.' }
};

/** A time the user can clear in one click. */
export const Clearable: Story = { args: { clearable: true } };
