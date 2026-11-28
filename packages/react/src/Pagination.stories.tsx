import type { Meta, StoryObj } from '@storybook/react-vite';
import { Pagination } from './Pagination';

const meta = {
  title: 'Navigation/Pagination',
  component: Pagination,
  tags: ['autodocs'],
  args: { label: 'Projects', total: 120, page: 3, pageSize: 10 }
} satisfies Meta<typeof Pagination>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const FirstPage: Story = { args: { page: 1 } };
export const WithTotal: Story = { args: { showTotal: true } };
export const WithPageSize: Story = { args: { pageSizeOptions: [10, 25, 50] } };
export const Compact: Story = { args: { compact: true } };
export const WideWindow: Story = { args: { siblings: 2, boundaries: 2, page: 6 } };
export const CursorPaging: Story = {
  args: { hasNext: true, total: 120, page: 4, label: 'Next projects' }
};
export const Realistic: Story = {
  args: {
    label: 'Projects',
    total: 248,
    page: 3,
    pageSize: 10,
    pageSizeOptions: [10, 25, 50],
    showTotal: true,
    siblings: 1,
    boundaries: 1
  }
};
