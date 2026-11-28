import type { Meta, StoryObj } from '@storybook/react-vite';
import { Heading } from './Heading';

const meta = {
  title: 'Foundations/Heading',
  component: Heading,
  tags: ['autodocs'],
  args: { level: 2, children: 'Project settings' }
} satisfies Meta<typeof Heading>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The default page-section heading. */
export const Level2: Story = {};

/** The single h1 of a page. */
export const Level1: Story = { args: { level: 1, children: 'Apollo CRM' } };

/** A third-level subsection. */
export const Level3: Story = { args: { level: 3, children: 'Notification settings' } };

/** A fourth-level sub-subsection. */
export const Level4: Story = { args: { level: 4, children: 'Email digests' } };

/** A fifth-level label. */
export const Level5: Story = { args: { level: 5, children: 'Weekly summary' } };

/** The deepest semantic level. */
export const Level6: Story = { args: { level: 6, children: 'Advanced rules' } };

/** Small visual size with big semantics: the two props are independent. */
export const VisualSizeIndependent: Story = {
  args: { level: 2, size: 'sm', children: 'Small visual, big semantics' }
};

/** The medium visual size. */
export const SizeMedium: Story = { args: { size: 'md', children: 'Medium heading' } };

/** A large heading for a feature block. */
export const SizeLarge: Story = { args: { size: 'lg', children: 'Large heading' } };

/** An extra-large display heading. */
export const SizeXLarge: Story = { args: { size: 'xl', children: 'Extra large heading' } };

/** A CSS colour overrides the inherited text colour. */
export const WithColor: Story = { args: { color: '#1f2937', children: 'Coloured heading' } };

/** An account page title: h1 semantics with the largest visual size. */
export const Realistic: Story = {
  args: { level: 1, size: 'xl', children: 'Acme Corporation · Account overview' }
};
