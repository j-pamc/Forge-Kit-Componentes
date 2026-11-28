import type { Meta, StoryObj } from '@storybook/react-vite';
import { OrgChart } from './OrgChart';

const meta = {
  title: 'Components/OrgChart',
  component: OrgChart,
  tags: ['autodocs'],
  args: {
    label: 'Company',
    root: {
      id: 'ceo',
      label: 'CEO',
      description: 'Leads the company',
      children: [
        { id: 'cto', label: 'CTO', children: [{ id: 'dev', label: 'Engineering' }] },
        { id: 'cfo', label: 'CFO' }
      ]
    }
  }
} satisfies Meta<typeof OrgChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Vertical: Story = {};
export const Horizontal: Story = { args: { orientation: 'horizontal' } };
export const Selectable: Story = { args: { onSelect: () => {} } };
export const Collapsible: Story = { args: { collapsible: true } };
