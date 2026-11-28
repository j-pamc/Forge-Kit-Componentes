import type { Meta, StoryObj } from '@storybook/react-vite';
import { Scrollspy } from './Scrollspy';

const meta = {
  title: 'Components/Scrollspy',
  component: Scrollspy,
  tags: ['autodocs'],
  args: {
    label: 'On this page',
    items: [
      { id: 'intro', label: 'Introduction' },
      { id: 'usage', label: 'Usage' },
      { id: 'api', label: 'API' }
    ]
  }
} satisfies Meta<typeof Scrollspy>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A short index with the default title and offset. */
export const Default: Story = {};

/** Levels 2 and 3 are indented under their parent. */
export const Nested: Story = {
  args: {
    items: [
      { id: 'intro', label: 'Introduction' },
      { id: 'usage', label: 'Usage' },
      { id: 'api', label: 'API', level: 2 },
      { id: 'props', label: 'Props', level: 3 }
    ]
  }
};

/** Overrides the accessible name of the landmark. */
export const CustomLabel: Story = { args: { label: 'Contents' } };

/** A larger offset keeps the active section below a tall header. */
export const WideOffset: Story = { args: { offset: 120 } };

/** No sections yet: only the heading is rendered. */
export const Empty: Story = { args: { items: [] } };

/** An empty title hides the heading while keeping the list. */
export const HiddenTitle: Story = { args: { title: '' } };

/** A table of contents for a component page. */
export const TableOfContents: Story = {
  name: 'Table of contents',
  args: {
    title: 'On this page',
    items: [
      { id: 'preview', label: 'Preview' },
      { id: 'modes', label: 'Modes' },
      { id: 'table-of-contents', label: 'Table of contents', level: 2 },
      { id: 'sizes', label: 'Sizes' },
      { id: 'api', label: 'API' }
    ]
  }
};

/** The index stays pinned to the top of its scroll container. */
export const Sticky: Story = { args: { sticky: true } };

/** The heading becomes a disclosure in narrow containers. */
export const Collapsible: Story = { args: { collapsible: true } };

/** A CRM settings index with three levels, a wide offset and a collapsible sticky heading. */
export const Realistic: Story = {
  args: {
    label: 'Account settings sections',
    title: 'On this page',
    offset: 96,
    sticky: true,
    collapsible: true,
    items: [
      { id: 'general', label: 'General' },
      { id: 'contact', label: 'Contact details', level: 2 },
      { id: 'address', label: 'Billing address', level: 3 },
      { id: 'team', label: 'Team access', level: 2 },
      { id: 'integrations', label: 'Integrations' },
      { id: 'audit', label: 'Audit log' }
    ]
  }
};
