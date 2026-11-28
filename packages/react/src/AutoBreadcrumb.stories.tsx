import type { Meta, StoryObj } from '@storybook/react-vite';
import { AutoBreadcrumb } from './AutoBreadcrumb';

const meta = {
  title: 'Navigation/AutoBreadcrumb',
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Builds the breadcrumb trail from a pathname; explicit routes supply labels and hrefs, unknown segments become readable labels.'
      }
    }
  }
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const routes = [
  { path: '/docs', label: 'Documentation' },
  { path: '/docs/components', label: 'Components' },
  { path: '/docs/components/button', label: 'Button' }
];

export const Nested: Story = {
  render: () => <AutoBreadcrumb pathname="/docs/components/button" routes={routes} />
};

export const UnknownSegments: Story = {
  render: () => <AutoBreadcrumb pathname="/docs/release_notes/getting-started" routes={routes} />
};

export const Collapsed: Story = {
  render: () => (
    <AutoBreadcrumb
      pathname="/docs/components/button/examples/primary"
      routes={routes}
      maxItems={3}
    />
  )
};
