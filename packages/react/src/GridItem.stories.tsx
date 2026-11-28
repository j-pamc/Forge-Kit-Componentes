import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from './Badge';
import { Grid } from './Grid';
import { GridItem } from './GridItem';
import { Text } from './Text';

const meta = {
  title: 'Layout/GridItem',
  component: GridItem,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A child of `Grid`. Its span responds to the Grid container width (30/48/64rem) through `spanSm`, `spanMd` and `spanLg`, not to the viewport.'
      }
    }
  }
} satisfies Meta<typeof GridItem>;

export default meta;
type Story = StoryObj<typeof meta>;

const boxStyle = {
  border: '1px solid var(--fkc-color-border)',
  borderRadius: 'var(--fkc-radius-md)',
  padding: '0.75rem'
};

export const Default: Story = {
  render: () => (
    <Grid gap="sm">
      <GridItem span={6}>
        <div style={boxStyle}>
          <Badge variant="neutral">span 6</Badge>
        </div>
      </GridItem>
      <GridItem span={6}>
        <div style={boxStyle}>
          <Badge variant="neutral">span 6</Badge>
        </div>
      </GridItem>
    </Grid>
  )
};

export const ResponsiveSpans: Story = {
  render: () => (
    <Grid gap="sm">
      <GridItem span={2} spanSm={3} spanMd={4} spanLg={6}>
        <div style={boxStyle}>
          <Badge variant="info">2 → 3 → 4 → 6</Badge>
        </div>
      </GridItem>
      <GridItem span={2} spanSm={3} spanMd={4} spanLg={6}>
        <div style={boxStyle}>
          <Badge variant="info">2 → 3 → 4 → 6</Badge>
        </div>
      </GridItem>
      <GridItem span={12} spanMd={4} spanLg={3}>
        <div style={boxStyle}>
          <Badge variant="info">12 → 4 → 3</Badge>
        </div>
      </GridItem>
      <GridItem span={12} spanMd={4} spanLg={3}>
        <div style={boxStyle}>
          <Badge variant="info">12 → 4 → 3</Badge>
        </div>
      </GridItem>
      <GridItem span={12} spanMd={4} spanLg={3}>
        <div style={boxStyle}>
          <Badge variant="info">12 → 4 → 3</Badge>
        </div>
      </GridItem>
      <GridItem span={12} spanMd={4} spanLg={3}>
        <div style={boxStyle}>
          <Badge variant="info">12 → 4 → 3</Badge>
        </div>
      </GridItem>
    </Grid>
  )
};

export const SemanticElement: Story = {
  render: () => (
    <Grid gap="md">
      <GridItem as="section" span={12} aria-label="Release summary" style={boxStyle}>
        <Text as="p" size="lg">
          Release summary
        </Text>
        <Text as="p" color="muted">
          A long paragraph demonstrates how content wraps inside a grid item without forcing the track to grow wider
          than its share of the twelve columns. The item itself stays a fixed span and the text flows onto as many
          lines as needed.
        </Text>
      </GridItem>
      <GridItem as="aside" span={4} aria-label="Notes" style={boxStyle}>
        <Text as="p" size="sm" color="muted">
          Rendered as an aside element.
        </Text>
      </GridItem>
      <GridItem span={8} style={boxStyle}>
        <Text as="p" size="sm" color="muted">
          Rendered as a div next to it.
        </Text>
      </GridItem>
    </Grid>
  )
};

export const MinimumSpan: Story = {
  render: () => (
    <Grid gap="sm">
      <GridItem span={0}>
        <div style={boxStyle}>
          <Badge variant="warning">span 0 clamps to 1</Badge>
        </div>
      </GridItem>
      <GridItem span={11}>
        <div style={boxStyle}>
          <Text as="p" size="sm" color="muted">
            An empty item still occupies its own column, while this neighbour fills the remaining eleven.
          </Text>
        </div>
      </GridItem>
    </Grid>
  )
};
