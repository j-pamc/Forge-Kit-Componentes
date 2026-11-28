import type { Meta, StoryObj } from '@storybook/react-vite';
import { Nav } from './Nav';

const meta = {
  title: 'Components/Nav',
  component: Nav,
  tags: ['autodocs'],
  args: {
    label: 'Sections',
    items: [
      { id: 'home', label: 'Home', href: '#home', current: true },
      { id: 'docs', label: 'Docs', href: '#docs' }
    ]
  }
} satisfies Meta<typeof Nav>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Plain horizontal links with no visual treatment. */
export const Plain: Story = {};

/** Underlined tab treatment. */
export const Tabs: Story = { args: { variant: 'tabs' } };

/** Pill treatment for a toolbar-like navigation. */
export const Pills: Story = { args: { variant: 'pills' } };

/** A vertical list never collapses into an overflow menu. */
export const Vertical: Story = { args: { orientation: 'vertical' } };

/** The current item is marked with aria-current. */
export const Current: Story = {
  args: {
    items: [
      { id: 'home', label: 'Home', href: '#home' },
      { id: 'docs', label: 'Docs', href: '#docs', current: true }
    ]
  }
};

/** Disabled items render as non-interactive spans. */
export const Disabled: Story = {
  args: {
    items: [
      { id: 'home', label: 'Home', href: '#home', current: true },
      { id: 'archive', label: 'Archive', href: '#archive', disabled: true }
    ]
  }
};

/** No items: the navigation landmark is still present. */
export const Empty: Story = { args: { items: [] } };

/** Overrides the English name of the overflow menu. */
export const CustomMoreLabel: Story = {
  args: {
    moreLabel: 'More sections',
    items: [
      { id: 'overview', label: 'Overview', href: '#overview', current: true },
      { id: 'accounts', label: 'Accounts', href: '#accounts' },
      { id: 'deals', label: 'Deals', href: '#deals' },
      { id: 'tasks', label: 'Tasks', href: '#tasks' },
      { id: 'reports', label: 'Reports', href: '#reports' }
    ]
  }
};

/** Horizontal links that do not fit move into the More menu. */
export const Responsive: Story = {
  args: {
    items: [
      { id: 'home', label: 'Home', href: '#home', current: true },
      { id: 'docs', label: 'Documentation', href: '#docs' },
      { id: 'components', label: 'Components', href: '#components' },
      { id: 'tokens', label: 'Tokens', href: '#tokens' },
      { id: 'about', label: 'About', href: '#about' }
    ]
  }
};

/** A CRM workspace with a current tab, a locked section and an overflow menu. */
export const Realistic: Story = {
  args: {
    label: 'Workspace sections',
    variant: 'tabs',
    moreLabel: 'More sections',
    items: [
      { id: 'overview', label: 'Overview', href: '#overview', current: true },
      { id: 'accounts', label: 'Accounts', href: '#accounts' },
      { id: 'deals', label: 'Deals', href: '#deals' },
      { id: 'tasks', label: 'Tasks', href: '#tasks' },
      { id: 'reports', label: 'Reports', href: '#reports' },
      { id: 'admin', label: 'Admin', href: '#admin', disabled: true }
    ]
  }
};
