import type { Meta, StoryObj } from '@storybook/react-vite';
import { TransferList } from './TransferList';

const meta = {
  title: 'Forms/TransferList',
  component: TransferList,
  tags: ['autodocs'],
  args: {
    label: 'Team',
    availableLabel: 'Available people',
    chosenLabel: 'Team members',
    items: [
      { id: 'ada', label: 'Ada Lovelace', description: 'Staff engineer · Data platform' },
      { id: 'alan', label: 'Alan Turing', description: 'Principal researcher · Applied AI' },
      { id: 'grace', label: 'Grace Hopper', description: 'Engineering manager · Tooling' },
      { id: 'linus', label: 'Linus Torvalds', description: 'Systems architect · Kernel' },
      { id: 'margaret', label: 'Margaret Hamilton', description: 'Flight software lead · Reliability' },
      { id: 'barbara', label: 'Barbara Liskov', description: 'Programming languages · Design' },
      { id: 'katherine', label: 'Katherine Johnson', description: 'Analytics lead · Operations research' },
      { id: 'edsger', label: 'Edsger Dijkstra', description: 'Distinguished engineer · Algorithms' },
      { id: 'donald', label: 'Donald Knuth', description: 'Algorithm researcher · Performance' },
      { id: 'radia', label: 'Radia Perlman', description: 'Network architect · Protocols' },
      { id: 'frances', label: 'Frances Allen', description: 'Compiler optimiser · Parallelism' },
      { id: 'tim', label: 'Tim Berners-Lee', description: 'Web standards lead · Open platforms' }
    ],
    defaultValue: ['ada', 'grace']
  }
} satisfies Meta<typeof TransferList>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Two people already chosen; the rest are available to move. */
export const Default: Story = {};

/** Compact control height for dense forms. */
export const Small: Story = { args: { size: 'sm' } };

/** Search fields above both panes. */
export const Filterable: Story = { args: { searchable: true } };

/** One member is locked and cannot be moved back. */
export const DisabledItems: Story = {
  args: {
    items: [
      { id: 'ada', label: 'Ada Lovelace', description: 'Staff engineer · Data platform' },
      { id: 'alan', label: 'Alan Turing', description: 'Principal researcher · Applied AI', disabled: true },
      { id: 'grace', label: 'Grace Hopper', description: 'Engineering manager · Tooling' },
      { id: 'linus', label: 'Linus Torvalds', description: 'Systems architect · Kernel' }
    ],
    defaultValue: ['ada']
  }
};

/** Search plus a locked item. */
export const FilterableDisabled: Story = {
  args: {
    searchable: true,
    items: [
      { id: 'ada', label: 'Ada Lovelace', description: 'Staff engineer · Data platform', disabled: true },
      { id: 'alan', label: 'Alan Turing', description: 'Principal researcher · Applied AI' },
      { id: 'grace', label: 'Grace Hopper', description: 'Engineering manager · Tooling' },
      { id: 'linus', label: 'Linus Torvalds', description: 'Systems architect · Kernel' }
    ],
    defaultValue: ['grace']
  }
};

/** Every person is on the team: the available pane is empty. */
export const AllChosen: Story = {
  args: {
    defaultValue: ['ada', 'alan', 'grace', 'linus', 'margaret', 'barbara', 'katherine', 'edsger', 'donald', 'radia', 'frances', 'tim']
  }
};

/** No people to assign. */
export const Empty: Story = { args: { items: [], defaultValue: [] } };

/** The team assignment is mandatory. */
export const Required: Story = { args: { required: true } };

/** An invalid group with a visible message. */
export const Invalid: Story = {
  args: { error: 'Assign at least one team member', defaultValue: [] }
};

/** All interactive elements are disabled. */
export const Disabled: Story = { args: { disabled: true } };

/** A CRM team assignment with search, a hint, a required marker and a hidden form name. */
export const Realistic: Story = {
  args: {
    label: 'Apollo account team',
    availableLabel: 'Available',
    chosenLabel: 'Assigned to account',
    hint: 'Assigned people receive deal updates and renewal reminders.',
    name: 'accountTeam',
    required: true,
    searchable: true,
    size: 'md',
    maxHeight: '18rem',
    defaultValue: ['ada', 'grace'],
    items: [
      { id: 'ada', label: 'Ada Lovelace', description: 'Account executive' },
      { id: 'grace', label: 'Grace Hopper', description: 'Solutions engineer' },
      { id: 'sam', label: 'Sam Okafor', description: 'Customer success' },
      { id: 'maya', label: 'Maya Chen', description: 'Product specialist', disabled: true },
      { id: 'leo', label: 'Leo Martins', description: 'Implementation lead' }
    ],
    texts: { search: 'Find a person', empty: 'Nobody left to assign' }
  }
};
