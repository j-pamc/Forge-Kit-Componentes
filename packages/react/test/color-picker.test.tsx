/**
 * Spec tests — ColorPicker (spec/components/ColorPicker.md; contract: src/ColorPicker/component.json)
 */
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
import type { ReactElement } from 'react';
import { ForgeKCProvider, ColorPicker } from '../src';
import { colorToHex, formatColor, parseColorInput } from '../src/ColorPicker/color';

const css = readFileSync(
  path.join(__dirname, '..', '..', 'styles', 'src', 'components', 'color-picker.css'),
  'utf8'
);

const RECENT_KEY = 'fkc-color-picker-recent';

beforeEach(() => {
  window.sessionStorage.clear();
  delete (window as unknown as { EyeDropper?: unknown }).EyeDropper;
});

afterEach(cleanup);

/** Inline mode keeps the panel in the document, which makes the behaviour easy to query. */
const inline = (props: Record<string, unknown> = {}): ReactElement => (
  <ColorPicker variant="inline" {...props} />
);

const valueField = () => screen.getByRole('textbox', { name: 'Hex' }) as HTMLInputElement;
const field = (name: string) => screen.getByRole('spinbutton', { name }) as HTMLInputElement;

const rect = (element: HTMLElement, width: number, height: number) => {
  vi.spyOn(element, 'getBoundingClientRect').mockReturnValue({
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    right: width,
    bottom: height,
    width,
    height,
    toJSON: () => ({})
  } as DOMRect);
};

describe('ColorPicker — trigger and variants', () => {
  it('uses a field-like trigger by default and opens the panel in a popover', () => {
    render(<ColorPicker label="Brand color" defaultValue="#0b5fff" />);

    const trigger = screen.getByRole('button', { name: /Brand color/ }) as HTMLButtonElement;
    expect(trigger.className).toContain('fkc-color-picker__trigger');
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.querySelector('.fkc-color-picker__swatch')).toBeTruthy();
    expect(trigger.textContent).toContain('#0B5FFF');
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(trigger);

    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('slider', { name: 'Hue' })).toBeTruthy();
    expect(dialog.querySelector('.fkc-color-picker__panel')).toBeTruthy();
  });

  it('shows the panel directly in inline mode', () => {
    render(inline({ label: 'Brand color', defaultValue: '#0b5fff' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.querySelector('.fkc-color-picker__panel')).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Brand color' })).toBeTruthy();
  });

  it('exposes the shared field attributes on the group and the trigger', () => {
    render(
      <ColorPicker label="Brand color" hint="Help text" required size="lg" defaultValue="#0b5fff" />
    );
    const group = screen.getByRole('group', { name: /Brand color/ });
    expect(group.getAttribute('data-fkc-size')).toBe('lg');
    expect(group.className).toContain('fkc-color-picker');
    const hint = screen.getByText('Help text');
    expect(
      screen.getByRole('button', { name: /Brand color/ }).getAttribute('aria-describedby')
    ).toContain(hint.id);
  });
});

describe('ColorPicker — saturation and brightness area', () => {
  it('dragging the area updates saturation and brightness', () => {
    const onChange = vi.fn();
    const { container } = render(inline({ defaultValue: '#ff0000', onChange }));
    const area = container.querySelector('.fkc-color-picker__area') as HTMLElement;
    expect(area).toBeTruthy();
    rect(area, 200, 160);

    fireEvent.pointerDown(area, { pointerId: 1, clientX: 50, clientY: 40, buttons: 1 });
    fireEvent.pointerMove(area, { pointerId: 1, clientX: 50, clientY: 40, buttons: 1 });
    fireEvent.pointerUp(area, { pointerId: 1, clientX: 50, clientY: 40 });

    const next = onChange.mock.calls.at(-1)?.[0] as string;
    expect(next).toMatch(/^#[0-9a-f]{6}$/);
    expect(next).not.toBe('#ff0000');
    expect(screen.getByRole('slider', { name: 'Saturation' }).getAttribute('aria-valuetext')).toBe(
      'Saturation 25%, brightness 75%'
    );
    expect(
      (screen.getByRole('slider', { name: 'Brightness' }) as HTMLElement).getAttribute(
        'aria-valuenow'
      )
    ).toBe('75');
  });

  it('arrow keys move the area thumb by 1% and Shift by 10%', () => {
    render(inline({ defaultValue: '#ff0000' }));
    const saturation = screen.getByRole('slider', { name: 'Saturation' });
    expect(saturation.getAttribute('aria-valuetext')).toBe('Saturation 100%, brightness 100%');

    fireEvent.keyDown(saturation, { key: 'ArrowLeft' });
    expect(saturation.getAttribute('aria-valuetext')).toBe('Saturation 99%, brightness 100%');

    fireEvent.keyDown(saturation, { key: 'ArrowLeft', shiftKey: true });
    expect(saturation.getAttribute('aria-valuetext')).toBe('Saturation 89%, brightness 100%');

    const brightness = screen.getByRole('slider', { name: 'Brightness' });
    fireEvent.keyDown(brightness, { key: 'ArrowDown' });
    expect(brightness.getAttribute('aria-valuetext')).toBe('Saturation 89%, brightness 99%');
  });
});

describe('ColorPicker — hue and alpha strips', () => {
  it('a keyboard arrow on the hue slider changes the colour', () => {
    const onChange = vi.fn();
    render(inline({ defaultValue: '#ff0000', onChange }));
    const hue = screen.getByRole('slider', { name: 'Hue' });

    fireEvent.keyDown(hue, { key: 'ArrowRight' });

    expect(hue.getAttribute('aria-valuenow')).toBe('1');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0]![0]).toMatch(/^#[0-9a-f]{6}$/);
    expect(onChange.mock.calls[0]![0]).not.toBe('#ff0000');
  });

  it('Shift with an arrow moves the hue by ten degrees', () => {
    render(inline({ defaultValue: '#ff0000' }));
    const hue = screen.getByRole('slider', { name: 'Hue' });
    fireEvent.keyDown(hue, { key: 'ArrowRight', shiftKey: true });
    expect(hue.getAttribute('aria-valuenow')).toBe('10');
  });

  it('the alpha slider exposes an 8-digit hex value when the colour is translucent', () => {
    const onChange = vi.fn();
    render(inline({ defaultValue: '#ff0000', onChange }));
    const alpha = screen.getByRole('slider', { name: 'Alpha' });
    fireEvent.keyDown(alpha, { key: 'ArrowLeft' });
    expect(alpha.getAttribute('aria-valuenow')).toBe('99');
    expect(onChange.mock.calls.at(-1)?.[0]).toMatch(/^#[0-9a-f]{8}$/);
  });
});

describe('ColorPicker — value fields and formats', () => {
  it('shows the hex field with uppercase digits', () => {
    render(inline({ defaultValue: '#ff0000' }));
    expect(valueField().value).toBe('FF0000');
    expect(document.querySelector('.fkc-color-picker__fields')?.getAttribute('data-fkc-format')).toBe('hex');
  });

  it('cycles HEX → RGB → HSL → HEX and shows the fields of each format', () => {
    render(inline({ defaultValue: '#ff0000' }));
    const toggle = screen.getByRole('button', { name: /Format/i });
    fireEvent.click(toggle);
    expect(field('R').value).toBe('255');
    expect(field('G').value).toBe('0');
    expect(field('B').value).toBe('0');
    expect(field('A%').value).toBe('100');

    fireEvent.click(toggle);
    expect(field('H°').value).toBe('0');
    expect(field('S%').value).toBe('100');
    expect(field('L%').value).toBe('50');
    expect(field('A%').value).toBe('100');

    fireEvent.click(toggle);
    expect(valueField().value).toBe('FF0000');
  });

  it('typing in the RGB fields updates the colour', () => {
    const onChange = vi.fn();
    render(inline({ defaultValue: '#ff0000', format: 'rgb', onChange }));
    fireEvent.change(field('G'), { target: { value: '255' } });
    fireEvent.blur(field('G'));
    expect(onChange).toHaveBeenLastCalledWith('#ffff00', expect.anything());
  });

  it('typing in the HSL fields updates the colour', () => {
    const onChange = vi.fn();
    render(inline({ defaultValue: '#ff0000', format: 'hsl', onChange }));
    fireEvent.change(field('H°'), { target: { value: '120' } });
    fireEvent.blur(field('H°'));
    expect(onChange).toHaveBeenLastCalledWith('#00ff00', expect.anything());
  });

  it('typing in the alpha field writes an 8-digit hex', () => {
    const onChange = vi.fn();
    render(inline({ defaultValue: '#ff0000', format: 'rgb', onChange }));
    fireEvent.change(field('A%'), { target: { value: '50' } });
    fireEvent.blur(field('A%'));
    expect(onChange).toHaveBeenLastCalledWith('#ff000080', expect.anything());
  });

  it('clamps out-of-range numbers on blur', () => {
    render(inline({ defaultValue: '#ff0000', format: 'rgb' }));
    fireEvent.change(field('R'), { target: { value: '300' } });
    fireEvent.blur(field('R'));
    expect(field('R').value).toBe('255');

    fireEvent.change(field('B'), { target: { value: '-20' } });
    fireEvent.blur(field('B'));
    expect(field('B').value).toBe('0');
  });

  it('arrow keys step by one and Shift by ten, clamped to the range', () => {
    render(inline({ defaultValue: '#ff0000', format: 'rgb' }));
    fireEvent.keyDown(field('A%'), { key: 'ArrowDown' });
    expect(field('A%').value).toBe('99');
    fireEvent.keyDown(field('A%'), { key: 'ArrowDown', shiftKey: true });
    expect(field('A%').value).toBe('89');
    fireEvent.keyDown(field('A%'), { key: 'ArrowUp', shiftKey: true });
    expect(field('A%').value).toBe('99');
    fireEvent.keyDown(field('R'), { key: 'ArrowUp', shiftKey: true });
    expect(field('R').value).toBe('255');
  });

  it('invalid numeric text keeps the previous value and marks the field invalid', () => {
    const onChange = vi.fn();
    render(inline({ defaultValue: '#ff0000', format: 'rgb', onChange }));
    fireEvent.change(field('G'), { target: { value: 'abc' } });
    fireEvent.blur(field('G'));
    expect(onChange).not.toHaveBeenCalled();
    expect(field('G').getAttribute('aria-invalid')).toBe('true');
  });

  it('the hex field accepts 3, 6 or 8 digits and marks anything else invalid', () => {
    const onChange = vi.fn();
    render(inline({ defaultValue: '#000000', onChange }));
    fireEvent.change(valueField(), { target: { value: '#abc' } });
    fireEvent.blur(valueField());
    expect(onChange).toHaveBeenLastCalledWith('#aabbcc', expect.anything());

    fireEvent.change(valueField(), { target: { value: '12' } });
    fireEvent.blur(valueField());
    expect(valueField().getAttribute('aria-invalid')).toBe('true');
  });

  it('a pasted formula is spread into the fields', () => {
    const onChange = vi.fn();
    render(inline({ defaultValue: '#000000', onChange }));
    fireEvent.paste(valueField(), { clipboardData: { getData: () => 'rgb(0, 128, 255)' } });
    expect(onChange).toHaveBeenLastCalledWith('#0080ff', expect.anything());
  });

  it('a typed invalid value keeps the committed colour and explains the error', () => {
    const onChange = vi.fn();
    render(inline({ defaultValue: '#0b5fff', name: 'brand', onChange }));
    const hexField = valueField();
    fireEvent.change(hexField, { target: { value: 'not-a-color' } });
    fireEvent.blur(hexField);

    expect(onChange).not.toHaveBeenCalled();
    expect(hexField.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByText(/Enter a hex color/)).toBeTruthy();
    expect((document.querySelector('input[type="hidden"]') as HTMLInputElement).value).toBe(
      '#0b5fff'
    );
  });

  it('accepts rgb and hsl strings as the public value', () => {
    render(inline({ value: 'rgb(0, 0, 255)', format: 'rgb' }));
    expect(field('B').value).toBe('255');
  });

  it('the hidden input always carries the hex value, whatever the format', () => {
    render(inline({ defaultValue: '#4f46e5', format: 'hsl', name: 'brand' }));
    expect((document.querySelector('input[type="hidden"]') as HTMLInputElement).value).toBe(
      '#4f46e5'
    );
  });

  it('shows the active format on the trigger', () => {
    const { unmount } = render(
      <ColorPicker label="Brand color" defaultValue="#4f46e5" format="rgb" />
    );
    expect(screen.getByRole('button', { name: /Brand color/ }).textContent).toContain(
      'rgb(79, 70, 229)'
    );
    unmount();

    render(<ColorPicker label="Brand color" defaultValue="#4f46e5" format="hsl" />);
    expect(screen.getByRole('button', { name: /Brand color/ }).textContent).toContain(
      'hsl(243.4, 75.4%, 58.6%)'
    );
  });

  it('valueFormat active passes the active format string and the details to onChange', () => {
    const onChange = vi.fn();
    render(inline({ defaultValue: '#4f46e5', format: 'rgb', valueFormat: 'active', onChange }));
    fireEvent.change(field('R'), { target: { value: '0' } });
    fireEvent.blur(field('R'));
    const [value, details] = onChange.mock.calls.at(-1)!;
    expect(value).toBe('rgb(0, 70, 229)');
    expect(details).toEqual({
      hex: '#0046e5',
      rgb: { r: 0, g: 70, b: 229, a: 1 },
      hsl: { h: expect.any(Number), s: expect.any(Number), l: expect.any(Number), a: 1 }
    });
  });

  it('the default valueFormat passes hex to onChange', () => {
    const onChange = vi.fn();
    render(inline({ defaultValue: '#4f46e5', format: 'rgb', onChange }));
    fireEvent.change(field('R'), { target: { value: '0' } });
    fireEvent.blur(field('R'));
    expect(onChange.mock.calls.at(-1)![0]).toBe('#0046e5');
  });
});

describe('ColorPicker — format conversions', () => {
  const hexes = [
    '#ff0000',
    '#00ff00',
    '#0000ff',
    '#0b5fff',
    '#4f46e5',
    '#123456',
    '#abcdef',
    '#808080',
    '#000000',
    '#ffffff'
  ];

  it('displays the documented HEX, RGB and HSL values', () => {
    expect(formatColor(parseColorInput('#ff0000')!, 'hex')).toBe('#ff0000');
    expect(formatColor(parseColorInput('#ff0000')!, 'rgb')).toBe('rgb(255, 0, 0)');
    expect(formatColor(parseColorInput('#ff0000')!, 'hsl')).toBe('hsl(0, 100%, 50%)');

    expect(formatColor(parseColorInput('#0b5fff')!, 'rgb')).toBe('rgb(11, 95, 255)');
    expect(formatColor(parseColorInput('#0b5fff')!, 'hsl')).toBe(
      'hsl(219.3, 100%, 52.2%)'
    );
    expect(formatColor(parseColorInput('#4f46e5')!, 'hsl')).toBe(
      'hsl(243.4, 75.4%, 58.6%)'
    );
  });

  it('round-trips hex → rgb → hsl → hex without drifting', () => {
    for (const hex of hexes) {
      const color = parseColorInput(hex)!;
      const fromRgb = parseColorInput(formatColor(color, 'rgb'));
      expect(fromRgb).not.toBeNull();
      const fromHsl = parseColorInput(formatColor(fromRgb!, 'hsl'));
      expect(fromHsl).not.toBeNull();
      expect(colorToHex(fromHsl!)).toBe(hex);
    }
  });

  it('round-trips translucent colours and shows alpha as 0–1 in RGB and HSL', () => {
    const color = parseColorInput('#0b5fff80')!;
    expect(formatColor(color, 'rgb')).toBe('rgba(11, 95, 255, 0.502)');
    expect(formatColor(color, 'hsl')).toBe('hsla(219.3, 100%, 52.2%, 0.502)');

    const fromRgb = parseColorInput(formatColor(color, 'rgb'))!;
    const fromHsl = parseColorInput(formatColor(fromRgb, 'hsl'))!;
    expect(colorToHex(fromRgb)).toBe('#0b5fff80');
    expect(colorToHex(fromHsl)).toBe('#0b5fff80');
  });

  it('treats a fully opaque 8-digit hex as the 6-digit colour in every format', () => {
    const color = parseColorInput('#4f46e5ff')!;
    expect(colorToHex(color)).toBe('#4f46e5');
    expect(formatColor(color, 'rgb')).toBe('rgb(79, 70, 229)');
    expect(formatColor(color, 'hsl')).toBe('hsl(243.4, 75.4%, 58.6%)');
  });

  it('opens an uncontrolled picker in the requested format', () => {
    const { unmount } = render(inline({ defaultValue: '#4f46e5', format: 'rgb' }));
    expect(field('R').value).toBe('79');
    unmount();

    render(inline({ defaultValue: '#4f46e5', format: 'hsl' }));
    expect(field('H°').value).toBe('243.4');
    expect(field('S%').value).toBe('75.4');
    expect(field('L%').value).toBe('58.6');
  });

  it('switching format keeps the colour without emitting a change', () => {
    const onChange = vi.fn();
    render(inline({ defaultValue: '#0b5fff', onChange }));
    const toggle = screen.getByRole('button', { name: /Format/i });
    fireEvent.click(toggle);
    fireEvent.click(toggle);
    fireEvent.click(toggle);
    expect(valueField().value).toBe('0B5FFF');
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('ColorPicker — swatches and recent colours', () => {
  it('a swatch click sets the value and marks the swatch as selected', () => {
    const onChange = vi.fn();
    render(
      inline({
        defaultValue: '#0ea5e9',
        swatches: ['#4f46e5', '#0ea5e9', '#16a34a'],
        onChange
      })
    );

    const current = screen.getByRole('button', { name: '#0ea5e9' });
    const other = screen.getByRole('button', { name: '#4f46e5' });
    expect(current.getAttribute('aria-pressed')).toBe('true');
    expect(other.getAttribute('aria-pressed')).toBe('false');

    fireEvent.click(other);
    expect(onChange).toHaveBeenCalledWith('#4f46e5', expect.anything());
    expect(other.getAttribute('aria-pressed')).toBe('true');
    expect((document.querySelector('.fkc-color-picker__swatch[aria-pressed="true"]') as HTMLElement).style.backgroundColor).toBeTruthy();
  });

  it('defaults to the eight chart tokens plus black and white', () => {
    render(inline());
    const buttons = screen.getAllByRole('button').filter((button) =>
      /^#[0-9a-f]{6}$/.test(button.getAttribute('aria-label') ?? '')
    );
    expect(buttons).toHaveLength(10);
    expect(screen.getByRole('button', { name: '#000000' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '#ffffff' })).toBeTruthy();
  });

  it('remembers the last six committed colours in sessionStorage', () => {
    render(inline({ defaultValue: '#000000', swatches: [] }));
    for (const hex of ['#111111', '#222222', '#333333', '#444444', '#555555', '#666666', '#777777']) {
      fireEvent.change(valueField(), { target: { value: hex } });
    }
    const stored = JSON.parse(window.sessionStorage.getItem(RECENT_KEY) ?? '[]') as string[];
    expect(stored).toEqual(['#777777', '#666666', '#555555', '#444444', '#333333', '#222222']);
    expect(screen.getByText('Recent colours')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Recent colour #777777' })).toBeTruthy();
  });

  it('renders duplicate swatches without a duplicate key warning', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(inline({ defaultValue: '#ffffff', swatches: ['#fff', '#fff'] }));
    expect(screen.getAllByRole('button', { name: '#fff' })).toHaveLength(2);
    expect(error.mock.calls.flat().join(' ')).not.toContain('same key');
    error.mockRestore();
  });
});

describe('ColorPicker — eyedropper', () => {
  it('is hidden when the browser does not support EyeDropper', () => {
    render(inline());
    expect(screen.queryByRole('button', { name: /Pick a colour/i })).toBeNull();
  });

  it('appears and applies the picked colour when EyeDropper is supported', async () => {
    const open = vi.fn().mockResolvedValue({ sRGBHex: '#123456' });
    (window as unknown as { EyeDropper: new () => { open: typeof open } }).EyeDropper = class {
      open = open;
    };
    const onChange = vi.fn();
    render(inline({ onChange }));

    const button = screen.getByRole('button', { name: /Pick a colour/i });
    fireEvent.click(button);
    await waitFor(() => expect(onChange).toHaveBeenCalledWith('#123456', expect.anything()));
    expect(open).toHaveBeenCalledTimes(1);
  });
});

describe('ColorPicker — contrast', () => {
  it('is optional and shows the ratio with a Pass AA chip when enabled', () => {
    render(inline({ defaultValue: '#000000' }));
    expect(screen.queryByText('Contrast')).toBeNull();

    render(inline({ defaultValue: '#000000', contrastWith: '#ffffff' }));
    expect(screen.getByText('21.00:1')).toBeTruthy();
    expect(screen.getByText('Pass AA')).toBeTruthy();
    expect(document.querySelector('.fkc-color-picker__contrast')?.getAttribute('aria-live')).toBe(
      'off'
    );
  });

  it('shows Fails AA for a pair below 4.5:1', () => {
    render(inline({ defaultValue: '#ffffff', contrastWith: '#ffffff' }));
    expect(screen.getByText('1.00:1')).toBeTruthy();
    expect(screen.getByText('Fails AA')).toBeTruthy();
  });

  it('says the contrast is unavailable for an unsupported reference', () => {
    render(inline({ defaultValue: '#000000', contrastWith: 'rgb(0 0 0)' }));
    expect(screen.getByText('Contrast unavailable')).toBeTruthy();
    expect(screen.queryByText(/^[0-9]+\.[0-9]{2}:1$/)).toBeNull();
  });
});

describe('ColorPicker — value API and states', () => {
  it('submits the hex through a hidden input and preserves a controlled value as given', () => {
    render(<ColorPicker value="#rrggbbaa" name="brand" onChange={vi.fn()} />);
    const hidden = document.querySelector('input[type="hidden"]') as HTMLInputElement;
    expect(hidden.name).toBe('brand');
    expect(hidden.value).toBe('#rrggbbaa');
    expect(screen.getByRole('button', { name: /Choose color/i }).textContent).toContain('#rrggbbaa');
  });

  it('disables the trigger and every panel control', () => {
    const trigger = render(
      <ColorPicker label="Brand color" defaultValue="#0b5fff" disabled />
    ).getByRole('button', { name: /Brand color/ }) as HTMLButtonElement;
    expect(trigger.disabled).toBe(true);

    render(inline({ defaultValue: '#0b5fff', swatches: ['#0b5fff'], disabled: true }));
    expect(valueField().disabled).toBe(true);
    for (const slider of screen.getAllByRole('slider') as HTMLElement[]) {
      expect(slider.getAttribute('aria-disabled')).toBe('true');
      expect(slider.tabIndex).toBe(-1);
    }
    expect((screen.getByRole('button', { name: '#0b5fff' }) as HTMLButtonElement).disabled).toBe(
      true
    );
    expect(document.querySelector('.fkc-color-picker[data-fkc-disabled]')).toBeTruthy();
  });

  it('read-only keeps the value and marks the text field read-only', () => {
    const onChange = vi.fn();
    render(inline({ defaultValue: '#0b5fff', readOnly: true, onChange }));
    expect(valueField().readOnly).toBe(true);
    fireEvent.keyDown(screen.getByRole('slider', { name: 'Hue' }), { key: 'ArrowRight' });
    expect(onChange).not.toHaveBeenCalled();
    expect(document.querySelector('.fkc-color-picker[data-fkc-readonly]')).toBeTruthy();
  });

  it('marks the value field required when required is set', () => {
    render(inline({ label: 'Brand color', required: true }));
    expect(valueField().getAttribute('aria-required')).toBe('true');
  });
});

describe('ColorPicker — styles', () => {
  it('uses the specified panel, area, thumb and motion geometry', () => {
    expect(css).toContain('inline-size: 240px');
    expect(css).toContain('block-size: 160px');
    expect(css).toContain('inline-size: 14px');
    expect(css).toMatch(
      /border: 2px solid var\(--fkc-color-picker-thumb-ring, var\(--_panel-thumb-ring\)\)/
    );
    expect(css).toMatch(/transition:[^;]*60ms/);
    expect(css).toContain('[data-fkc-dragging]');
  });

  it('keeps a ring on the selected swatch and restores focus in forced-colors mode', () => {
    expect(css).toContain('@media (forced-colors: active)');
    const forced = css.slice(css.indexOf('@media (forced-colors: active)'));
    expect(forced).toMatch(/\.fkc-color-picker__swatch:focus-visible/);
    expect(css).toMatch(/\.fkc-color-picker__swatch\[aria-pressed="true"\][\s\S]*box-shadow/);
  });
});

describe('ColorPicker — unsupported controlled value', () => {
  it('shows the raw text, a neutral checkerboard swatch and an inline hint', () => {
    const { unmount } = render(inline({ value: 'not-a-color', name: 'brand' }));
    expect(screen.queryByRole('spinbutton')).toBeNull();
    expect((document.querySelector('input[type="hidden"]') as HTMLInputElement).value).toBe(
      'not-a-color'
    );
    expect(screen.getByText('This color value is not supported.')).toBeTruthy();
    expect(document.querySelector('.fkc-color-picker')?.hasAttribute('data-fkc-unknown')).toBe(true);
    unmount();

    render(<ColorPicker value="not-a-color" />);
    const swatch = document.querySelector(
      '.fkc-color-picker__trigger .fkc-color-picker__swatch'
    ) as HTMLElement;
    expect(swatch.className).toContain('fkc-color-picker__swatch--unknown');
    expect(swatch.style.backgroundColor).toBe('');
    expect(css).toContain('.fkc-color-picker__swatch--unknown');
    expect(css).toContain('data-fkc-unknown');
  });
});

describe('ColorPicker — customization contract', () => {
  it('applies config defaults and lets an explicit prop win', () => {
    const config = { components: { defaults: { ColorPicker: { size: 'lg' } } } };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        {inline()}
      </ForgeKCProvider>
    );
    expect(
      (document.querySelector('.fkc-color-picker') as HTMLElement).getAttribute('data-fkc-size')
    ).toBe('lg');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        {inline({ size: 'sm' })}
      </ForgeKCProvider>
    );
    expect(
      (document.querySelector('.fkc-color-picker') as HTMLElement).getAttribute('data-fkc-size')
    ).toBe('sm');
  });

  it('puts classNames.panel on the panel and styles.value on the value input wrapper', () => {
    const { container } = render(
      inline({ classNames: { panel: 'named-panel' }, styles: { value: { width: '8rem' } } })
    );
    const panel = container.querySelector('.fkc-color-picker__panel') as HTMLElement;
    expect(panel.className).toBe('fkc-color-picker__panel named-panel');
    expect((container.querySelector('.fkc-color-picker__value') as HTMLElement).style.width).toBe(
      '8rem'
    );
  });

  it('unstyled removes the fkc-* classes but keeps data attributes and consumer classes', () => {
    const { container } = render(inline({ unstyled: true, className: 'app-color' }));
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toBe('app-color');
    expect(root.hasAttribute('data-fkc-variant')).toBe(true);
    expect(container.querySelector('.fkc-color-picker__panel')).toBeNull();
  });

  it('puts style and the remaining DOM props on the root', () => {
    const { container } = render(inline({ 'data-testid': 'color-root', style: { width: '12rem' } }));
    const root = container.querySelector('[data-testid="color-root"]') as HTMLElement;
    expect(root.tagName).toBe('DIV');
    expect(root.style.width).toBe('12rem');
    expect(root.className).toContain('fkc-color-picker');
  });
});
