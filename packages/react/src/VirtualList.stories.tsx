import type { Meta, StoryObj } from '@storybook/react-vite';
import { FilterBar } from './FilterBar';
import { VirtualList } from './VirtualList';

/**
 * `getKey` and `renderItem` are required callbacks, so these stories need `render` and cannot become
 * literal-args examples in scripts/lib/story-examples.mjs. They remain available in Storybook.
 */

const contacts = [
  { id: 'ana', name: 'Ana Silva', role: 'Account owner' },
  { id: 'bruno', name: 'Bruno Costa', role: 'Solutions engineer' },
  { id: 'carla', name: 'Carla Dias', role: 'Support lead' },
  { id: 'diogo', name: 'Diogo Lopes', role: 'Product manager' },
  { id: 'elisa', name: 'Elisa Nunes', role: 'Customer success' }
];

const meta = {
  title: 'Data Displays/VirtualList',
  component: VirtualList,
  tags: ['autodocs'],
  args: { label: 'Contacts', itemHeight: 40, height: 320, overscan: 6 }
} as Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** Default window; use it when a list is too long to render all at once. */
export const Default: Story = {
  render: (args) => (
    <VirtualList
      {...args}
      items={contacts}
      getKey={(item) => (item as { id: string }).id}
      renderItem={(item) => (item as { name: string }).name}
    />
  ),
  parameters: { docs: { description: { story: 'Use a virtual list for lists longer than a few hundred rows.' } } }
};

/** Dense rows; use a smaller row height for compact tables and pickers. */
export const Dense: Story = {
  args: { itemHeight: 32, height: 200, overscan: 4 },
  render: (args) => (
    <VirtualList
      {...args}
      items={contacts}
      getKey={(item) => (item as { id: string }).id}
      renderItem={(item) => (item as { name: string }).name}
    />
  ),
  parameters: { docs: { description: { story: 'Use smaller rows when the list sits in a narrow panel.' } } }
};

/** Tall viewport; use more height when the list is the main content. */
export const Tall: Story = {
  args: { itemHeight: 48, height: 480, overscan: 8 },
  render: (args) => (
    <VirtualList
      {...args}
      items={contacts}
      getKey={(item) => (item as { id: string }).id}
      renderItem={(item) => (item as { name: string }).name}
    />
  ),
  parameters: { docs: { description: { story: 'Use a tall viewport when the list fills the page.' } } }
};

/** Empty list; use it before the first record arrives. */
export const Empty: Story = {
  args: { label: 'Empty list' },
  render: (args) => <VirtualList {...args} items={[]} getKey={() => ''} renderItem={() => null} />,
  parameters: { docs: { description: { story: 'Show an empty list instead of a blank scroll area.' } } }
};

/** Filtered list; use a filter bar when users must narrow a long list. */
export const WithFilterBar: Story = {
  args: { label: 'People' },
  render: (args) => (
    <VirtualList
      {...args}
      items={contacts}
      getKey={(item) => (item as { id: string }).id}
      renderItem={(item) => (item as { name: string }).name}
      filterBar={
        <FilterBar
          fields={[
            {
              id: 'name',
              label: 'Name',
              type: 'text',
              get: (item) => (item as { name: string }).name
            }
          ]}
        />
      }
    />
  ),
  parameters: { docs: { description: { story: 'Add a filter bar when the list has many similar rows.' } } }
};

/** CRM contact list with roles, owned rows and a taller row height. */
export const Realistic: Story = {
  args: { label: 'Customer contacts', itemHeight: 56, height: 360, overscan: 8 },
  render: (args) => (
    <VirtualList
      {...args}
      items={contacts}
      getKey={(item) => (item as { id: string }).id}
      renderItem={(item) => {
        const contact = item as { name: string; role: string };
        return `${contact.name} — ${contact.role}`;
      }}
    />
  ),
  parameters: { docs: { description: { story: 'Use this configuration for a long CRM contact list.' } } }
};
