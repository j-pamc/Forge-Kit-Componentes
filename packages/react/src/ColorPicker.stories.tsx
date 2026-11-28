import type { Meta, StoryObj } from '@storybook/react-vite';
import { ColorPicker } from './ColorPicker';

const meta = {
  title: 'Components/ColorPicker',
  component: ColorPicker,
  tags: ['autodocs'],
  args: { label: 'Brand color', defaultValue: '#4f46e5' }
} satisfies Meta<typeof ColorPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A color field that opens a panel when clicked. */
export const Default: Story = {};

/** An always-visible panel for settings pages with room to spare. */
export const Inline: Story = { args: { variant: 'inline' } };

/** A color chosen by the user, shown in the field and the panel. */
export const WithValue: Story = { args: { variant: 'inline', value: '#0ea5e9' } };

/** A color that is locked by a theme or a saved design. */
export const Disabled: Story = { args: { variant: 'inline', disabled: true } };

/** A color that can be read and copied but not changed. */
export const ReadOnly: Story = { args: { variant: 'inline', readOnly: true } };

/** An invalid hex string; the message explains the expected format. */
export const Invalid: Story = {
  args: { variant: 'inline', error: 'Enter a valid hex color', errorMessage: 'Use #rrggbb, for example #4f46e5.' }
};

/** A required accent color before a project can be saved. */
export const Required: Story = { args: { variant: 'inline', required: true } };

/** Dense theme settings. */
export const Small: Story = { args: { variant: 'inline', size: 'sm' } };

/** The default size for a single color field. */
export const Medium: Story = { args: { variant: 'inline', size: 'md' } };

/** Touch-friendly color editing on mobile. */
export const Large: Story = { args: { variant: 'inline', size: 'lg' } };

/** A project accent color with an approved palette and a contrast check. */
export const Realistic: Story = {
  args: {
    label: 'Project accent color',
    variant: 'inline',
    format: 'hex',
    size: 'md',
    required: true,
    hint: 'Used on cards, task badges and links.',
    swatches: ['#4f46e5', '#0ea5e9', '#16a34a', '#dc2626'],
    contrastWith: '#ffffff'
  }
};

/** A restricted palette, such as the project's approved colors. */
export const Swatches: Story = {
  args: { variant: 'inline', swatches: ['#4f46e5', '#0ea5e9', '#16a34a', '#dc2626'] }
};

/** The HEX field: one input with a fixed # prefix, 3, 6 or 8 digits. */
export const HexFormat: Story = { args: { variant: 'inline', format: 'hex' } };

/** The RGB fields: red, green and blue from 0 to 255, alpha from 0 to 100 %. */
export const RgbFormat: Story = { args: { variant: 'inline', format: 'rgb' } };

/** The HSL fields: hue from 0 to 360 degrees, saturation, lightness and alpha in percent. */
export const HslFormat: Story = { args: { variant: 'inline', format: 'hsl' } };

/** Passes the active format string to onChange instead of the hex value. */
export const ActiveValueFormat: Story = {
  args: { variant: 'inline', format: 'rgb', valueFormat: 'active' }
};

/** A translucent fill, such as a badge background. */
export const Alpha: Story = { args: { variant: 'inline', defaultValue: '#0b5fff80' } };

/** A color checked against a known background for contrast. */
export const Contrast: Story = {
  args: { variant: 'inline', defaultValue: '#111827', contrastWith: '#ffffff' }
};
