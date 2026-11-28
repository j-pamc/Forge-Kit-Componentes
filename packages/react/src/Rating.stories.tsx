import type { Meta, StoryObj } from '@storybook/react-vite';
import { Rating } from './Rating';

const meta = {
  title: 'Components/Rating',
  component: Rating,
  tags: ['autodocs'],
  args: { label: 'Rate this product', defaultValue: 3 }
} satisfies Meta<typeof Rating>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Five stars with a preselected rating. */
export const Default: Story = {};

/** A different saved rating loaded into the group. */
export const WithValue: Story = { args: { defaultValue: 4 } };

/** A rating required before a review can be submitted. */
export const Invalid: Story = { args: { error: 'Choose a rating before submitting' } };

/** A rating that cannot be cleared once chosen. */
export const Required: Story = { args: { required: true } };

/** A read-only display of a saved score. */
export const ReadOnly: Story = { args: { readOnly: true } };

/** A rating that cannot be changed while the review is locked. */
export const Disabled: Story = { args: { disabled: true } };

/** Dense review lists. */
export const Small: Story = { args: { size: 'sm' } };

/** The default star size for a review form. */
export const Medium: Story = { args: { size: 'md' } };

/** Touch-friendly stars on mobile. */
export const Large: Story = { args: { size: 'lg' } };

/** A project review with five stars, a hint and a required score. */
export const Realistic: Story = {
  args: {
    label: 'Rate this project',
    defaultValue: 4,
    max: 5,
    allowHalf: false,
    hint: 'One to five stars; your review is anonymous.',
    required: true,
    size: 'md'
  }
};

/** A ten-point scale for detailed feedback. */
export const TenStars: Story = { args: { max: 10, defaultValue: 7 } };

/** A scale that accepts half stars. */
export const HalfStars: Story = { args: { allowHalf: true, defaultValue: 3.5 } };

/** Extra context next to the stars. */
export const WithHint: Story = { args: { hint: 'Rate the delivery experience' } };

/** An accessible announcement that names the value and the scale. */
export const CustomText: Story = {
  args: { texts: { value: 'Rating {value} out of {max}' } }
};
