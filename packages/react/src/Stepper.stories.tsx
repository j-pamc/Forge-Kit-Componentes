import type { Meta, StoryObj } from '@storybook/react-vite';
import { Stepper } from './Stepper';

const meta = {
  title: 'Components/Stepper',
  component: Stepper,
  tags: ['autodocs'],
  args: {
    label: 'Project setup',
    current: 'payment',
    steps: [
      { id: 'cart', label: 'Cart' },
      { id: 'payment', label: 'Payment' },
      { id: 'confirm', label: 'Confirm' }
    ]
  }
} satisfies Meta<typeof Stepper>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Horizontal: Story = {};
export const Vertical: Story = { args: { orientation: 'vertical' } };
export const Small: Story = { args: { size: 'sm' } };
export const Medium: Story = { args: { size: 'md' } };
export const Large: Story = { args: { size: 'lg' } };
export const WithDescription: Story = {
  args: {
    steps: [
      { id: 'cart', label: 'Cart', description: 'Review your items' },
      { id: 'payment', label: 'Payment', description: 'Card or transfer' },
      { id: 'confirm', label: 'Confirm', description: 'Place the order' }
    ]
  }
};
export const OptionalStep: Story = {
  args: {
    steps: [
      { id: 'cart', label: 'Cart' },
      { id: 'payment', label: 'Payment' },
      { id: 'confirm', label: 'Confirm', optional: true }
    ]
  }
};
export const WithError: Story = {
  args: {
    current: 'confirm',
    steps: [
      { id: 'cart', label: 'Cart' },
      { id: 'payment', label: 'Payment', error: true },
      { id: 'confirm', label: 'Confirm' }
    ]
  }
};
export const Completed: Story = {
  args: {
    current: 'confirm',
    steps: [
      { id: 'cart', label: 'Cart' },
      { id: 'payment', label: 'Payment' },
      { id: 'confirm', label: 'Confirm' }
    ]
  }
};
export const Realistic: Story = {
  args: {
    label: 'Apollo onboarding',
    current: 'members',
    size: 'md',
    texts: { optional: 'Can skip', error: 'Check this step' },
    steps: [
      { id: 'details', label: 'Project details', description: 'Name and deadline' },
      { id: 'members', label: 'Members', description: 'Invite the team', optional: true },
      { id: 'billing', label: 'Billing', description: 'Card details', error: true },
      { id: 'launch', label: 'Launch', description: 'Make it active' }
    ]
  }
};
export const Clickable: Story = {
  args: { current: 'confirm', clickable: true, onChange: () => {} }
};
