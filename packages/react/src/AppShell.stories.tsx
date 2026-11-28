import type { Meta, StoryObj } from '@storybook/react-vite';
import { AppShell } from './AppShell';

const meta = {
  title: 'Layout/AppShell',
  component: AppShell,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Full-viewport frame with header, optional sidebar, main and footer landmarks. The first tab stop is a skip link that becomes visible on focus.'
      }
    }
  }
} satisfies Meta<typeof AppShell>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Header, sidebar, main and footer with the default skip link. */
export const Default: Story = {
  args: {
    header: 'Apollo CRM',
    sidebar: 'Overview · Accounts · Deals · Tasks',
    children: 'Welcome back, Ada. You have 4 tasks due today.',
    footer: 'Internal workspace · Last synced 2 minutes ago'
  }
};

/** A single column: with no sidebar there is no drawer toggle on narrow screens. */
export const NoSidebar: Story = {
  args: { header: 'Apollo CRM', children: 'Account details for Acme Corporation.' }
};

/** A complementary aside follows main and moves below it on narrow screens. */
export const WithAside: Story = {
  args: {
    header: 'Apollo CRM',
    sidebar: 'Overview · Accounts · Deals',
    aside: 'Recent activity: 3 notes, 2 calls.',
    children: 'Pipeline for November.'
  }
};

/** The header stays visible while the main region scrolls. */
export const StickyHeader: Story = {
  args: {
    header: 'Apollo CRM',
    sidebar: 'Overview · Accounts',
    stickyHeader: true,
    children: 'Scroll the main area; the header stays in place.'
  }
};

/** Framed, 100dvh shell with its own scroll container. */
export const FixedLayout: Story = {
  args: {
    header: 'Apollo CRM',
    sidebar: 'Overview · Accounts · Deals',
    layout: 'fixed',
    children: 'A framed application that fills the viewport.'
  }
};

/** Normal document scrolling: the default layout. */
export const ScrollLayout: Story = {
  args: { header: 'Apollo CRM', layout: 'scroll', children: 'The page scrolls with the document.' }
};

/** Extra skip links for a page with more than one region. */
export const CustomSkipLinks: Story = {
  args: {
    mainId: 'workspace-main',
    skipLinks: [
      { href: '#workspace-main', label: 'Skip to content' },
      { href: '#workspace-footer', label: 'Skip to footer' }
    ],
    header: 'Apollo CRM',
    children: 'Press Tab on load to reveal the skip links.'
  }
};

/** Semantic landmarks remain; only the library classes are dropped. */
export const Unstyled: Story = {
  args: {
    header: 'Apollo CRM',
    sidebar: 'Overview · Accounts',
    unstyled: true,
    children: 'The same landmarks without the fkc-* classes.'
  }
};

/** An empty main region is still a valid page frame. */
export const Empty: Story = { args: { header: 'Apollo CRM' } };

/** All shell parts together in one workspace frame. */
export const Realistic: Story = {
  args: {
    mainId: 'apollo-main',
    skipLinks: [{ href: '#apollo-main', label: 'Skip to workspace content' }],
    header: 'Apollo CRM · Acme Corporation',
    sidebar: 'Overview · Accounts · Deals · Tasks · Reports',
    aside: 'Account owner: Ada Lovelace · Renewal on 15 December',
    footer: '© 2026 Apollo CRM · Privacy · Accessibility',
    stickyHeader: true,
    layout: 'fixed',
    children: 'Q4 pipeline: 24 open deals, 6 closing this month.'
  }
};
