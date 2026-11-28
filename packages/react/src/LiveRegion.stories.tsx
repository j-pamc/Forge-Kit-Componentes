import type { Meta, StoryObj } from '@storybook/react-vite';
import { LiveRegion } from './LiveRegion';

const meta = {
  title: 'Utilities/LiveRegion',
  component: LiveRegion,
  tags: ['autodocs']
} satisfies Meta<typeof LiveRegion>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Polite: Story = {
  args: { message: 'Project saved', visible: true }
};

export const Assertive: Story = {
  args: { politeness: 'assertive', message: 'The connection was lost', visible: true }
};

export const Busy: Story = {
  args: { message: 'Loading the workspace…', busy: true, visible: true }
};
