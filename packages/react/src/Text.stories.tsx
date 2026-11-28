import type { Meta, StoryObj } from '@storybook/react-vite';
import { Text } from './Text';

const meta = {
  title: 'Foundations/Text',
  component: Text,
  tags: ['autodocs'],
  args: { children: 'The quick brown fox jumps over the lazy dog.' }
} satisfies Meta<typeof Text>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Default body copy. */
export const Body: Story = {};

/** Smaller copy for secondary information. */
export const Small: Story = { args: { size: 'sm' } };

/** A large lead paragraph. */
export const SizeLarge: Story = { args: { size: 'lg', children: 'A larger lead paragraph.' } };

/** The semantic danger colour for errors. */
export const Danger: Story = { args: { color: 'danger', children: 'Could not save the changes.' } };

/** The semantic success colour for confirmations. */
export const Success: Story = { args: { color: 'success', children: 'The deal was marked as won.' } };

/** Muted supporting copy. */
export const Muted: Story = { args: { color: 'muted' } };

/** A single line with an ellipsis. */
export const Truncated: Story = {
  args: { truncate: true, children: 'A very long line that must not wrap and keeps going and going.' }
};

/** Two lines with an ellipsis; the full text stays available to screen readers. */
export const Clamped: Story = {
  args: {
    lines: 2,
    children:
      'A long description that is cut after two lines with an ellipsis. Everything after the second line stays in the DOM, so screen readers still read the full text and the layout keeps a stable height. Use lines for card descriptions and list previews, and truncate when one line is enough.'
  }
};

/** Inline text with the span element. */
export const AsSpan: Story = { args: { as: 'span', children: 'Inline text' } };

/** A sanitised HTML subset, including kbd and mark. */
export const Html: Story = {
  args: {
    children: null,
    html: 'Save your <u>draft</u> with <kbd>Ctrl</kbd>+<kbd>S</kbd>. Use <mark>caution</mark> when you <s>overwrite</s> replace a file.'
  }
};

/** Markdown with headings, lists, tasks, code and quotes. */
export const Markdown: Story = {
  args: {
    children: null,
    markdown: '# Release notes\n\nThe **editor** now understands *Markdown* and `inline code`.\n\n- Bullet lists\n- [x] Read-only task items\n- [ ] Remaining work\n\n> Content from a CMS no longer needs unsafe HTML.'
  }
};

/** A clamped, muted CRM card description. */
export const Realistic: Story = {
  args: {
    lines: 2,
    color: 'muted',
    children:
      'Acme Corporation is renewing its enterprise plan on 15 December. The account owner is Ada Lovelace and there are four open opportunities, two of which close this month.'
  }
};
