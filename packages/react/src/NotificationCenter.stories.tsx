import type { Meta, StoryObj } from '@storybook/react-vite';
import { NotificationCenter } from './NotificationCenter';

const meta = {
  title: 'Components/NotificationCenter',
  component: NotificationCenter,
  tags: ['autodocs'],
  args: {
    label: 'Notifications',
    items: [
      { id: '1', title: 'Build finished', time: 'Just now' },
      { id: '2', title: 'New comment', description: 'Ada replied on T-101', read: true }
    ]
  }
} satisfies Meta<typeof NotificationCenter>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One unread and one read notification. */
export const Default: Story = {};

/** A longer mixed list with relative times. */
export const UnreadAndRead: Story = {
  args: {
    items: [
      { id: '1', title: 'Build finished', time: 'Just now' },
      { id: '2', title: 'Deploy started', time: '2 minutes ago' },
      { id: '3', title: 'New comment', description: 'Ada replied on T-101', read: true }
    ]
  }
};

/** Nothing to show. */
export const Empty: Story = { args: { items: [] } };

/** A custom message for an empty list. */
export const CustomEmptyText: Story = {
  args: { items: [], emptyText: 'You are all caught up on account activity.' }
};

/** The list scrolls inside a fixed block size. */
export const Scrolling: Story = {
  args: {
    maxHeight: '10rem',
    items: [
      { id: '1', title: 'Build finished', time: 'Just now' },
      { id: '2', title: 'Deploy started', time: '2 minutes ago' },
      { id: '3', title: 'Trace uploaded', time: '4 minutes ago' },
      { id: '4', title: 'New comment', description: 'Ada replied on T-101', read: true },
      { id: '5', title: 'Review requested', time: 'Yesterday' }
    ]
  }
};

/** Dense spacing and smaller text. */
export const Small: Story = {
  args: {
    size: 'sm',
    items: [
      { id: '1', title: 'Build finished', time: 'Just now' },
      { id: '2', title: 'New comment', description: 'Ada replied on T-101', read: true }
    ]
  }
};

/** Notification titles can link to the record they concern. */
export const WithLinks: Story = {
  args: {
    items: [
      { id: '1', title: 'Deal won', href: '#deals/apollo', time: 'Just now' },
      { id: '2', title: 'Renewal due', href: '#accounts/acme', description: 'Acme Corporation', read: true }
    ]
  }
};

/** Explicit dates group items under Today, Yesterday or a calendar day. */
export const GroupedByDay: Story = {
  args: {
    items: [
      { id: '1', title: 'Contract signed', time: '09:20', date: '2026-11-27T09:20:00Z' },
      { id: '2', title: 'Approval requested', time: '16:05', date: '2026-11-26T16:05:00Z' },
      { id: '3', title: 'Note added', time: '11:30', date: '2026-11-20T11:30:00Z', read: true }
    ]
  }
};

/** A CRM activity feed with links, unread badges and a scrolling list. */
export const Realistic: Story = {
  args: {
    label: 'Account activity',
    maxHeight: '14rem',
    size: 'md',
    items: [
      { id: 'n1', title: 'Ada mentioned you', description: 'In the Q4 renewal deal', time: 'Just now', href: '#deals/q4-renewal' },
      { id: 'n2', title: 'Contract signed', description: 'Acme Corporation', time: '10:15' },
      { id: 'n3', title: 'Renewal reminder sent', description: 'Globex renewal in 14 days', time: 'Yesterday', read: true, href: '#accounts/globex' },
      { id: 'n4', title: 'New contact added', description: 'Grace Hopper · Tooling', time: 'Yesterday', read: true }
    ]
  }
};
