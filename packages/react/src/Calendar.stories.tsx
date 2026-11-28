import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Calendar } from './Calendar';

const meta = {
  title: 'Dates/Calendar',
  component: Calendar,
  tags: ['autodocs'],
  args: { today: '2026-11-20', defaultMonth: '2026-11-01' }
} satisfies Meta<typeof Calendar>;

export default meta;
type Story = StoryObj<typeof meta>;

function Selected() {
  const [value, setValue] = useState<string | null>('2026-11-08');
  return <Calendar today="2026-11-20" defaultMonth="2026-11-01" value={value} onChange={setValue} />;
}

export const Default: Story = {};
export const WithSelection: Story = { render: () => <Selected /> };
export const WithWeekNumbers: Story = { args: { showWeekNumbers: true } };
export const SundayStart: Story = { args: { firstDayOfWeek: 0 } };
export const Bounded: Story = { args: { min: '2026-11-05', max: '2026-11-25' } };
export const TwoMonths: Story = { args: { numberOfMonths: 2 } };
