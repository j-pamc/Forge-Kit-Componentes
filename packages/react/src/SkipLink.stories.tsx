import type { Meta, StoryObj } from '@storybook/react-vite';
import { SkipLink } from './SkipLink';

const meta = {
  title: 'Utilities/SkipLink',
  component: SkipLink,
  tags: ['autodocs']
} satisfies Meta<typeof SkipLink>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <>
      <SkipLink href="#main-target" />
      <main id="main-target" tabIndex={-1}>
        Press Tab to reveal the skip link, then Enter to focus this main.
      </main>
    </>
  )
};

export const CustomLabel: Story = {
  render: () => (
    <>
      <SkipLink href="#content" label="Skip to the content" />
      <main id="content" tabIndex={-1}>
        Custom label example.
      </main>
    </>
  )
};
