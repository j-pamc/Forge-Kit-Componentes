import type { Meta, StoryObj } from '@storybook/react-vite';
import { CookieBanner } from './CookieBanner';

/**
 * The docs site renders stories from literal args, so `onConsent` is a `null` placeholder:
 * it keeps the callback prop present without a function in the extracted example.
 */
const meta = {
  title: 'Components/CookieBanner',
  component: CookieBanner,
  tags: ['autodocs'],
  args: {
    categories: [
      { id: 'necessary', label: 'Necessary', description: 'Keeps the workspace signed in.', required: true },
      { id: 'analytics', label: 'Analytics', description: 'Counts visits without identifying anyone.' },
      { id: 'marketing', label: 'Marketing', description: 'Personalises the offers we show.' },
      { id: 'preferences', label: 'Preferences', description: 'Remembers your locale and theme.' }
    ],
    onConsent: null,
    storageKey: 'storybook-cookie-banner'
  }
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** Anchored to the bottom of the viewport with the default texts. */
export const Bottom: Story = { args: { storageKey: 'cookie-bottom' } };

/** The same banner anchored to the top. */
export const Top: Story = { args: { position: 'top', storageKey: 'cookie-top' } };

/** Supporting copy explains what will be stored. */
export const WithDescription: Story = {
  args: {
    description: 'Choose which cookies Apollo CRM may use. You can change your mind in settings.',
    storageKey: 'cookie-description'
  }
};

/** A question with only an always-on category: Accept all and Reject all agree. */
export const RequiredOnly: Story = {
  args: {
    categories: [{ id: 'necessary', label: 'Necessary', description: 'Session and security.', required: true }],
    storageKey: 'cookie-required'
  }
};

/** Action labels in the product's voice. */
export const CustomTexts: Story = {
  args: {
    title: 'Your privacy choices',
    texts: { acceptAll: 'Allow all', rejectAll: 'Allow none', customize: 'Customise', save: 'Save choices' },
    storageKey: 'cookie-texts'
  }
};

/** A custom storage key keeps one product's answer separate from another's. */
export const CustomStorageKey: Story = {
  args: { storageKey: 'apollo-crm-consent', title: 'Apollo CRM cookie notice' }
};

/** A consent question for a CRM: required session cookies plus three optional groups. */
export const Realistic: Story = {
  args: {
    title: 'Cookies in Apollo CRM',
    description: 'We use optional cookies to improve reports and remember your preferences.',
    position: 'bottom',
    storageKey: 'apollo-crm-real-consent',
    texts: { acceptAll: 'Accept all', rejectAll: 'Essential only', customize: 'Choose', save: 'Save selection' },
    categories: [
      { id: 'necessary', label: 'Strictly necessary', description: 'Login and security; always on.', required: true },
      { id: 'analytics', label: 'Product analytics', description: 'Helps us see which reports are useful.' },
      { id: 'marketing', label: 'Marketing', description: 'Used to personalise campaigns.' },
      { id: 'preferences', label: 'Preferences', description: 'Remembers your locale and density.' }
    ]
  }
};
