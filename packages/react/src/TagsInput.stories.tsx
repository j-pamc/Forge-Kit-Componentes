import type { Meta, StoryObj } from '@storybook/react-vite';
import { TagsInput } from './TagsInput';

const meta = {
  title: 'Components/TagsInput',
  component: TagsInput,
  tags: ['autodocs'],
  args: { label: 'Labels', defaultValue: ['design', 'api'] }
} satisfies Meta<typeof TagsInput>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A field that collects several short labels. */
export const Default: Story = {};

/** Saved labels loaded into the field. */
export const WithValue: Story = { args: { defaultValue: ['frontend', 'api'] } };

/** Labels that cannot be edited while the record is locked. */
export const Disabled: Story = { args: { disabled: true } };

/** Labels that can be read and copied but not changed. */
export const ReadOnly: Story = { args: { readOnly: true } };

/** An empty label set with a message below the field. */
export const Invalid: Story = { args: { error: 'Add at least one label.' } };

/** At least one label is needed before the form can be submitted. */
export const Required: Story = { args: { required: true } };

/** Dense table rows. */
export const Small: Story = { args: { size: 'sm' } };

/** The default height for a form field. */
export const Medium: Story = { args: { size: 'md' } };

/** Touch-friendly chips on mobile. */
export const Large: Story = { args: { size: 'lg' } };

/** A local list of common labels shown while typing. */
export const WithSuggestions: Story = {
  args: { suggestions: ['design', 'frontend', 'api', 'docs'] }
};

/** A project tag field with suggestions, a cap and explicit separators. */
export const Realistic: Story = {
  args: {
    label: 'Project tags',
    defaultValue: ['design', 'frontend'],
    suggestions: ['design', 'frontend', 'api', 'docs', 'research'],
    maxTags: 5,
    separators: [',', 'Enter'],
    hint: 'Press Enter or comma to add a tag.',
    required: true,
    size: 'md'
  }
};

/** A cap on the number of labels. */
export const Limited: Story = { args: { maxTags: 3, defaultValue: ['design', 'api', 'docs'] } };

/** Repeated labels, such as versions of the same item. */
export const AllowDuplicates: Story = {
  args: { allowDuplicates: true, defaultValue: ['design', 'design'] }
};

/** Custom keys that confirm a typed label. */
export const CustomSeparators: Story = {
  args: { separators: [',', ';', 'Enter'], defaultValue: ['design'] }
};

/** Instructions under the field. */
export const WithHint: Story = { args: { hint: 'Press Enter to add a label.' } };
