/**
 * Spec tests — Icon (spec/components/Icon.md; set: @forgekc/core)
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { iconNames, icons } from '@forgekc/core';
import { ForgeKCProvider, Icon } from '../src';

afterEach(cleanup);

describe('Icon (spec sections 3-4)', () => {
  it('renders the svg with the path data from the set', () => {
    const { container } = render(<Icon name="check" />);
    const svg = container.querySelector('.fkc-icon')!;
    expect(svg.tagName.toLowerCase()).toBe('svg');
    expect(svg.getAttribute('viewBox')).toBe('0 0 24 24');
    expect(svg.getAttribute('fill')).toBe('none');
    expect(svg.getAttribute('stroke')).toBe('currentColor');
    const path = svg.querySelector('path')!;
    expect(path.getAttribute('d')).toBe(icons.check.d);
    expect(path.getAttribute('stroke-linecap')).toBe('round');
  });

  it('decorative by default; label switches to img role', () => {
    const { container, unmount } = render(<Icon name="x" />);
    expect(container.querySelector('.fkc-icon')!.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelector('.fkc-icon')!.hasAttribute('role')).toBe(false);
    unmount();

    render(<Icon name="x" label="Close" />);
    const svg = document.querySelector('.fkc-icon')!;
    expect(svg.getAttribute('role')).toBe('img');
    expect(svg.getAttribute('aria-label')).toBe('Close');
    expect(svg.hasAttribute('aria-hidden')).toBe(false);
  });

  it('size maps to the attribute; strokeWidth to the svg attribute', () => {
    const { container, unmount } = render(<Icon name="check" />);
    expect(container.querySelector('.fkc-icon')!.getAttribute('data-fkc-size')).toBe('md');
    expect(container.querySelector('.fkc-icon')!.getAttribute('stroke-width')).toBe('1.75');
    unmount();

    render(<Icon name="check" size="lg" strokeWidth={2.5} />);
    const svg = document.querySelector('.fkc-icon')!;
    expect(svg.getAttribute('data-fkc-size')).toBe('lg');
    expect(svg.getAttribute('stroke-width')).toBe('2.5');
  });

  it('directional adds the RTL-flip class', () => {
    const { container } = render(<Icon name="arrow-left" directional />);
    expect(container.querySelector('.fkc-icon')!.getAttribute('class')).toContain(
      'fkc-icon--directional'
    );
    const { container: c2 } = render(<Icon name="arrow-left" />);
    expect(c2.querySelector('.fkc-icon')!.getAttribute('class')).not.toContain(
      'fkc-icon--directional'
    );
  });

  it('unknown name: dev error and nothing rendered', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { container } = render(<Icon name={'nope' as never} />);
    const output = spy.mock.calls.flat().join(' ');
    expect(output).toContain('[ForgeKC]');
    expect(output).toContain('unknown name');
    expect(container.querySelector('.fkc-icon')).toBeNull();
    spy.mockRestore();
  });

  it('the set is coherent: iconNames matches the record (17+ icons)', () => {
    expect(iconNames.length).toBeGreaterThanOrEqual(17);
    iconNames.forEach((name) => expect(icons[name]).toBeTruthy());
    expect(iconNames).toContain('check');
    expect(iconNames).toContain('chevron-down');
  });
});

describe('Icon — audit fixes', () => {
  it('reports an unknown name once, not on every render', async () => {
    const { render: r, cleanup: c } = await import('@testing-library/react');
    const { Icon } = await import('../src');
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const view = r(<Icon name={'definitely-missing' as never} />);
    view.rerender(<Icon name={'definitely-missing' as never} />);
    view.rerender(<Icon name={'definitely-missing' as never} className="x" />);
    expect(spy).toHaveBeenCalledTimes(1);
    spy.mockRestore();
    c();
  });
});

function LucideLike({
  className,
  width,
  height,
  strokeWidth,
  'aria-hidden': ariaHidden
}: {
  className?: string;
  width?: number | string;
  height?: number | string;
  strokeWidth?: number;
  'aria-hidden'?: boolean;
}) {
  return (
    <svg
      className={className}
      width={width}
      height={height}
      strokeWidth={strokeWidth}
      aria-hidden={ariaHidden}
      viewBox="0 0 24 24"
    >
      <path d="M4 12h16" />
    </svg>
  );
}

describe('Icon — icons from any library', () => {
  it('renders a provider component icon inside .fkc-icon, aria-hidden without label', () => {
    const { container } = render(
      <ForgeKCProvider icons={{ rocket: LucideLike }}>
        <Icon name="rocket" />
      </ForgeKCProvider>
    );
    const wrapper = container.querySelector('.fkc-icon')!;
    expect(wrapper.tagName.toLowerCase()).toBe('span');
    expect(wrapper.getAttribute('data-fkc-size')).toBe('md');
    expect(wrapper.getAttribute('aria-hidden')).toBe('true');
    const svg = wrapper.querySelector('svg')!;
    expect(svg).toBeTruthy();
    expect(svg.getAttribute('width')).toBe('100%');
    expect(svg.getAttribute('height')).toBe('100%');
  });

  it('a fill definition paints the path with currentColor and no stroke', () => {
    const { container } = render(
      <ForgeKCProvider icons={{ spark: { d: 'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z', fill: true } }}>
        <Icon name="spark" />
      </ForgeKCProvider>
    );
    const path = container.querySelector('.fkc-icon path')!;
    expect(path.getAttribute('fill')).toBe('currentColor');
    expect(path.getAttribute('stroke')).toBe('none');
  });

  it('color "--brand" resolves to var(--brand)', () => {
    const { container } = render(<Icon name="check" color="--brand" />);
    const svg = container.querySelector('.fkc-icon')!;
    expect(svg.getAttribute('style')).toContain('color: var(--brand)');
  });
});

describe('Icon — customization contract', () => {
  it('applies size from the provider defaults, and a prop overrides it', () => {
    const config = { components: { defaults: { Icon: { size: 'lg' } } } };
    const { container, unmount } = render(
      <ForgeKCProvider config={config}>
        <Icon name="check" />
      </ForgeKCProvider>
    );
    expect(container.querySelector('.fkc-icon')!.getAttribute('data-fkc-size')).toBe('lg');
    unmount();

    const { container: second } = render(
      <ForgeKCProvider config={config}>
        <Icon name="check" size="sm" />
      </ForgeKCProvider>
    );
    expect(second.querySelector('.fkc-icon')!.getAttribute('data-fkc-size')).toBe('sm');
  });

  it('puts classNames.root on the root part', () => {
    const { container } = render(<Icon name="check" classNames={{ root: 'my-icon' }} />);
    expect(container.querySelector('.fkc-icon')!.getAttribute('class')).toBe('fkc-icon my-icon');
  });

  it('unstyled removes the fkc classes but keeps ARIA and consumer classes', () => {
    const { container } = render(
      <Icon unstyled className="app-icon" name="check" label="Check" />
    );
    const root = container.querySelector('svg') as SVGSVGElement;
    expect(root.getAttribute('class')).toBe('app-icon');
    expect(root.getAttribute('role')).toBe('img');
    expect(root.getAttribute('aria-label')).toBe('Check');
    expect(container.querySelector('.fkc-icon')).toBeNull();
  });

  it('puts style on the root and color on the component token', () => {
    const { container } = render(
      <Icon name="check" style={{ marginTop: 4 }} color="--brand-ink" />
    );
    const root = container.querySelector('svg') as SVGSVGElement;
    expect(root.style.marginTop).toBe('4px');
    expect(root.style.getPropertyValue('--fkc-icon-fg')).toBe('var(--brand-ink)');
    expect(root.style.color).toBe('var(--brand-ink)');
  });
});
