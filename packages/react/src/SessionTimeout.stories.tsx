import type { Meta, StoryObj } from '@storybook/react-vite';
import { SessionTimeout } from './SessionTimeout';

const meta = {
  title: 'Components/SessionTimeout',
  component: SessionTimeout,
  tags: ['autodocs'],
  args: { timeoutMinutes: 30, warnMinutes: 2 }
} satisfies Meta<typeof SessionTimeout>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A 30-minute session with a warning two minutes before expiry. */
export const Default: Story = {};

/** A short warning window: the dialog opens quickly in the preview. */
export const Warning: Story = { args: { timeoutMinutes: 0.05, warnMinutes: 0.05 } };

/** The inactivity timer is paused, so no warning appears. */
export const Inactive: Story = { args: { active: false } };

/** A shorter work session with a one-minute warning. */
export const ShortSession: Story = { args: { timeoutMinutes: 5, warnMinutes: 1 } };

/** Product-specific wording for the warning dialog. */
export const CustomTexts: Story = {
  args: {
    texts: {
      title: 'Still working?',
      message: 'Your Apollo CRM session expires soon. Choose Stay signed in to keep working.',
      extend: 'Stay signed in',
      signOut: 'Sign out now'
    }
  }
};

/** A long CRM session with a generous warning window and custom actions. */
export const Realistic: Story = {
  args: {
    timeoutMinutes: 45,
    warnMinutes: 5,
    active: true,
    texts: {
      title: 'Your session is about to expire',
      message: 'You have been inactive for 40 minutes. Stay signed in to keep your work.',
      extend: 'Stay signed in',
      signOut: 'Sign out'
    }
  }
};

/** A demo that reports the Extend action. */
export const Extended: Story = {
  args: { timeoutMinutes: 0.05, warnMinutes: 0.05, onExtend: () => {} }
};

/** A demo that reports expiry. */
export const Expired: Story = {
  args: { timeoutMinutes: 0.05, warnMinutes: 0.05, onExpire: () => {} }
};
