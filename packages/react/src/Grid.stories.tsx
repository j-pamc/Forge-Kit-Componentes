import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from './Badge';
import { Grid } from './Grid';
import { GridItem } from './GridItem';
import { Text } from './Text';

const meta = {
  title: 'Layout/Grid',
  component: Grid,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          '12-column grid with container-query spans. `GridItem` responds to the Grid width (30/48/64rem), not the viewport.'
      }
    }
  }
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** The default 12-column grid with medium gaps. */
export const Default: Story = { args: { children: '12 columns · medium gap' } };

/** Two equal columns for a settings layout. */
export const TwoColumns: Story = { args: { columns: 2, children: 'Left · Right' } };

/** Four columns for a compact card row. */
export const FourColumns: Story = { args: { columns: 4, children: 'One · Two · Three · Four' } };

/** No gap between columns. */
export const NoGap: Story = { args: { gap: 'none', children: 'Flush columns' } };

/** Small gaps in dense forms. */
export const CompactGap: Story = { args: { gap: 'sm', children: 'Compact columns' } };

/** Extra-large gaps for a landing grid. */
export const WideGap: Story = { args: { gap: 'xl', children: 'Roomy columns' } };

/** Column count changes with the grid's own width, not the viewport. */
export const ResponsiveColumns: Story = {
  args: {
    columns: { base: 1, sm: 2, md: 4, lg: 6 },
    children: '1 → 2 → 4 → 6 columns'
  }
};

/** Gap changes with the same container breakpoints. */
export const ResponsiveGap: Story = {
  args: { gap: { base: 'sm', md: 'lg' }, children: 'Small gap grows to large' }
};

/** Any element can own the grid context. */
export const AsSection: Story = {
  args: { as: 'section', columns: 3, children: 'A section element laid out as a grid' }
};

/** An empty grid still establishes the column context. */
export const Empty: Story = { args: { children: '' } };

/** A CRM overview laid out as one column on narrow cards and three on wide ones. */
export const Realistic: Story = {
  args: {
    columns: { base: 1, md: 2, lg: 3 },
    gap: 'md',
    children: 'Overview · Accounts · Deals'
  }
};

function Cell({ label, span, spanSm, spanMd }: { label: string; span: number; spanSm?: number; spanMd?: number }) {
  return (
    <GridItem span={span} spanSm={spanSm} spanMd={spanMd}>
      <div style={{ border: '1px solid var(--fkc-color-border)', borderRadius: 'var(--fkc-radius-md)', padding: '0.75rem' }}>
        <Badge variant="neutral">{label}</Badge>
      </div>
    </GridItem>
  );
}

/** Twelve columns split into 12, 6/6 and 4/4/4 rows. */
export const TwelveColumns: Story = {
  render: () => (
    <Grid gap="sm">
      <Cell label="12" span={12} />
      <Cell label="6 / 6" span={6} />
      <Cell label="6 / 6" span={6} />
      <Cell label="4 / 4 / 4" span={4} />
      <Cell label="4 / 4 / 4" span={4} />
      <Cell label="4 / 4 / 4" span={4} />
    </Grid>
  )
};

/** The same items in two containers: 2 columns become 3 and 4 as the container grows. */
export const ContainerQuerySpans: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <Text as="p" color="muted">
        The same items in two containers: 2 columns become 3 and 4 as the container grows.
      </Text>
      <div style={{ inlineSize: '24rem', border: '1px dashed var(--fkc-color-border)', padding: '0.5rem' }}>
        <Grid gap="sm">
          <Cell label="2 → 3 → 4" span={2} spanSm={3} spanMd={4} />
          <Cell label="2 → 3 → 4" span={2} spanSm={3} spanMd={4} />
          <Cell label="2 → 3 → 4" span={2} spanSm={3} spanMd={4} />
        </Grid>
      </div>
    </div>
  )
};
