import type { Meta, StoryObj } from '@storybook/react-vite';
import { Pipeline } from './Pipeline';

const meta = {
  title: 'Components/Pipeline',
  component: Pipeline,
  tags: ['autodocs'],
  args: {
    label: 'Continuous integration',
    stages: [
      {
        id: 'build',
        label: 'Build',
        status: 'success',
        description: 'Bundle and typecheck',
        startedAt: '2026-11-27T09:00:00Z',
        endedAt: '2026-11-27T09:01:12Z',
        duration: '1m 12s',
        group: 'ci'
      },
      {
        id: 'unit',
        label: 'Unit tests',
        status: 'success',
        dependsOn: ['build'],
        description: 'Vitest suites',
        startedAt: '2026-11-27T09:01:12Z',
        endedAt: '2026-11-27T09:02:00Z',
        group: 'test'
      },
      {
        id: 'e2e',
        label: 'E2E tests',
        status: 'running',
        dependsOn: ['build'],
        description: 'Playwright on Chromium',
        elapsed: 48000,
        progress: 0.4,
        group: 'test'
      },
      {
        id: 'deploy',
        label: 'Deploy',
        status: 'pending',
        dependsOn: ['unit', 'e2e'],
        description: 'Waiting for tests',
        group: 'release'
      }
    ]
  }
} satisfies Meta<typeof Pipeline>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Detailed stages; use it when timings and dependencies matter. */
export const Default: Story = {
  parameters: { docs: { description: { story: 'Use detailed density when the reader needs timings.' } } }
};

/** Compact density; use it for a status-only summary. */
export const Compact: Story = {
  args: { density: 'compact' },
  parameters: { docs: { description: { story: 'Use compact density for a narrow status strip.' } } }
};

/** Explicit detailed density; use it to override an inherited compact default. */
export const Detailed: Story = {
  args: { density: 'detailed' },
  parameters: { docs: { description: { story: 'Force detailed density when a shared default is compact.' } } }
};

/** Failed stage; use a failure status when a step must be retried. */
export const Failed: Story = {
  args: {
    stages: [
      { id: 'build', label: 'Build', status: 'success' },
      { id: 'unit', label: 'Unit tests', status: 'failed', dependsOn: ['build'], description: '2 tests failed' },
      { id: 'deploy', label: 'Deploy', status: 'pending', dependsOn: ['unit'] }
    ]
  },
  parameters: { docs: { description: { story: 'Show a failed stage with the reason and a retry action nearby.' } } }
};

/** Skipped stage; use it when a step is intentionally not run. */
export const WithSkipped: Story = {
  args: {
    stages: [
      { id: 'build', label: 'Build', status: 'success' },
      { id: 'e2e', label: 'End to end', status: 'skipped', dependsOn: ['build'] },
      { id: 'ship', label: 'Ship', status: 'running', dependsOn: ['e2e'] }
    ]
  },
  parameters: { docs: { description: { story: 'Mark intentionally skipped stages instead of hiding them.' } } }
};

/** Collapsed group; use it to hide a lane that is not the focus. */
export const CollapsedTests: Story = {
  args: { defaultCollapsed: ['test'] },
  parameters: { docs: { description: { story: 'Collapse a stage group to keep the overview readable.' } } }
};

/** Export and minimap; use them for a large diagram that users may save. */
export const WithExport: Story = {
  args: { export: true, minimap: true },
  parameters: { docs: { description: { story: 'Offer export and a minimap for long pipelines.' } } }
};

/** CRM data sync with all five stage statuses, progress and a collapsed group. */
export const Realistic: Story = {
  args: {
    label: 'Customer data sync',
    density: 'detailed',
    defaultCollapsed: ['cleanup'],
    stages: [
      {
        id: 'extract',
        label: 'Extract contacts',
        status: 'success',
        description: '12,400 records',
        duration: '38s',
        group: 'ingest'
      },
      {
        id: 'validate',
        label: 'Validate emails',
        status: 'running',
        dependsOn: ['extract'],
        description: 'Deduplication in progress',
        progress: 0.65,
        group: 'ingest'
      },
      {
        id: 'enrich',
        label: 'Enrich accounts',
        status: 'pending',
        dependsOn: ['validate'],
        description: 'Waiting on validation',
        group: 'enrich'
      },
      {
        id: 'legacy',
        label: 'Legacy import',
        status: 'skipped',
        dependsOn: ['extract'],
        description: 'No legacy source configured',
        group: 'cleanup'
      },
      {
        id: 'publish',
        label: 'Publish to CRM',
        status: 'failed',
        dependsOn: ['enrich'],
        description: 'Rate limit reached',
        group: 'release'
      }
    ]
  },
  parameters: { docs: { description: { story: 'Use this configuration for a data-sync pipeline dashboard.' } } }
};
