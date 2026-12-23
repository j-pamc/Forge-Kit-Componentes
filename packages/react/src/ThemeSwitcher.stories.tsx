import type { Meta, StoryObj } from '@storybook/react-vite';
import { ThemeSwitcher } from './ThemeSwitcher';

const meta = {
  title: 'Components/ThemeSwitcher',
  component: ThemeSwitcher,
  tags: ['autodocs'],
  args: { label: 'Color mode' }
} satisfies Meta<typeof ThemeSwitcher>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Segmented: Story = {};
export const WithLabels: Story = { args: { showLabels: true } };
export const Toggle: Story = { args: { variant: 'toggle' } };
export const Menu: Story = { args: { variant: 'menu' } };
export const MenuWithAxes: Story = {
  args: { variant: 'menu', contrast: 'high', density: 'compact' }
};
export const Small: Story = { args: { size: 'sm' } };
export const Large: Story = { args: { size: 'lg' } };
export const LightAndDarkOnly: Story = {
  args: { modes: ['light', 'dark'], defaultValue: 'light' }
};
export const WithoutPersistence: Story = {
  args: { applyToPage: false, variant: 'toggle', defaultValue: 'system' }
};
export const WithoutAnimation: Story = { args: { animation: false } };
export const ToggleWithoutAnimation: Story = {
  args: { variant: 'toggle', animation: false }
};
