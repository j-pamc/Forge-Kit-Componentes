import type { Meta, StoryObj } from '@storybook/react-vite';
import { ScrollArea } from './ScrollArea';

const meta = {
  title: 'Components/ScrollArea',
  component: ScrollArea,
  tags: ['autodocs'],
  args: { children: 'ScrollArea content', maxHeight: '10rem' }
} satisfies Meta<typeof ScrollArea>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Scrolls vertically inside a fixed block size. */
export const Vertical: Story = {};

/** Scrolls horizontally inside a fixed inline size. */
export const Horizontal: Story = {
  args: { orientation: 'horizontal', children: 'A long line of content that scrolls sideways.' }
};

/** Both axes can scroll. */
export const Both: Story = {
  args: { orientation: 'both', children: 'Content that can scroll in both directions.' }
};

/** Gradient indicators mark the edges that still have content. */
export const WithShadows: Story = {
  args: { shadows: true, children: 'Scroll inside to reveal the edge indicators.' }
};

/** Edge indicators on the horizontal axis. */
export const HorizontalWithShadows: Story = {
  args: {
    orientation: 'horizontal',
    shadows: true,
    children: 'A long line of content with edge indicators.'
  }
};

/** A narrow container with its own scrolling. */
export const ConstrainedWidth: Story = {
  args: { maxWidth: '20rem', children: 'Narrow container with its own scrolling.' }
};

/** A named region is announced by assistive technology. */
export const Labeled: Story = {
  args: { label: 'Activity log', children: 'Scrolled activity for this account.' }
};

/** No content yet. */
export const Empty: Story = { args: { children: '' } };

/** A CRM activity list with a named, shadowed scroll region. */
export const Realistic: Story = {
  args: {
    label: 'Recent account activity',
    maxHeight: '12rem',
    orientation: 'vertical',
    shadows: true,
    children:
      '09:20 Contract signed for Acme Corporation. 10:05 Ada added a note to the Q4 renewal. 11:30 Grace changed the stage to Qualified. 14:15 Renewal reminder scheduled for Globex. 16:40 Sam uploaded the revised proposal. 17:05 Deal moved to Negotiation.'
  }
};
