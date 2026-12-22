import type { Meta, StoryObj } from '@storybook/react-vite';
import { FilterBar } from './FilterBar';
import { Scheduler } from './Scheduler';

const meta = {
  title: 'Components/Scheduler',
  component: Scheduler,
  tags: ['autodocs'],
  args: {
    label: 'Team calendar',
    defaultDate: '2026-11-12',
    items: [
      {
        id: 'a',
        title: 'Sprint planning',
        start: '2026-11-12T09:00',
        end: '2026-11-12T10:00',
        color: '#2563eb'
      },
      {
        id: 'b',
        title: 'Design review',
        start: '2026-11-13T14:00',
        end: '2026-11-13T15:30',
        color: '#9333ea'
      },
      {
        id: 'c',
        title: 'Retrospective',
        start: '2026-11-12T11:00',
        end: '2026-11-12T12:00',
        color: '#16a34a'
      }
    ]
  }
} satisfies Meta<typeof Scheduler>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Week view; use it for a team schedule across several days. */
export const Week: Story = {
  args: { defaultView: 'week' },
  parameters: { docs: { description: { story: 'Use the week view for a shared team schedule.' } } }
};

/** Day view; use it when the hour-by-hour detail matters. */
export const Day: Story = {
  args: { defaultView: 'day' },
  parameters: { docs: { description: { story: 'Use the day view for a detailed hourly agenda.' } } }
};

/** Month view; use it for deadlines and milestones. */
export const Month: Story = {
  args: { defaultView: 'month' },
  parameters: { docs: { description: { story: 'Use the month view to scan deadlines.' } } }
};

/** Agenda view; use it for a compact chronological list. */
export const Agenda: Story = {
  args: { defaultView: 'agenda' },
  parameters: { docs: { description: { story: 'Use the agenda view for a scrollable list of events.' } } }
};

/** Resource columns; use them to see who owns each meeting. */
export const WithResources: Story = {
  args: {
    defaultView: 'day',
    resources: [
      { id: 'ana', title: 'Ana' },
      { id: 'bruno', title: 'Bruno' }
    ],
    items: [
      { id: 'a', title: 'Planning', start: '2026-11-12T09:00', end: '2026-11-12T10:00', resourceId: 'ana' },
      { id: 'b', title: 'Review', start: '2026-11-12T14:00', end: '2026-11-12T15:30', resourceId: 'bruno' }
    ]
  },
  parameters: { docs: { description: { story: 'Use resources to compare calendars side by side.' } } }
};

/** Working hours only; use a shorter day when meetings never run late. */
export const CustomHours: Story = {
  args: { defaultView: 'day', dayStartHour: 9, dayEndHour: 17, step: 15 },
  parameters: { docs: { description: { story: 'Limit the grid to working hours with a finer step.' } } }
};

/** Overflow limit; use a small limit when day cells must stay short. */
export const MoreEvents: Story = {
  args: { defaultView: 'month', maxEventsPerDay: 1 },
  parameters: { docs: { description: { story: 'Lower the per-day limit to keep month cells compact.' } } }
};

/** Empty calendar; use it before the first meeting is scheduled. */
export const Empty: Story = {
  args: { defaultView: 'month', items: [] },
  parameters: { docs: { description: { story: 'Show an empty calendar instead of a fake event.' } } }
};

/** CRM week of meetings with resources, colours and a working-hours grid. */
export const Realistic: Story = {
  args: {
    label: 'Customer success week',
    defaultView: 'week',
    defaultDate: '2026-11-12',
    locale: 'en',
    dayStartHour: 8,
    dayEndHour: 18,
    step: 30,
    resources: [
      { id: 'ana', title: 'Ana â€” Account owner' },
      { id: 'bruno', title: 'Bruno â€” Solutions' },
      { id: 'carla', title: 'Carla â€” Support' }
    ],
    items: [
      {
        id: 'kickoff',
        title: 'Acme kickoff',
        start: '2026-11-09T09:00',
        end: '2026-11-09T10:30',
        resourceId: 'ana',
        color: '#2563eb'
      },
      {
        id: 'demo',
        title: 'Product demo',
        start: '2026-11-10T14:00',
        end: '2026-11-10T15:00',
        resourceId: 'bruno',
        color: '#9333ea'
      },
      {
        id: 'checkin',
        title: 'Renewal check-in',
        start: '2026-11-11T11:00',
        end: '2026-11-11T11:30',
        resourceId: 'ana',
        color: '#16a34a'
      },
      {
        id: 'support',
        title: 'Escalation review',
        start: '2026-11-12T16:00',
        end: '2026-11-12T17:00',
        resourceId: 'carla',
        color: '#dc2626'
      },
      {
        id: 'retro',
        title: 'Team retrospective',
        start: '2026-11-13T15:00',
        end: '2026-11-13T16:00',
        resourceId: 'bruno',
        color: '#d97706'
      }
    ]
  },
  parameters: { docs: { description: { story: 'Use this configuration for a customer success week.' } } }
};

/** Filter bar composition for calendars with many events. */
export const WithFilterBar: Story = {
  render: (args) => (
    <Scheduler
      {...args}
      filterBar={
        <FilterBar
          fields={[{ id: 'title', label: 'Title', type: 'text', get: (event: { title: string }) => event.title }]}
        />
      }
    />
  ),
  parameters: { docs: { description: { story: 'Use a filter bar when the calendar holds many events.' } } }
};
