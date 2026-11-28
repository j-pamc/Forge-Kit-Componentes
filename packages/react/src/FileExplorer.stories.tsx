import type { Meta, StoryObj } from '@storybook/react-vite';
import { FileExplorer } from './FileExplorer';

const meta = {
  title: 'Components/FileExplorer',
  component: FileExplorer,
  tags: ['autodocs'],
  args: {
    label: 'Project files',
    defaultCurrentId: null,
    items: [
      { id: 'src', name: 'src', kind: 'folder', parentId: null },
      { id: 'docs', name: 'docs', kind: 'folder', parentId: null },
      { id: 'exports', name: 'exports', kind: 'folder', parentId: null },
      { id: 'empty', name: 'empty', kind: 'folder', parentId: null },
      {
        id: 'readme',
        name: 'README.md',
        kind: 'file',
        parentId: null,
        size: 1200,
        modified: '2026-11-10'
      },
      {
        id: 'package',
        name: 'package.json',
        kind: 'file',
        parentId: null,
        size: 860,
        modified: '2026-11-09'
      },
      { id: 'app', name: 'app.tsx', kind: 'file', parentId: 'src', size: 3400, modified: '2026-11-11' },
      { id: 'theme', name: 'theme.css', kind: 'file', parentId: 'src', size: 1800, modified: '2026-11-07' },
      { id: 'setup', name: 'setup.md', kind: 'file', parentId: 'docs', size: 940, modified: '2026-11-05' }
    ]
  }
} satisfies Meta<typeof FileExplorer>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Default list; use it for a project tree with names, sizes and dates. */
export const Default: Story = {
  parameters: { docs: { description: { story: 'Use the list view for a detailed file tree.' } } }
};

/** Selected file; use it when a preview panel shows one file. */
export const SelectedFile: Story = {
  args: { selected: 'readme' },
  parameters: { docs: { description: { story: 'Mark the file that the preview panel describes.' } } }
};

/** Multi-selection; use it for bulk actions such as download or delete. */
export const MultiSelect: Story = {
  args: { selected: ['readme', 'docs'] },
  parameters: { docs: { description: { story: 'Allow multiple selection when actions apply to a set.' } } }
};

/** Folder open; use a default folder when a link points inside the tree. */
export const FolderOpen: Story = {
  args: { defaultCurrentId: 'src' },
  parameters: { docs: { description: { story: 'Open a folder directly when a link targets it.' } } }
};

/** Empty folder; use it to show that navigation succeeded but nothing is inside. */
export const EmptyFolder: Story = {
  args: { defaultCurrentId: 'empty' },
  parameters: { docs: { description: { story: 'Keep the empty state visible for a new folder.' } } }
};

/** Grid view; use it when thumbnails or file cards read better than rows. */
export const GridView: Story = {
  args: { defaultView: 'grid' },
  parameters: { docs: { description: { story: 'Use the grid view for visual assets.' } } }
};

/** Sorted by size; use it to surface the largest files first. */
export const SortedBySize: Story = {
  args: { defaultSortBy: 'size', defaultSortDirection: 'desc' },
  parameters: { docs: { description: { story: 'Sort by size to find files that need cleanup.' } } }
};

/** Sorted by date; use it to find the most recent change. */
export const SortedByDate: Story = {
  args: { defaultSortBy: 'modified', defaultSortDirection: 'desc' },
  parameters: { docs: { description: { story: 'Sort by modified date to find recent work.' } } }
};

/** CRM export folder with nested reports, sizes and modified dates. */
export const Realistic: Story = {
  args: {
    label: 'Account exports',
    defaultCurrentId: 'exports',
    selected: 'pipeline',
    defaultView: 'list',
    defaultSortBy: 'name',
    defaultSortDirection: 'asc',
    items: [
      { id: 'exports', name: 'exports', kind: 'folder', parentId: null },
      { id: 'archive', name: 'archive', kind: 'folder', parentId: null },
      {
        id: 'pipeline',
        name: 'pipeline-2026-11.csv',
        kind: 'file',
        parentId: 'exports',
        size: 248000,
        modified: '2026-11-26'
      },
      {
        id: 'contacts',
        name: 'contacts-2026-11.csv',
        kind: 'file',
        parentId: 'exports',
        size: 96000,
        modified: '2026-11-25'
      },
      {
        id: 'summary',
        name: 'summary.pdf',
        kind: 'file',
        parentId: 'exports',
        size: 1480000,
        modified: '2026-11-24'
      },
      {
        id: 'old',
        name: 'pipeline-2025.csv',
        kind: 'file',
        parentId: 'archive',
        size: 132000,
        modified: '2025-12-01'
      }
    ]
  },
  parameters: { docs: { description: { story: 'Use this configuration for a CRM export browser.' } } }
};

/** Preview composition for teams that need a custom panel beside the file list. */
export const WithPreview: Story = {
  args: { selected: 'readme' },
  render: (args) => <FileExplorer {...args} renderPreview={(item) => item.name} />,
  parameters: { docs: { description: { story: 'Add a custom preview when file contents matter.' } } }
};
