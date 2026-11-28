import type { Meta, StoryObj } from '@storybook/react-vite';
import { iconNames } from '@forgekc/core';
import { Icon } from './Icon';

const meta = {
  title: 'Foundations/Icon',
  component: Icon,
  tags: ['autodocs'],
  args: { name: 'check' },
  argTypes: {
    name: { control: 'select', options: iconNames },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] }
  }
} satisfies Meta<typeof Icon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Check: Story = {};
export const Decorative: Story = { args: { name: 'search' } };
export const Named: Story = { args: { name: 'x', label: 'Close' } };
export const Directional: Story = { args: { name: 'arrow-right', directional: true } };
export const Large: Story = { args: { name: 'home', size: 'lg' } };
