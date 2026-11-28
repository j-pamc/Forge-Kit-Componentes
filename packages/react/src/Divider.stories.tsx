import type { Meta, StoryObj } from '@storybook/react-vite';
import { Divider } from './Divider';

const meta = {
  title: 'Layout/Divider',
  component: Divider,
  tags: ['autodocs']
} satisfies Meta<typeof Divider>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A horizontal solid rule with the default medium spacing. */
export const Solid: Story = {};

/** A dashed rule for secondary groups. */
export const Dashed: Story = { args: { variant: 'dashed' } };

/** A dotted rule for dense lists. */
export const Dotted: Story = { args: { variant: 'dotted' } };

/** A label centred in the line. */
export const WithLabel: Story = { args: { label: 'or' } };

/** A label aligned to the start of the line. */
export const LabelStart: Story = { args: { label: 'Account details', labelPosition: 'start' } };

/** A label aligned to the end of the line. */
export const LabelEnd: Story = { args: { label: 'Billing', labelPosition: 'end' } };

/** No space around the rule, for tight layouts. */
export const NoSpacing: Story = { args: { spacing: 'none' } };

/** Small spacing between stacked sections. */
export const SmallSpacing: Story = { args: { spacing: 'sm' } };

/** A vertical rule between inline controls. */
export const Vertical: Story = { args: { orientation: 'vertical' } };

/** A labelled dashed rule with small spacing in a settings form. */
export const Realistic: Story = {
  args: {
    variant: 'dashed',
    label: 'Contact details',
    labelPosition: 'start',
    spacing: 'sm'
  }
};
