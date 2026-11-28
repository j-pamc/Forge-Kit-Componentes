import type { Meta, StoryObj } from '@storybook/react-vite';
import { Icon } from './Icon';
import { Select } from './Select';

const meta = {
  title: 'Forms/Select',
  component: Select,
  tags: ['autodocs'],
  args: {
    label: 'Priority',
    options: [
      { value: 'low', label: 'Low' },
      { value: 'medium', label: 'Medium' },
      { value: 'high', label: 'High', disabled: true }
    ]
  }
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A single closed-list choice with three options. */
export const Default: Story = {};

/** A saved choice loaded into the field. */
export const WithValue: Story = { args: { defaultValue: 'medium' } };

/** A choice that cannot be changed while the task is locked. */
export const Disabled: Story = { args: { disabled: true } };

/** A choice that can be read but not changed. */
export const ReadOnly: Story = { args: { defaultValue: 'low', readOnly: true } };

/** A missing choice with a message under the field. */
export const Invalid: Story = { args: { error: 'Pick a priority' } };

/** A choice that must be made before the form can be submitted. */
export const Required: Story = { args: { required: true } };

/** The list while options are being fetched. */
export const Loading: Story = { args: { loading: true } };

/** Dense filter bars. */
export const Small: Story = { args: { size: 'sm' } };

/** Several choices shown as removable chips. */
export const Multiple: Story = {
  args: {
    label: 'Assignees',
    multiple: true,
    defaultValue: ['ada', 'alan'],
    options: [
      { value: 'ada', label: 'Ada Lovelace' },
      { value: 'alan', label: 'Alan Turing' },
      { value: 'grace', label: 'Grace Hopper' },
      { value: 'edsger', label: 'Edsger Dijkstra' }
    ]
  }
};

/** A searchable text field that filters the local options. */
export const Editable: Story = {
  args: {
    label: 'Assignee',
    editable: true,
    placeholder: 'Search people',
    options: [
      { value: 'ada', label: 'Ada Lovelace' },
      { value: 'alan', label: 'Alan Turing' },
      { value: 'grace', label: 'Grace Hopper' }
    ]
  }
};

/** A text field that keeps a new value no option matches. */
export const EditableCreatable: Story = {
  args: {
    label: 'Tag',
    editable: true,
    creatable: true,
    placeholder: 'Type a tag',
    options: [
      { value: 'design', label: 'Design' },
      { value: 'engineering', label: 'Engineering' },
      { value: 'research', label: 'Research' }
    ]
  }
};

/** A searchable multiple select with groups, descriptions and a selection limit. */
export const Realistic: Story = {
  args: {
    label: 'Assignees',
    multiple: true,
    searchable: true,
    defaultValue: ['ada', 'grace'],
    maxSelections: 3,
    hint: 'Search by name or team; pick up to three people.',
    size: 'md',
    options: [
      { value: 'ada', label: 'Ada Lovelace', description: 'Engineering', group: 'Core team' },
      { value: 'alan', label: 'Alan Turing', description: 'Research', group: 'Core team' },
      { value: 'grace', label: 'Grace Hopper', description: 'Platform', group: 'Delivery' },
      { value: 'edsger', label: 'Edsger Dijkstra', description: 'Architecture', group: 'Delivery', disabled: true }
    ]
  }
};

/** The default height for a form field. */
export const Medium: Story = { args: { size: 'md' } };

/** Touch-friendly trigger on mobile. */
export const Large: Story = { args: { size: 'lg' } };

/** A native <select> for mobile forms that prefer the platform picker. */
export const Native: Story = { args: { native: true } };

/** A long option list with a search field above it. */
export const Searchable: Story = {
  args: {
    label: 'Country',
    searchable: true,
    options: [
      { value: 'pt', label: 'Portugal', keywords: ['lisbon'] },
      { value: 'br', label: 'Brasil', keywords: ['são paulo', 'rio'] },
      { value: 'es', label: 'España', keywords: ['madrid'] },
      { value: 'fr', label: 'France', keywords: ['paris'] },
      { value: 'ao', label: 'Angola', keywords: ['luanda'] },
      { value: 'mz', label: 'Moçambique', keywords: ['maputo'] },
      { value: 'cv', label: 'Cabo Verde', keywords: ['praia'] },
      { value: 'gw', label: 'Guiné-Bissau', keywords: ['bissau'] },
      { value: 'st', label: 'São Tomé e Príncipe', keywords: ['são tomé'] },
      { value: 'tl', label: 'Timor-Leste', keywords: ['díli'] },
      { value: 'in', label: 'Índia', keywords: ['goa'] }
    ]
  }
};

/** A choice the user can clear in one click. */
export const Clearable: Story = { args: { defaultValue: 'low', clearable: true } };

/** Extra context under the field. */
export const WithHint: Story = { args: { hint: 'Higher priorities appear first in the board.' } };

/** An option list with no entries yet. */
export const EmptyText: Story = {
  args: { label: 'Country', options: [], emptyText: 'Nothing found' }
};

/** A multiple select with a select-all row and a cap. */
export const MultipleSelectAll: Story = {
  args: {
    label: 'Assignees',
    multiple: true,
    selectAll: true,
    maxSelections: 3,
    options: [
      { value: 'ada', label: 'Ada Lovelace' },
      { value: 'alan', label: 'Alan Turing' },
      { value: 'grace', label: 'Grace Hopper' },
      { value: 'edsger', label: 'Edsger Dijkstra' }
    ]
  }
};

/** Options with icons, descriptions and group headings. */
export const RichOptions: Story = {
  args: {
    label: 'Environment',
    options: [
      {
        value: 'dev',
        label: 'Development',
        description: 'Local preview with seeded data',
        group: 'Local',
        icon: <Icon name="code" size="sm" />
      },
      {
        value: 'staging',
        label: 'Staging',
        description: 'Mirrors production before release',
        group: 'Remote',
        keywords: ['qa', 'test'],
        icon: <Icon name="globe" size="sm" />
      },
      {
        value: 'prod',
        label: 'Production',
        description: 'Live data for end users',
        group: 'Remote',
        icon: <Icon name="lock" size="sm" />
      }
    ]
  }
};

/** Custom rows and value content when the default layout is not enough. */
export const CustomRendering: Story = {
  args: {
    label: 'Assignee',
    defaultValue: 'ada',
    options: [
      { value: 'ada', label: 'Ada Lovelace', description: 'Engineering' },
      { value: 'alan', label: 'Alan Turing', description: 'Research' },
      { value: 'grace', label: 'Grace Hopper', description: 'Compiler team' }
    ],
    renderOption: (option, state) => (
      <span style={{ display: 'flex', gap: '0.5rem', inlineSize: '100%' }}>
        <span>{option.label}</span>
        <span style={{ marginInlineStart: 'auto', color: 'var(--fkc-color-text-muted)' }}>
          {state.selected ? 'Selected' : option.description}
        </span>
      </span>
    ),
    renderValue: (option) => <strong>{option?.label ?? 'Nobody'}</strong>
  }
};
