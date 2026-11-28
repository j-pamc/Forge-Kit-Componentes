import type { Meta, StoryObj } from '@storybook/react-vite';
import { Sparkline } from './Sparkline';

const meta = {
  title: 'Components/Sparkline',
  component: Sparkline,
  tags: ['autodocs'],
  args: {
    label: 'Weekly signups',
    values: [12, 18, 15, 24, 20, 31, 28]
  }
} satisfies Meta<typeof Sparkline>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Default trend; use it for a compact inline measure in a card. */
export const Line: Story = {
  args: { type: 'line' },
  parameters: { docs: { description: { story: 'Use a line for a small trend inside a dense layout.' } } }
};

/** Filled trend; use it when the volume matters more than each point. */
export const Area: Story = {
  args: { type: 'area' },
  parameters: { docs: { description: { story: 'Use an area when the filled shape reads better than a line.' } } }
};

/** Discrete bars; use them when individual periods should stay distinct. */
export const Bar: Story = {
  args: { type: 'bar' },
  parameters: { docs: { description: { story: 'Use bars to keep each period visually separate.' } } }
};

/** Mixed signs; use bars to show gains and losses around zero. */
export const WithNegatives: Story = {
  args: { type: 'bar', label: 'Net pipeline movement', values: [14, -6, 22, -9, 18, 5] },
  parameters: { docs: { description: { story: 'Use negative bars for a measure that can fall below zero.' } } }
};

/** Wider view; use extra width when the label or card is wide. */
export const Wide: Story = {
  args: { width: 240, height: 48 },
  parameters: { docs: { description: { story: 'Use a wider view for a prominent KPI tile.' } } }
};

/** Taller view; use extra height when the shape needs more detail. */
export const Tall: Story = {
  args: { width: 200, height: 64, type: 'area' },
  parameters: { docs: { description: { story: 'Use a taller view when the sparkline is the focus of a card.' } } }
};

/** No data; use the empty state while waiting for the series to arrive. */
export const Empty: Story = {
  args: { values: [] },
  parameters: { docs: { description: { story: 'Use an empty sparkline instead of a fake flat line.' } } }
};

/** CRM snapshot: qualified leads per day in a pipeline summary card. */
export const Realistic: Story = {
  args: {
    label: 'Qualified leads per day',
    values: [8, 11, 9, 17, 14, 21, 19, 26],
    type: 'area',
    width: 180,
    height: 40
  },
  parameters: { docs: { description: { story: 'Use this configuration for a CRM pipeline summary card.' } } }
};
