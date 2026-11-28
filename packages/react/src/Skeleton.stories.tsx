import type { Meta, StoryObj } from '@storybook/react-vite';
import { Skeleton } from './Skeleton';

const meta = {
  title: 'Feedback/Skeleton',
  component: Skeleton,
  tags: ['autodocs']
} satisfies Meta<typeof Skeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Three shimmering text lines: the default loading state. */
export const Default: Story = { args: { preset: 'text', lines: 3 } };

/** A short paragraph placeholder. */
export const Text: Story = { args: { preset: 'text', lines: 3 } };

/** A wide rectangular placeholder for media. */
export const Rect: Story = { args: { preset: 'rect', width: '12rem', height: '4rem' } };

/** A circular avatar placeholder. */
export const Circle: Story = { args: { preset: 'circle', width: '3rem' } };

/** A card with media, a title and two lines. */
export const Card: Story = { args: { preset: 'card', lines: 2 } };

/** A card with an avatar, useful for people and accounts. */
export const CardWithAvatar: Story = { args: { preset: 'card', lines: 3, avatar: true } };

/** Four list rows with two lines each. */
export const List: Story = { args: { preset: 'list', rows: 4, lines: 2 } };

/** The table-row preset: two rows of three cells. */
export const TableRowPreset: Story = { args: { preset: 'table-row', rows: 2, columns: 3 } };

/** No shimmer, for reduced-motion contexts. */
export const Static: Story = { args: { preset: 'text', lines: 3, animated: false } };

/** Zero lines paint no placeholders. */
export const Empty: Story = { args: { preset: 'text', lines: 0 } };

/** A project card loading with an avatar, media and three text lines. */
export const Realistic: Story = {
  args: { preset: 'card', avatar: true, lines: 3, animated: true }
};

/** A data table loading five rows of six columns. */
export const RealisticTable: Story = {
  args: { preset: 'table-row', rows: 5, columns: 6, animated: true }
};

/** Storybook-only demo inside a real table body. */
export const TableRow: Story = {
  args: { preset: 'table-row', rows: 3, columns: 4 },
  render: (args) => (
    <table>
      <tbody>
        <Skeleton {...args} />
      </tbody>
    </table>
  )
};
