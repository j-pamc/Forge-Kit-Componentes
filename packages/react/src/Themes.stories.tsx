import type { Meta, StoryObj } from '@storybook/react-vite';
import { Alert } from './Alert';
import { Badge } from './Badge';
import { Button } from './Button';
import { Heading } from './Heading';
import { Text } from './Text';

/**
 * T2.6 — the experimental theme axis. glass and neu are
 * demos only; high contrast is the stable 7:1 mode. Each sample applies the
 * attribute to a wrapper so the token overrides cascade inside it.
 */
const meta = {
  title: 'Foundations/Themes',
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Theme axis: glass (blur with opaque fallbacks), neu (soft shadows, experimental) and high contrast (7:1). Combine with data-mode="dark".'
      }
    }
  }
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function ThemeSample({ theme, mode }: { theme: string; mode?: 'light' | 'dark' }) {
  return (
    <div
      data-theme={theme}
      data-mode={mode}
      style={{
        padding: '1.5rem',
        background: 'var(--fkc-color-bg)',
        color: 'var(--fkc-color-text)',
        borderRadius: 'var(--fkc-radius-lg)',
        border: '1px solid var(--fkc-color-border)'
      }}
    >
      <Heading level={2}>{theme} theme</Heading>
      <Text color="muted">Surface, raised surface, borders and focus follow the theme axis.</Text>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBlock: '1rem' }}>
        <Button>Primary action</Button>
        <Button variant="secondary">Secondary</Button>
        <Badge variant="success">Stable</Badge>
        <Badge variant="warning">Experimental</Badge>
      </div>
      <Alert variant="info" title="Theme sample" description="Content stays readable; the surface treatment changes." />
    </div>
  );
}

export const Glass: Story = { render: () => <ThemeSample theme="glass" /> };
export const GlassDark: Story = { render: () => <ThemeSample theme="glass" mode="dark" /> };
export const Neu: Story = { render: () => <ThemeSample theme="neu" /> };
export const NeuDark: Story = { render: () => <ThemeSample theme="neu" mode="dark" /> };
export const HighContrast: Story = { render: () => <ThemeSample theme="high-contrast" /> };
export const HighContrastDark: Story = { render: () => <ThemeSample theme="high-contrast" mode="dark" /> };
