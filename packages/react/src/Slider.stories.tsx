import type { Meta, StoryObj } from '@storybook/react-vite';
import { Slider } from './Slider';

const meta = {
  title: 'Components/Slider',
  component: Slider,
  tags: ['autodocs'],
  args: { label: 'Volume', defaultValue: 40 }
} satisfies Meta<typeof Slider>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A single thumb on a 0–100 scale. */
export const Default: Story = {};

/** A saved value loaded into the slider. */
export const WithValue: Story = { args: { defaultValue: 65 } };

/** A slider that cannot be moved while a setting is locked. */
export const Disabled: Story = { args: { disabled: true } };

/** A value that breaks a constraint, with a message below the track. */
export const Invalid: Story = {
  args: { error: 'Choose a value between 0 and 100', errorMessage: 'The value is outside the allowed range.' }
};

/** Dense settings rows. */
export const Small: Story = { args: { size: 'sm', showValue: true } };

/** The default thumb size for a form. */
export const Medium: Story = { args: { size: 'md', showValue: true } };

/** Touch-friendly thumb on mobile. */
export const Large: Story = { args: { size: 'lg', showValue: true } };

/** The current value printed next to the track. */
export const ShowValue: Story = { args: { showValue: true } };

/** Two thumbs for a range, such as a price window. */
export const Range: Story = { args: { defaultValue: [20, 80], showValue: true } };

/** Labelled ticks at meaningful positions. */
export const Marks: Story = {
  args: {
    defaultValue: 50,
    showValue: true,
    marks: [
      { value: 0, label: '0' },
      { value: 50, label: '50' },
      { value: 100, label: '100' }
    ]
  }
};

/** A sprint progress target with steps, ticks, a value field and a hint. */
export const Realistic: Story = {
  args: {
    label: 'Sprint progress',
    defaultValue: 65,
    min: 0,
    max: 100,
    step: 5,
    showValue: true,
    input: true,
    hint: 'Drag the thumb or type a percentage.',
    size: 'md',
    marks: [
      { value: 0, label: '0%' },
      { value: 50, label: '50%' },
      { value: 100, label: '100%' }
    ]
  }
};

/** Snapping to a fixed set of values instead of a continuous scale. */
export const Values: Story = {
  args: {
    defaultValue: 50,
    showValue: true,
    values: [0, 25, 50, 75, 100],
    marks: [0, 25, 50, 75, 100]
  }
};

/** A numeric field beside the thumb for precise entry. */
export const Input: Story = { args: { defaultValue: 40, input: true, showValue: true } };

/** A bottom-to-top scale for vertical space. */
export const Vertical: Story = { args: { orientation: 'vertical', defaultValue: 60 } };

/** A range with a numeric field for each thumb. */
export const RangeWithInputs: Story = {
  args: { defaultValue: [20, 80], input: true, showValue: true }
};
