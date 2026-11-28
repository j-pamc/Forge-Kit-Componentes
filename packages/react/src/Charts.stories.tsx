import type { Meta, StoryObj } from '@storybook/react-vite';
import { Charts } from './Charts';

const meta = {
  title: 'Components/Charts',
  component: Charts,
  tags: ['autodocs'],
  args: {
    title: 'Revenue by week',
    description: 'Weekly revenue against the sales target for Q4.',
    data: [
      { week: 'W1', revenue: 42, target: 50 },
      { week: 'W2', revenue: 58, target: 55 },
      { week: 'W3', revenue: 51, target: 60 },
      { week: 'W4', revenue: 73, target: 65 },
      { week: 'W5', revenue: 68, target: 70 }
    ],
    x: 'week',
    y: 'revenue'
  }
} satisfies Meta<typeof Charts>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Default trend view; use it to compare one measure across ordered categories. */
export const Default: Story = {
  args: {
    type: 'line',
    y: ['revenue', 'target'],
    series: [
      { key: 'revenue', label: 'Revenue' },
      { key: 'target', label: 'Target' }
    ]
  },
  parameters: { docs: { description: { story: 'Use a line for a single trend over ordered categories.' } } }
};

/** Categorical comparison; use bars when exact per-category values matter. */
export const Bar: Story = {
  args: { type: 'bar' },
  parameters: { docs: { description: { story: 'Use bars to compare exact values across a few categories.' } } }
};

/** Continuous trend; use a line when the order on the x axis carries meaning. */
export const Line: Story = {
  args: { type: 'line' },
  parameters: { docs: { description: { story: 'Use a line to show change over time.' } } }
};

/** Filled trend; use an area to stress the size of one series. */
export const Area: Story = {
  args: { type: 'area' },
  parameters: { docs: { description: { story: 'Use an area to emphasise the volume behind one trend.' } } }
};

/** Part-to-whole as slices; use a pie for a handful of categories. */
export const Pie: Story = {
  args: {
    type: 'pie',
    title: 'Revenue by channel',
    x: 'channel',
    y: 'revenue',
    data: [
      { channel: 'Direct', revenue: 120 },
      { channel: 'Partner', revenue: 85 },
      { channel: 'Renewal', revenue: 65 },
      { channel: 'Trial', revenue: 30 }
    ]
  },
  parameters: { docs: { description: { story: 'Use a pie for a small part-to-whole breakdown.' } } }
};

/** Part-to-whole with a readable centre; use a donut to label the total. */
export const Donut: Story = {
  args: {
    type: 'donut',
    title: 'Pipeline by stage',
    x: 'stage',
    y: 'deals',
    data: [
      { stage: 'Qualified', deals: 24 },
      { stage: 'Proposal', deals: 15 },
      { stage: 'Negotiation', deals: 9 },
      { stage: 'Closed', deals: 6 }
    ]
  },
  parameters: { docs: { description: { story: 'Use a donut when the centre can carry the total.' } } }
};

/** Correlation of two numeric fields; use a scatter for distinct observations. */
export const Scatter: Story = {
  args: {
    type: 'scatter',
    title: 'Deal size and cycle length',
    description: 'Larger deals tend to take longer to close.',
    x: 'days',
    y: 'value',
    data: [
      { days: 12, value: 18 },
      { days: 24, value: 42 },
      { days: 31, value: 55 },
      { days: 45, value: 61 },
      { days: 58, value: 90 }
    ]
  },
  parameters: { docs: { description: { story: 'Use a scatter to look for a relationship between two numbers.' } } }
};

/** Mixed drawing types; use a combo for a measure and its target on one plot. */
export const Combo: Story = {
  args: {
    type: 'combo',
    y: ['revenue', 'target'],
    series: [
      { key: 'revenue', label: 'Revenue', type: 'bar' },
      { key: 'target', label: 'Target', type: 'line' }
    ],
    yLabel: 'USD thousands'
  },
  parameters: { docs: { description: { story: 'Use a combo when two series need different marks.' } } }
};

/** Word-sized trend; use compact mode inside a table row or a KPI card. */
export const Compact: Story = {
  args: {
    type: 'line',
    compact: true,
    title: 'Visits',
    data: [
      { index: 1, value: 3 },
      { index: 2, value: 9 },
      { index: 3, value: 6 },
      { index: 4, value: 12 },
      { index: 5, value: 10 }
    ],
    x: 'index',
    y: 'value'
  },
  parameters: { docs: { description: { story: 'Use compact mode for an inline sparkline in dense UI.' } } }
};

/** Pending data; use the loading state while the query is still running. */
export const Loading: Story = {
  args: { type: 'bar', states: { loading: true } },
  parameters: { docs: { description: { story: 'Use the loading state instead of an empty plot during fetch.' } } }
};

/** Failed query; use an error message that explains what to do next. */
export const ErrorState: Story = {
  args: {
    type: 'bar',
    states: { error: 'Revenue data could not be loaded. Refresh to try again.' }
  },
  parameters: { docs: { description: { story: 'Use the error state with a specific, actionable message.' } } }
};

/** Sales dashboard panel: stacked quarterly revenue with named series and axis titles. */
export const Realistic: Story = {
  args: {
    type: 'bar',
    title: 'Revenue by quarter',
    description: 'New business and renewals together reached 280 thousand USD this year.',
    data: [
      { quarter: 'Q1', fresh: 55, renewal: 40 },
      { quarter: 'Q2', fresh: 70, renewal: 45 },
      { quarter: 'Q3', fresh: 62, renewal: 58 },
      { quarter: 'Q4', fresh: 80, renewal: 65 }
    ],
    x: 'quarter',
    y: ['fresh', 'renewal'],
    series: [
      { key: 'fresh', label: 'New business' },
      { key: 'renewal', label: 'Renewals' }
    ],
    stacked: true,
    axes: { x: { label: 'Quarter' }, y: { label: 'USD thousands', min: 0 } }
  },
  parameters: { docs: { description: { story: 'Use this configuration for a stacked sales dashboard panel.' } } }
};
