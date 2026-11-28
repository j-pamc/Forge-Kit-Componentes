import type { Meta, StoryObj } from '@storybook/react-vite';
import { Accordion } from './Accordion';

const meta = {
  title: 'Navigation/Accordion',
  component: Accordion,
  tags: ['autodocs'],
  args: {
    label: 'Project settings',
    defaultValue: 'general',
    items: [
      { id: 'general', title: 'General', content: 'Workspace name and locale.' },
      { id: 'members', title: 'Members', content: 'Invite people and set roles.' },
      { id: 'billing', title: 'Billing', content: 'Plan and invoices.' }
    ]
  }
} satisfies Meta<typeof Accordion>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Single: Story = {};
export const Collapsible: Story = { args: { collapsible: true } };
export const Multiple: Story = { args: { type: 'multiple', defaultValue: ['general', 'members'] } };
export const HeadingLevel2: Story = { args: { headingLevel: 2 } };
export const DisabledItem: Story = {
  args: {
    items: [
      { id: 'general', title: 'General', content: 'Workspace name and locale.' },
      { id: 'billing', title: 'Billing', content: 'Requires owner access.', disabled: true }
    ]
  }
};
export const Labeled: Story = { args: { label: 'Apollo settings' } };
export const Realistic: Story = {
  args: {
    label: 'Project Apollo settings',
    type: 'multiple',
    defaultValue: ['general', 'members'],
    headingLevel: 2,
    items: [
      { id: 'general', title: 'General', content: 'Apollo, UTC+1, English.' },
      { id: 'members', title: 'Members', content: 'Maya Chen (owner), 6 editors.' },
      { id: 'billing', title: 'Billing', content: 'Team plan, renewed 12 January.', disabled: true }
    ]
  }
};
