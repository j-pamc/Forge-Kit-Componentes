import type { Meta, StoryObj } from '@storybook/react-vite';
import { Navbar } from './Navbar';

const meta = {
  title: 'Layout/Navbar',
  component: Navbar,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Top navigation with a brand, one-level disclosure items, actions and a Drawer menu below 48rem.'
      }
    }
  },
  args: {
    brand: 'ForgeKC',
    brandHref: '/',
    navLabel: 'Main navigation',
    items: [
      { id: 'home', label: 'Home', href: '/', current: true },
      { id: 'docs', label: 'Documentation', href: '/docs' },
      {
        id: 'products',
        label: 'Products',
        children: [
          { id: 'components', label: 'Components', href: '/components' },
          { id: 'tokens', label: 'Tokens', href: '/tokens' }
        ]
      }
    ]
  }
} satisfies Meta<typeof Navbar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Default bar; use it for a standard application header. */
export const Default: Story = {
  parameters: { docs: { description: { story: 'Use the default bar for a conventional page header.' } } }
};

/** Transparent bar; use it over a hero surface. */
export const Transparent: Story = {
  args: { variant: 'transparent' },
  parameters: { docs: { description: { story: 'Use transparent style when the header sits over a hero.' } } }
};

/** Floating bar; use it as a detached pill above the content. */
export const Floating: Story = {
  args: { variant: 'floating' },
  parameters: { docs: { description: { story: 'Use floating style for a detached navigation pill.' } } }
};

/** Sticky bar; use it when links must stay reachable while scrolling. */
export const Sticky: Story = {
  args: { sticky: true },
  parameters: { docs: { description: { story: 'Pin the bar when long pages need persistent navigation.' } } }
};

/** Brand only; use it for a landing page with no sections yet. */
export const NoItems: Story = {
  args: { items: [] },
  parameters: { docs: { description: { story: 'Show only the brand when there is nothing to link to.' } } }
};

/** Text actions; use a short label when a full button is unnecessary. */
export const WithActions: Story = {
  args: { actions: 'Sign in' },
  parameters: { docs: { description: { story: 'Use a compact text action for a single primary link.' } } }
};

/** CRM header with a current item, a products disclosure and a plain-text action. */
export const Realistic: Story = {
  args: {
    brand: 'ForgeCRM',
    brandHref: '/',
    variant: 'default',
    sticky: true,
    moreLabel: 'More links',
    items: [
      { id: 'home', label: 'Overview', href: '/', current: true },
      { id: 'deals', label: 'Deals', href: '/deals' },
      { id: 'contacts', label: 'Contacts', href: '/contacts' },
      {
        id: 'reports',
        label: 'Reports',
        children: [
          { id: 'sales', label: 'Sales performance', href: '/reports/sales' },
          { id: 'exports', label: 'Exports', href: '/reports/exports' }
        ]
      }
    ],
    actions: 'Sign in'
  },
  parameters: { docs: { description: { story: 'Use this configuration for a CRM application header.' } } }
};
