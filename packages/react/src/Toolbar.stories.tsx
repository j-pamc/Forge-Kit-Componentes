import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';
import { Toolbar } from './Toolbar';

const meta = {
  title: 'Navigation/Toolbar',
  component: Toolbar,
  tags: ['autodocs'],
  args: { label: 'Text formatting', children: 'Bold · Italic · Underline' }
} satisfies Meta<typeof Toolbar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A horizontal row with one tab stop and arrow-key navigation. */
export const Horizontal: Story = { args: { orientation: 'horizontal' } };

/** A vertical toolbar follows the up/down arrow axis. */
export const Vertical: Story = { args: { orientation: 'vertical', children: 'Bold\nItalic\nUnderline' } };

/** Compact padding and gaps. */
export const Small: Story = { args: { size: 'sm' } };

/** The default size. */
export const Medium: Story = { args: { size: 'md' } };

/** Roomy padding for touch interfaces. */
export const Large: Story = { args: { size: 'lg' } };

/** Overrides the accessible name of the overflow button. */
export const WithCustomMoreText: Story = { args: { texts: { more: 'More actions' } } };

/** No controls yet. */
export const Empty: Story = { args: { children: '' } };

/** A CRM record toolbar with a name, compact size and a custom overflow label. */
export const Realistic: Story = {
  args: {
    label: 'Account actions',
    size: 'sm',
    orientation: 'horizontal',
    texts: { more: 'More account actions' },
    children: 'Edit · Assign · Email · Archive'
  }
};

/** A Storybook-only demo with real buttons, including a disabled one. */
export const WithDisabledControl: Story = {
  args: { label: 'Text formatting' },
  render: () => (
    <Toolbar label="Text formatting">
      <Button variant="ghost">Bold</Button>
      <Button variant="ghost" disabled>
        Italic
      </Button>
      <Button variant="ghost">Underline</Button>
    </Toolbar>
  )
};
