import type { Meta, StoryObj } from '@storybook/react-vite';
import { Breadcrumb } from './Breadcrumb';

const meta = {
  title: 'Navigation/Breadcrumb',
  component: Breadcrumb,
  tags: ['autodocs']
} satisfies Meta<typeof Breadcrumb>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A short, explicit trail; the last crumb is never a link. */
export const Default: Story = {
  args: {
    items: [
      { label: 'Home', href: '/' },
      { label: 'Accounts', href: '/accounts' },
      { label: 'Acme Corporation' }
    ],
    maxItems: 0
  }
};

/** Trail built from the current pathname and a label map. */
export const Pathname: Story = {
  args: {
    pathname: '/accounts/acme/opportunities/q4-renewal',
    routes: {
      '/accounts': 'Accounts',
      acme: { label: 'Acme Corporation', href: '/accounts/acme' },
      opportunities: 'Opportunities'
    },
    maxItems: 0
  }
};

/** More crumbs than maxItems: the first, an expand button and the last two remain. */
export const Collapsed: Story = {
  args: {
    maxItems: 4,
    items: [
      { label: 'Home', href: '/' },
      { label: 'Accounts', href: '/accounts' },
      { label: 'Acme Corporation', href: '/accounts/acme' },
      { label: 'Opportunities', href: '/accounts/acme/opportunities' },
      { label: 'Q4 renewal', href: '/accounts/acme/opportunities/q4-renewal' },
      { label: 'Edit terms' }
    ]
  }
};

/** Explicit route objects with their own hrefs. */
export const WithRoutes: Story = {
  args: {
    pathname: '/deals/apollo/notes',
    routes: [
      { path: '/deals', label: 'Deals', href: '/deals' },
      { path: '/deals/apollo', label: 'Apollo rollout' },
      { path: '/deals/apollo/notes', label: 'Notes' }
    ],
    maxItems: 0
  }
};

/** Overrides the registry default for the first crumb. */
export const HomeLabel: Story = {
  args: {
    pathname: '/tasks/overdue',
    homeLabel: 'Workspace',
    maxItems: 0
  }
};

/** Any node can separate the crumbs; here a chevron glyph. */
export const CustomSeparator: Story = {
  args: {
    separator: '›',
    items: [
      { label: 'Home', href: '/' },
      { label: 'Tasks', href: '/tasks' },
      { label: 'Overdue' }
    ]
  }
};

/** Overrides the accessible name of the navigation landmark. */
export const AccessibleLabel: Story = {
  args: {
    label: 'Account location',
    items: [
      { label: 'Accounts', href: '/accounts' },
      { label: 'Acme Corporation', href: '/accounts/acme' },
      { label: 'Contacts' }
    ]
  }
};

/** One crumb renders as the current page with no separator. */
export const SingleItem: Story = {
  args: { items: [{ label: 'Dashboard' }], maxItems: 0 }
};

/** No trail yet: the navigation landmark is still present. */
export const Empty: Story = { args: { items: [] } };

/**
 * A deep CRM path. On a wide preview the whole trail shows; below 28rem the middle crumbs
 * move into the ellipsis menu and only the first and last stay visible.
 */
export const Realistic: Story = {
  args: {
    maxItems: 0,
    label: 'Workspace location',
    items: [
      { label: 'Home', href: '/' },
      { label: 'Accounts', href: '/accounts' },
      { label: 'Acme Corporation', href: '/accounts/acme' },
      { label: 'Opportunities', href: '/accounts/acme/opportunities' },
      { label: 'Q4 renewal', href: '/accounts/acme/opportunities/q4-renewal' },
      { label: 'Edit terms' }
    ]
  }
};
