import type { Meta, StoryObj } from '@storybook/react-vite';
import { RichTextEditor } from './RichTextEditor';

const meta = {
  title: 'Forms/RichTextEditor',
  component: RichTextEditor,
  tags: ['autodocs'],
  args: { label: 'Notes', defaultValue:
      '<h2>Release notes</h2><p>The editor now formats <strong>rich text</strong> on its own and keeps <a href="https://forgekc.dev" target="_blank" rel="noopener noreferrer">safe links</a> intact.</p><ul><li>Built-in editing engine</li><li>Paste normalisation</li><li>Task lists with checkboxes</li></ul>' },
  render: (args) => <RichTextEditor {...args} />
} satisfies Meta<typeof RichTextEditor>;

export default meta;
type Story = StoryObj<typeof RichTextEditor>;

export const Default: Story = {};
export const WithHint: Story = { args: { hint: 'Formatting is preserved in the saved page.' } };
export const WithError: Story = { args: { error: 'Notes are required' } };
export const Disabled: Story = { args: { disabled: true } };
export const ReadOnly: Story = {
  args: { label: 'Preview', readOnly: true, defaultValue: '<p>Hello <em>world</em></p>' }
};
export const WithToolbar: Story = { args: { toolbar: 'Bold · Italic · Link' } };
export const TaskList: Story = {
  args: {
    defaultValue:
      '<ul data-task-list=""><li data-checked="true"><span data-task-checkbox="" contenteditable="false" role="checkbox" aria-checked="true"></span>&nbsp;Ship the engine</li><li data-checked="false"><span data-task-checkbox="" contenteditable="false" role="checkbox" aria-checked="false"></span>&nbsp;Write the guide</li></ul>'
  }
};
