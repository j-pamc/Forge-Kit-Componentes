/**
 * Spec tests — Collapse (spec/components/Collapse.md; contract: src/Collapse/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { Collapse, ForgeKCProvider } from '../src';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const css = readFileSync(
  path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'collapse.css'),
  'utf8'
);

const buttonOf = () => screen.getByRole('button', { name: 'More details' });
const regionOf = () => {
  const button = buttonOf();
  return document.getElementById(button.getAttribute('aria-controls')!)!;
};

const rule = (selector: string) => {
  const start = css.indexOf(`${selector} {`);
  expect(start).toBeGreaterThanOrEqual(0);
  return css.slice(start, css.indexOf('}', start));
};

describe('Collapse — toggle and region structure (behaviour 1)', () => {
  it('button exposes aria-expanded/aria-controls and the region is labelled by it', () => {
    render(<Collapse trigger="More details">Extra information</Collapse>);
    const button = buttonOf();
    expect(button.className).toContain('fkc-collapse__trigger');
    expect(button.getAttribute('type')).toBe('button');
    expect(button.getAttribute('aria-expanded')).toBe('false');

    const region = regionOf();
    expect(region.className).toContain('fkc-collapse__region');
    expect(region.getAttribute('role')).toBe('region');
    expect(region.getAttribute('aria-labelledby')).toBe(button.id);
    expect(region.hasAttribute('hidden')).toBe(true);
    expect(screen.getByText('Extra information')).toBeTruthy();
  });

  it('an open region loses hidden; keepMounted=false does not render the content while closed', () => {
    const { unmount } = render(
      <Collapse trigger="More details" defaultOpen>
        Extra information
      </Collapse>
    );
    expect(buttonOf().getAttribute('aria-expanded')).toBe('true');
    expect(regionOf().hasAttribute('hidden')).toBe(false);
    unmount();

    render(
      <Collapse trigger="More details" keepMounted={false}>
        Extra information
      </Collapse>
    );
    expect(screen.queryByText('Extra information')).toBeNull();
    fireEvent.click(buttonOf());
    expect(screen.getByText('Extra information')).toBeTruthy();
  });

  it('keeps unmounted content for the closing transition and drops it at transitionend', () => {
    render(
      <Collapse trigger="More details" defaultOpen keepMounted={false}>
        Extra information
      </Collapse>
    );
    fireEvent.click(buttonOf());
    expect(regionOf().hasAttribute('hidden')).toBe(true);
    expect(screen.getByText('Extra information')).toBeTruthy();

    fireEvent.transitionEnd(regionOf());
    expect(screen.queryByText('Extra information')).toBeNull();
  });

  it('drops unmounted content at once when motion is reduced', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockReturnValue({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })
    );
    render(
      <Collapse trigger="More details" defaultOpen keepMounted={false}>
        Extra information
      </Collapse>
    );
    fireEvent.click(buttonOf());
    expect(screen.queryByText('Extra information')).toBeNull();
  });

  it('returns focus to the trigger when focus was inside the closing content', () => {
    render(
      <Collapse trigger="More details" defaultOpen keepMounted={false}>
        <button type="button">Inside</button>
      </Collapse>
    );
    const inside = screen.getByRole('button', { name: 'Inside' });
    inside.focus();
    expect(document.activeElement).toBe(inside);

    fireEvent.click(buttonOf());
    expect(document.activeElement).toBe(buttonOf());
  });
});

describe('Collapse — closing fallback (T1291)', () => {
  it('drops unmounted content after the CSS duration even without a transitionend', () => {
    vi.useFakeTimers();
    try {
      render(
        <Collapse trigger="More details" defaultOpen keepMounted={false}>
          Extra information
        </Collapse>
      );
      fireEvent.click(buttonOf());
      expect(screen.getByText('Extra information')).toBeTruthy();
      act(() => vi.advanceTimersByTime(219));
      expect(screen.getByText('Extra information')).toBeTruthy();
      act(() => vi.advanceTimersByTime(1));
      expect(screen.queryByText('Extra information')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('Collapse — caller attributes', () => {
  it('lets the caller override the state data attributes through rest props', () => {
    const { container } = render(
      <Collapse trigger="More details" data-fkc-open="custom" data-fkc-disabled="custom">
        Extra information
      </Collapse>
    );
    const root = container.querySelector('.fkc-collapse')!;
    expect(root.getAttribute('data-fkc-open')).toBe('custom');
    expect(root.getAttribute('data-fkc-disabled')).toBe('custom');
  });
});

describe('Collapse — uncontrolled and controlled state (behaviour 2)', () => {
  it('each activation flips the state and reports it through onOpenChange', () => {
    const onOpenChange = vi.fn();
    render(
      <Collapse trigger="More details" onOpenChange={onOpenChange}>
        Extra information
      </Collapse>
    );
    const button = buttonOf();
    fireEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    fireEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(onOpenChange).toHaveBeenCalledTimes(2);
  });

  it('a controlled open state only changes when the parent re-renders', () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <Collapse trigger="More details" open={false} onOpenChange={onOpenChange}>
        Extra information
      </Collapse>
    );
    const button = buttonOf();
    fireEvent.click(button);
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(button.getAttribute('aria-expanded')).toBe('false');

    rerender(
      <Collapse trigger="More details" open onOpenChange={onOpenChange}>
        Extra information
      </Collapse>
    );
    expect(buttonOf().getAttribute('aria-expanded')).toBe('true');
    expect(regionOf().hasAttribute('hidden')).toBe(false);
  });
});

describe('Collapse — motion (behaviour 3)', () => {
  it('animates block-size with the duration token that collapses under reduced motion', () => {
    expect(css).toContain('@layer fkc.components');
    expect(css).toContain('--_duration: var(--fkc-duration-normal);');
    expect(css).toMatch(/transition:\s*block-size var\(--fkc-collapse-duration, var\(--_duration\)\)/);
    expect(css).not.toMatch(/\b\d+ms\b/);
    expect(css).toContain('visibility 0s linear var(--fkc-collapse-duration, var(--_duration))');
  });
});

describe('Collapse — visual rules and high contrast', () => {
  it('wraps a long unbroken trigger label inside the button', () => {
    expect(rule('.fkc-collapse__label')).toContain('overflow-wrap: anywhere;');
  });

  it('falls back to hidden overflow before clip', () => {
    const region = rule('.fkc-collapse__region');
    expect(region).toContain('overflow: hidden;');
    expect(region.indexOf('overflow: hidden;')).toBeLessThan(region.indexOf('overflow: clip;'));
  });

  it('animates grid rows where size keyword interpolation is unsupported', () => {
    const start = css.indexOf('@supports not (interpolate-size: allow-keywords)');
    expect(start).toBeGreaterThanOrEqual(0);
    const fallback = css.slice(start);
    expect(fallback).toContain('grid-template-rows: 1fr;');
    expect(fallback).toContain('.fkc-collapse__region[hidden]');
    expect(fallback).toContain('grid-template-rows: 0fr;');
  });

  it('keeps the trigger border and focus ring visible in forced colors', () => {
    const start = css.indexOf('@media (forced-colors: active)');
    expect(start).toBeGreaterThanOrEqual(0);
    const forced = css.slice(start, css.indexOf('@media print'));
    expect(forced).toContain('.fkc-collapse__trigger');
    expect(forced).toContain('border-color: ButtonText;');
    expect(forced).toContain('outline: var(--fkc-stroke-2) solid Highlight;');
  });

  it('restores the user agent hidden display when printing', () => {
    const start = css.indexOf('@media print');
    expect(start).toBeGreaterThanOrEqual(0);
    const print = css.slice(start);
    expect(print).toContain('.fkc-collapse__region[hidden]');
    expect(print).toContain('display: none;');
  });
});

describe('Collapse — disabled (behaviour 4)', () => {
  it('disables the button and never reports a change', () => {
    const onOpenChange = vi.fn();
    const { container } = render(
      <Collapse trigger="More details" disabled onOpenChange={onOpenChange}>
        Extra information
      </Collapse>
    );
    const button = buttonOf() as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(container.querySelector('.fkc-collapse')!.hasAttribute('data-fkc-disabled')).toBe(true);
    fireEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});

describe('Collapse — customization contract', () => {
  it('fills defaultOpen from components.defaults.Collapse', () => {
    render(
      <ForgeKCProvider config={{ components: { defaults: { Collapse: { defaultOpen: true } } } }}>
        <Collapse trigger="More details">Extra information</Collapse>
      </ForgeKCProvider>
    );
    expect(buttonOf().getAttribute('aria-expanded')).toBe('true');
  });

  it('puts classNames.trigger on the trigger button', () => {
    render(<Collapse trigger="More details" classNames={{ trigger: 'app-trigger' }}>Extra</Collapse>);
    expect(buttonOf().className).toBe('fkc-collapse__trigger app-trigger');
  });

  it('unstyled removes the fkc-collapse classes but keeps data-* and ARIA', () => {
    const { container } = render(
      <Collapse trigger="More details" unstyled className="app-collapse">Extra</Collapse>
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toBe('app-collapse');
    expect(buttonOf().getAttribute('aria-expanded')).toBe('false');
    expect(container.querySelector('.fkc-collapse__trigger')).toBeNull();
  });

  it('puts style on the root', () => {
    const { container } = render(
      <Collapse trigger="More details" style={{ marginTop: 4 }}>Extra</Collapse>
    );
    expect((container.querySelector('.fkc-collapse') as HTMLElement).style.marginTop).toBe('4px');
  });
});
