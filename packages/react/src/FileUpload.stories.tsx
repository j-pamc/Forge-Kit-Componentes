import type { ComponentType } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { FileUpload, type FileUploadProps } from './FileUpload';

/**
 * Plain file records keep the examples printable on the docs site. An app passes real File
 * objects; the component only reads name, size, type and lastModified from them.
 */
type FileRecord = { name: string; size: number; type: string; lastModified: number };
type DocsFileUpload = ComponentType<
  Omit<FileUploadProps, 'value' | 'defaultValue'> & {
    value?: FileRecord[];
    defaultValue?: FileRecord[];
  }
>;

const meta = {
  title: 'Components/FileUpload',
  component: FileUpload as unknown as DocsFileUpload,
  tags: ['autodocs'],
  args: { label: 'Attachments' }
} satisfies Meta<DocsFileUpload>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A single file picker with a drop zone. */
export const Default: Story = {};

/** Files already attached to the record. */
export const WithValue: Story = {
  args: {
    defaultValue: [
      { name: 'requirements.pdf', size: 245760, type: 'application/pdf', lastModified: 1763000000000 }
    ]
  }
};

/** Several files listed together, each removable on its own. */
export const Multiple: Story = {
  args: {
    multiple: true,
    defaultValue: [
      { name: 'requirements.pdf', size: 245760, type: 'application/pdf', lastModified: 1763000000000 },
      { name: 'flow.png', size: 1048576, type: 'image/png', lastModified: 1763000001000 }
    ]
  }
};

/** Upload disabled while the record is locked. */
export const Disabled: Story = { args: { disabled: true } };

/** A missing attachment with a message under the drop zone. */
export const Invalid: Story = { args: { error: 'Choose at least one file' } };

/** At least one file is needed before the form can be submitted. */
export const Required: Story = { args: { required: true } };

/** Dense forms with little vertical room. */
export const Small: Story = { args: { size: 'sm' } };

/** The default drop zone size. */
export const Medium: Story = { args: { size: 'md' } };

/** A large target for touch and drag-and-drop. */
export const Large: Story = { args: { size: 'lg' } };

/** Restricting the picker to a known set of formats. */
export const AcceptedTypes: Story = { args: { accept: 'image/*,.pdf' } };

/** Rejecting files above a size limit. */
export const SizeLimit: Story = { args: { maxSize: 5242880 } };

/** A project attachment list with a type and size limit, a file cap and upload progress. */
export const Realistic: Story = {
  args: {
    label: 'Project documents',
    accept: '.pdf,.png,.jpg',
    maxSize: 5242880,
    multiple: true,
    maxFiles: 3,
    hint: 'PDF or images up to 5 MB, at most 3 files.',
    required: true,
    size: 'md',
    defaultValue: [
      { name: 'brief.pdf', size: 245760, type: 'application/pdf', lastModified: 1763000000000 },
      { name: 'mockup.png', size: 1048576, type: 'image/png', lastModified: 1763000001000 }
    ],
    progress: { 'brief.pdf': 100, 'mockup.png': 60 }
  }
};
