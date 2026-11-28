import type { Meta, StoryObj } from '@storybook/react-vite';
import { Sidebar } from './Sidebar';

const meta = {
  title: 'Layout/Sidebar',
  component: Sidebar,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Grouped sidebar navigation with a current page, icon collapse, Mod+\\ and a mobile Drawer below 48rem.'
      }
    }
  },
  args: {
    title: 'Workspace',
    navLabel: 'Workspace navigation',
    groups: [
      {
        id: 'workspace',
        label: 'Workspace',
        items: [
          { id: 'home', label: 'Overview', href: '#overview', current: true, icon: '⌂' },
          { id: 'projects', label: 'Projects', href: '#projects', icon: '▦', badge: 12 },
          { id: 'activity', label: 'Activity', href: '#activity', icon: '◷' }
        ]
      },
      {
        id: 'account',
        label: 'Account',
        items: [
          { id: 'settings', label: 'Settings', href: '#settings', icon: '⚙' },
          { id: 'team', label: 'Team', href: '#team', icon: '☰' }
        ]
      }
    ],
    footer: 'Signed in as ana@forgekc.dev'
  }
} satisfies Meta<typeof Sidebar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Default navigation; use it for a normal app sidebar beside the content. */
export const Default: Story = {
  parameters: { docs: { description: { story: 'Use the default sidebar for primary app navigation.' } } }
};

/** Collapsed; use it when the content needs the space and icons still identify items. */
export const Collapsed: Story = {
  args: { defaultCollapsed: true },
  parameters: { docs: { description: { story: 'Start collapsed when the sidebar is secondary to the content.' } } }
};

/** Overlay variant; use it when expansion should float above the page. */
export const Overlay: Story = {
  args: { variant: 'overlay' },
  parameters: { docs: { description: { story: 'Use overlay expansion over wide content.' } } }
};

/** Filter box; use it when the navigation has many groups and items. */
export const Filtered: Story = {
  args: { filter: true, filterPlaceholder: 'Find a page', noResultsLabel: 'No pages match' },
  parameters: { docs: { description: { story: 'Add a filter when users cannot scan every link.' } } }
};

/** Seeded filter; use it when a deep link already supplies search text. */
export const FilteredWithValue: Story = {
  args: { filter: 'project', showCount: true },
  parameters: { docs: { description: { story: 'Seed the filter text from a saved view or deep link.' } } }
};

/** Counts; use them to show how much work each group holds. */
export const WithCounts: Story = {
  args: { showCount: true, collapsibleGroups: true },
  parameters: { docs: { description: { story: 'Show group counts when they help prioritise navigation.' } } }
};

/** Nested items; use them to keep related pages under one disclosure. */
export const Nested: Story = {
  args: {
    defaultGroupOpen: true,
    groups: [
      {
        id: 'sales',
        label: 'Sales',
        showCount: true,
        items: [
          {
            id: 'deals',
            label: 'Deals',
            defaultOpen: true,
            items: [
              { id: 'pipeline', label: 'Pipeline', href: '#pipeline', current: true },
              { id: 'closed', label: 'Closed won', href: '#closed' }
            ]
          },
          { id: 'contacts', label: 'Contacts', href: '#contacts', badge: 34 }
        ]
      }
    ]
  },
  parameters: { docs: { description: { story: 'Nest related pages under a disclosure to shorten the tree.' } } }
};

/** Disabled item; use it for a page that exists but is not yet available. */
export const DisabledItem: Story = {
  args: {
    groups: [
      {
        id: 'workspace',
        label: 'Workspace',
        items: [
          { id: 'home', label: 'Overview', href: '#overview', current: true },
          { id: 'reports', label: 'Reports', href: '#reports', disabled: true },
          { id: 'projects', label: 'Projects', href: '#projects' }
        ]
      }
    ]
  },
  parameters: { docs: { description: { story: 'Keep unavailable pages visible but disabled.' } } }
};

/** Documentation-style navigation with sections, a separator and a nested reference group. */
export const DocsNavigation: Story = {
  args: {
    title: 'Documentation',
    filter: true,
    showCount: true,
    defaultGroupOpen: false,
    activeHref: '/docs/reference/button',
    groups: [
      { type: 'section', label: 'Helpers' },
      {
        id: 'helpers',
        label: 'Helpers',
        items: [
          { id: 'colors', label: 'Colors', href: '/docs/helpers/colors' },
          { id: 'icons', label: 'Icons', href: '/docs/helpers/icons', badge: 42 },
          { id: 'spacing', label: 'Spacing', href: '/docs/helpers/spacing' }
        ]
      },
      { type: 'separator', id: 'sep' },
      { type: 'section', label: 'Reference' },
      {
        id: 'components',
        label: 'Components',
        items: [
          {
            id: 'buttons',
            label: 'Buttons',
            items: [
              { id: 'button', label: 'Button', href: '/docs/reference/button' },
              { id: 'split-button', label: 'Split Button', href: '/docs/reference/split-button' },
              { id: 'toggle', label: 'Toggler', href: '/docs/reference/toggler', disabled: true }
            ]
          },
          { id: 'forms', label: 'Forms', items: [{ id: 'input', label: 'Input', href: '/docs/reference/input' }] }
        ]
      }
    ],
    footer: 'React stable · 42 components'
  },
  parameters: { docs: { description: { story: 'Use this structure for a long documentation tree.' } } }
};

/** CRM app navigation with groups, counts, nested pages and the active item. */
export const Realistic: Story = {
  args: {
    title: 'ForgeCRM',
    navLabel: 'CRM navigation',
    filter: true,
    showCount: true,
    activeHref: '/deals/pipeline',
    defaultGroupOpen: true,
    groups: [
      {
        id: 'sales',
        label: 'Sales',
        count: 18,
        showCount: true,
        items: [
          {
            id: 'deals',
            label: 'Deals',
            defaultOpen: true,
            items: [
              { id: 'pipeline', label: 'Pipeline', href: '/deals/pipeline', current: true },
              { id: 'forecast', label: 'Forecast', href: '/deals/forecast' },
              { id: 'closed', label: 'Closed won', href: '/deals/closed' }
            ]
          },
          { id: 'quotes', label: 'Quotes', href: '/quotes', badge: 5 },
          { id: 'tasks', label: 'Tasks', href: '/tasks', badge: 9 }
        ]
      },
      {
        id: 'customers',
        label: 'Customers',
        items: [
          { id: 'accounts', label: 'Accounts', href: '/accounts' },
          { id: 'contacts', label: 'Contacts', href: '/contacts', badge: 34 },
          { id: 'activity', label: 'Activity', href: '/activity' }
        ]
      },
      { type: 'section', label: 'Insights' },
      {
        id: 'reports',
        label: 'Reports',
        items: [
          { id: 'sales', label: 'Sales performance', href: '/reports/sales' },
          { id: 'export', label: 'Exports', href: '/reports/exports', disabled: true }
        ]
      }
    ],
    footer: 'Signed in as Ana Silva'
  },
  parameters: { docs: { description: { story: 'Use this configuration for a CRM application sidebar.' } } }
};
