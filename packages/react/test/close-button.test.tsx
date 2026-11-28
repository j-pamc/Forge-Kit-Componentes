/**
 * Spec tests — CloseButton (spec/components/CloseButton.md; contract: src/CloseButton/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ForgeKCProvider, CloseButton } from '../src';

afterEach(cleanup);

const css = readFileSync(
  path.join(__dirname, '..', '..', 'styles', 'src', 'components', 'close-button.css'),
  'utf8'
);

describe('CloseButton — render and accessible name', () => {
  it('renders button type=button with the decorative x icon and the default name', () => {
    render(<CloseButton />);
    const el = screen.getByRole('button', { name: 'Close' });
    expect(el.tagName).toBe('BUTTON');
    expect(el.getAttribute('type')).toBe('button');
    expect(el.className).toContain('fkc-close-button');
    expect(el.getAttribute('data-fkc-size')).toBe('md');

    const icon = el.querySelector('svg')!;
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    expect(icon.className.baseVal).toContain('fkc-close-button__icon');
  });

  it('label sets the accessible name', () => {
    render(<CloseButton label="Dismiss panel" />);
    expect(screen.getByRole('button', { name: 'Dismiss panel' })).toBeTruthy();
  });

  it('provider text overrides the registry default', () => {
    const { unmount } = render(
      <ForgeKCProvider texts={{ 'closeButton.close': 'From provider' }}>
        <CloseButton />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('button', { name: 'From provider' })).toBeTruthy();
    unmount();

    render(
      <ForgeKCProvider texts={{ 'dialog.close': 'Shared close text' }}>
        <CloseButton />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('button', { name: 'Shared close text' })).toBeTruthy();
  });

  it('prefers closeButton.close over dialog.close when both are provided', () => {
    render(
      <ForgeKCProvider texts={{ 'closeButton.close': 'Specific close', 'dialog.close': 'Shared close' }}>
        <CloseButton />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('button', { name: 'Specific close' })).toBeTruthy();
  });

  it('an empty label falls back to the registry text', () => {
    render(<CloseButton label="" />);
    const el = screen.getByRole('button');
    expect(el.getAttribute('aria-label')).toBe('Close');
  });

  it('an empty provider text falls back to the next non-empty source', () => {
    render(
      <ForgeKCProvider texts={{ 'closeButton.close': '', 'dialog.close': 'Shared close text' }}>
        <CloseButton />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('button', { name: 'Shared close text' })).toBeTruthy();

    cleanup();

    render(
      <ForgeKCProvider texts={{ 'closeButton.close': '', 'dialog.close': '' }}>
        <CloseButton />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy();
  });
});

describe('CloseButton — sizes and hit target (spec rule 2)', () => {
  it('each size reflects in data-fkc-size', () => {
    const { rerender } = render(<CloseButton size="sm" />);
    expect(screen.getByRole('button').getAttribute('data-fkc-size')).toBe('sm');
    rerender(<CloseButton size="md" />);
    expect(screen.getByRole('button').getAttribute('data-fkc-size')).toBe('md');
    rerender(<CloseButton size="lg" />);
    expect(screen.getByRole('button').getAttribute('data-fkc-size')).toBe('lg');
  });

  it('the hit target is never smaller than --fkc-hit-min and the focus ring is shared', () => {
    expect(css).toContain(
      'inline-size: max(var(--fkc-close-button-size, var(--_size)), var(--fkc-hit-min));'
    );
    expect(css).toContain(
      'block-size: max(var(--fkc-close-button-size, var(--_size)), var(--fkc-hit-min));'
    );
    for (const size of ['sm', 'md', 'lg']) {
      expect(css).toContain(`[data-fkc-size="${size}"]`);
    }
    expect(css).toContain('.fkc-close-button:focus-visible');
    expect(css).toContain('box-shadow: var(--fkc-focus-ring);');
  });

  it('never exceeds the inline size of its container', () => {
    expect(css).toContain('max-inline-size: 100%;');
  });

  it('exposes the shared size and colour tokens with hover and active surfaces', () => {
    expect(css).toContain('--_size: var(--fkc-control-h-md);');
    expect(css).toContain('--_color: var(--fkc-color-text);');
    expect(css).toContain('background: var(--fkc-close-button-bg-hover, var(--_bg-hover));');
    expect(css).toContain('background: var(--fkc-close-button-bg-active, var(--_bg-active));');
  });

  it('keeps a system focus ring and a readable glyph in forced-colors mode', () => {
    expect(css).toContain('@media (forced-colors: active)');
    expect(css).toMatch(
      /@media \(forced-colors: active\)[\s\S]*\.fkc-close-button:focus-visible\s*\{[^}]*outline: var\(--fkc-stroke-2\) solid Highlight/
    );
    expect(css).toMatch(
      /@media \(forced-colors: active\)[\s\S]*\.fkc-close-button:disabled\s*\{[^}]*color: GrayText/
    );
  });
});

describe('CloseButton — disabled glyph (spec rule 3)', () => {
  it('dims the glyph only through the disabled colour token', () => {
    const rule = css.slice(css.indexOf('.fkc-close-button:disabled'));
    const block = rule.slice(0, rule.indexOf('}'));
    expect(block).toContain('color: var(--fkc-color-text-disabled);');
    expect(block).not.toContain('opacity');
  });
});

describe('CloseButton — disabled', () => {
  it('disables the button and blocks the click handler', () => {
    const onClick = vi.fn();
    render(<CloseButton disabled onClick={onClick} />);
    const el = screen.getByRole('button', { name: 'Close' }) as HTMLButtonElement;
    expect(el.disabled).toBe(true);
    fireEvent.click(el);
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('CloseButton — customization', () => {
  it('unstyled drops the fkc classes but keeps the accessible name and size data', () => {
    render(<CloseButton unstyled className="app-close" />);
    const el = screen.getByRole('button', { name: 'Close' });
    expect(el.className).toBe('app-close');
    expect(el.getAttribute('data-fkc-size')).toBe('md');
  });

  it('an aria-label prop is honoured when label is absent', () => {
    render(<CloseButton aria-label="Dismiss" />);
    expect(screen.getByRole('button', { name: 'Dismiss' })).toBeTruthy();
  });
});

describe('CloseButton — customization contract', () => {
  it('a provider default fills an undefined prop', () => {
    render(
      <ForgeKCProvider config={{ components: { defaults: { CloseButton: { size: 'lg' } } } }}>
        <CloseButton />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('button').getAttribute('data-fkc-size')).toBe('lg');
  });

  it('classNames.icon lands on the icon and style lands on the root', () => {
    render(<CloseButton classNames={{ icon: 'my-icon' }} style={{ marginTop: 4 }} />);
    const el = screen.getByRole('button');
    expect(el.querySelector('svg')!.className.baseVal).toContain('my-icon');
    expect(el.style.marginTop).toBe('4px');
  });

  it('unstyled drops the base classes but keeps data-* and ARIA', () => {
    render(<CloseButton unstyled className="app-close" />);
    const el = screen.getByRole('button');
    expect(el.className).toBe('app-close');
    expect(el.getAttribute('data-fkc-size')).toBe('md');
    expect(el.getAttribute('aria-label')).toBe('Close');
  });
});
