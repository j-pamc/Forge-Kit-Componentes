import type { Meta, StoryObj } from '@storybook/react-vite';
import { Resizable } from './Resizable';
import { Text } from './Text';

const meta = {
  title: 'Layout/Resizable',
  component: Resizable,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Two panes with an APG Window Splitter handle: arrow/Home/End keys, pointer drag and optional local persistence.'
      }
    }
  }
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** Two side-by-side panes, split at 40%. */
export const Default: Story = {
  args: { start: 'List pane', end: 'Detail pane', defaultValue: 40 }
};

/** Two stacked panes, split at 30% from the top. */
export const Vertical: Story = {
  args: { orientation: 'vertical', start: 'Top pane', end: 'Bottom pane', defaultValue: 30 }
};

/** The separator is removed from the tab order and cannot be dragged. */
export const Disabled: Story = {
  args: { start: 'List pane', end: 'Detail pane', disabled: true }
};

/** A controlled split supplied by the host. */
export const Controlled: Story = {
  args: { start: 'List pane', end: 'Detail pane', value: 60 }
};

/** The handle stops at 25% and 75%, moving in 5% steps. */
export const Constrained: Story = {
  args: { start: 'List pane', end: 'Detail pane', min: 25, max: 75, step: 5 }
};

/** Panes stay side by side at every viewport width. */
export const NoResponsiveCollapse: Story = {
  args: { start: 'List pane', end: 'Detail pane', responsiveCollapse: false }
};

/** Accessible name for the splitter. */
export const WithSeparatorLabel: Story = {
  args: { start: 'List pane', end: 'Detail pane', separatorLabel: 'Resize the panes' }
};

/** The chosen split is remembered in localStorage. */
export const Persisted: Story = {
  args: { start: 'List pane', end: 'Detail pane', persist: 'storybook-split' }
};

/** A CRM list/detail view with a named, constrained splitter. */
export const Realistic: Story = {
  args: {
    start: 'Accounts: Acme Corporation · Globex · Initech',
    end: 'Acme Corporation · 12 contacts · 4 open deals',
    defaultValue: 35,
    min: 20,
    max: 70,
    step: 2,
    separatorLabel: 'Resize the account list',
    responsiveCollapse: true
  }
};

const pane = (label: string) => (
  <div style={{ padding: '1rem', height: '100%' }}>
    <Text as="p" color="muted">
      {label}
    </Text>
  </div>
);

/** Storybook-bound demos with a fixed height around the splitter. */
export const HorizontalDemo: Story = {
  render: () => (
    <div style={{ blockSize: '16rem', border: '1px solid var(--fkc-color-border)' }}>
      <Resizable start={pane('Start pane')} end={pane('End pane')} defaultValue={40} />
    </div>
  )
};

export const VerticalDemo: Story = {
  render: () => (
    <div style={{ blockSize: '20rem', border: '1px solid var(--fkc-color-border)' }}>
      <Resizable
        orientation="vertical"
        start={pane('Top pane')}
        end={pane('Bottom pane')}
        defaultValue={30}
      />
    </div>
  )
};
