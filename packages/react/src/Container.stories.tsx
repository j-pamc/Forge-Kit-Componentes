import type { Meta, StoryObj } from '@storybook/react-vite';
import { Container } from './Container';
import { Text } from './Text';

const meta = {
  title: 'Layout/Container',
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A centred readable width. `size` picks 40/48/64/80rem or full; `padding` uses the space tokens.'
      }
    }
  }
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Sizes: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      {(['sm', 'md', 'lg', 'xl'] as const).map((size) => (
        <Container key={size} size={size} padding="sm">
          <div style={{ background: 'var(--fkc-color-surface-sunken)', padding: '0.5rem' }}>
            <Text as="span">{size}</Text>
          </div>
        </Container>
      ))}
    </div>
  )
};

export const FullWidth: Story = {
  render: () => (
    <Container size="full" padding="md">
      <div style={{ background: 'var(--fkc-color-surface-sunken)', padding: '0.5rem' }}>
        <Text as="span">full</Text>
      </div>
    </Container>
  )
};
