import type { Meta, StoryObj } from '@storybook/react-vite';
import { Link } from './Link';

const meta = {
  title: 'Foundations/Link',
  component: Link,
  tags: ['autodocs'],
  args: { href: '/docs', children: 'Read the docs' }
} satisfies Meta<typeof Link>;

export default meta;
type Story = StoryObj<typeof meta>;

/** An internal destination with a plain anchor. */
export const Internal: Story = {};

/** An external destination gets a secured rel and the external-link icon. */
export const External: Story = {
  args: { href: 'https://example.com', external: true, children: 'Example site' }
};

/** A custom colour for a branded surface. */
export const WithColor: Story = {
  args: { color: '#2f6fed', children: 'Open the account' }
};

/** A tip adds context without extra visible text. */
export const WithTooltip: Story = {
  args: { href: '/reports', children: 'Quarterly report', tooltip: 'Opens the saved report view' }
};

/** Non-http destinations stay internal. */
export const Mailto: Story = {
  args: { href: 'mailto:ada@example.com', children: 'Email Ada' }
};

/** An empty label still keeps the destination. */
export const Empty: Story = { args: { children: '', 'aria-label': 'Documentation' } };

/** A long path to a CRM record. */
export const Realistic: Story = {
  args: {
    href: '/accounts/acme/opportunities/q4-renewal',
    children: 'Open the Q4 renewal opportunity'
  }
};
