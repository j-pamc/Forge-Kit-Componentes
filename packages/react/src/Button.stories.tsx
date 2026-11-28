import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';

const meta = {
  title: 'Components/Button',
  component: Button,
  tags: ['autodocs'],
  args: {
    children: 'Save changes'
  },
  argTypes: {
    variant: {
      control: 'select',
      options: ['primary', 'secondary', 'outline', 'ghost', 'danger', 'link']
    },
    size: {
      control: 'inline-radio',
      options: ['sm', 'md', 'lg']
    },
    loading: { control: 'boolean' },
    disabled: { control: 'boolean' }
  }
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The main action of a form; use one primary button per view. */
export const Primary: Story = {};

/** A secondary action next to a primary one, such as cancelling an edit. */
export const Secondary: Story = { args: { variant: 'secondary', children: 'Cancel' } };

/** An action that should be visible but not compete with the primary one. */
export const Outline: Story = { args: { variant: 'outline', children: 'View details' } };

/** A low-emphasis action inside a card or a toolbar. */
export const Ghost: Story = { args: { variant: 'ghost', children: 'Add note' } };

/** An irreversible action; pair it with a confirmation step. */
export const Danger: Story = { args: { variant: 'danger', children: 'Delete project' } };

/** Navigation to another page, styled as a button for alignment. */
export const Link: Story = { args: { variant: 'link', children: 'Open project' } };

/** Dense toolbars and tables. */
export const Small: Story = { args: { size: 'sm' } };

/** The default height for page-level actions. */
export const Medium: Story = { args: { size: 'md' } };

/** Prominent actions such as a landing-page call to action. */
export const Large: Story = { args: { size: 'lg' } };

/** An action whose result is still pending; the label keeps its width. */
export const Loading: Story = { args: { loading: true, children: 'Saving…' } };

/** An action the user cannot take yet, with the reason given nearby. */
export const Disabled: Story = { args: { disabled: true, children: 'Publish' } };

/** A project action that combines a shortcut, an icon and the approved tone. */
export const Realistic: Story = {
  args: {
    children: 'Approve request',
    variant: 'primary',
    size: 'md',
    icon: '✓',
    shortcut: 'Mod+A'
  }
};
