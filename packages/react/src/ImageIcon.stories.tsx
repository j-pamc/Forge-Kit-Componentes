import type { Meta, StoryObj } from '@storybook/react-vite';
import { ImageIcon } from './ImageIcon';

const meta = {
  title: 'Components/ImageIcon',
  component: ImageIcon,
  tags: ['autodocs'],
  args: {
    src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='black' d='M12 2l2.2 7.1L21 12l-6.8 2.9L12 22l-2.2-7.1L3 12l6.8-2.9z'/%3E%3C/svg%3E"
  }
} satisfies Meta<typeof ImageIcon>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @deprecated Use the IconMode story of Image instead. */
export const Default: Story = {};
export const Small: Story = { args: { size: 'sm' } };
export const Large: Story = { args: { size: 'lg' } };
export const Named: Story = { args: { label: 'Launch' } };
export const CustomColor: Story = {
  args: { color: 'var(--fkc-color-primary)', label: 'Launch' }
};
