import type { Meta, StoryObj } from '@storybook/react-vite';
import { Logo } from './Logo';

const meta = {
  title: 'Components/Logo',
  component: Logo,
  tags: ['autodocs'],
  args: {
    src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='80' viewBox='0 0 160 40'%3E%3Crect x='2' y='6' width='28' height='28' rx='7' fill='%234f46e5'/%3E%3Cpath d='M10 26V14h10M10 20h8' fill='none' stroke='white' stroke-width='3' stroke-linecap='round'/%3E%3Crect x='40' y='14' width='78' height='12' rx='6' fill='%234f46e5'/%3E%3C/svg%3E",
    srcDark: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='80' viewBox='0 0 160 40'%3E%3Crect x='2' y='6' width='28' height='28' rx='7' fill='%23a5b4fc'/%3E%3Cpath d='M10 26V14h10M10 20h8' fill='none' stroke='%230f172a' stroke-width='3' stroke-linecap='round'/%3E%3Crect x='40' y='14' width='78' height='12' rx='6' fill='%23e2e8f0'/%3E%3C/svg%3E",
    alt: 'ForgeKC'
  }
} satisfies Meta<typeof Logo>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @deprecated Use the LogoMode story of Image instead. */
export const Medium: Story = {};
export const Small: Story = { args: { height: 'sm' } };
export const Large: Story = { args: { height: 'lg' } };
export const ExtraLarge: Story = { args: { height: 'xl' } };
export const Linked: Story = { args: { href: '/' } };
