import type { Meta, StoryObj } from '@storybook/react-vite';
import { CheckboxGroup } from './CheckboxGroup';

const meta = {
  title: 'Forms/Checkbox',
  component: CheckboxGroup,
  tags: ['autodocs'],
  args: {
    label: 'Notify me about',
    options: [
      { value: 'mentions', label: 'Mentions' },
      { value: 'reviews', label: 'Review requests' },
      { value: 'releases', label: 'Releases', disabled: true }
    ]
  }
} satisfies Meta<typeof CheckboxGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Several independent choices under one legend. */
export const Default: Story = {};

/** Choices that are selected when the form opens. */
export const WithValue: Story = { args: { defaultValue: ['mentions', 'reviews'] } };

/** A group that must have at least one selection; show the reason below the legend. */
export const Invalid: Story = {
  args: { label: 'Channels', error: 'Choose at least one channel to continue' }
};

/** A group where the user has to select at least one option. */
export const Required: Story = { args: { required: true } };

/** A group whose choices are all locked. */
export const Disabled: Story = { args: { disabled: true } };

/** Dense settings forms. */
export const Small: Story = { args: { size: 'sm' } };

/** The default size for a short list of choices. */
export const Medium: Story = { args: { size: 'md' } };

/** Touch-friendly choices on mobile. */
export const Large: Story = { args: { size: 'lg' } };

/** A short list that fits on one or two rows. */
export const Horizontal: Story = { args: { orientation: 'horizontal' } };

/** A project notification preference with a disabled option and a saved selection. */
export const Realistic: Story = {
  args: {
    label: 'Project updates',
    hint: 'Choose the events that land in your inbox.',
    defaultValue: ['mentions', 'releases'],
    required: true,
    size: 'md',
    options: [
      { value: 'mentions', label: 'Mentions' },
      { value: 'reviews', label: 'Review requests' },
      { value: 'releases', label: 'Releases', disabled: true }
    ]
  }
};
