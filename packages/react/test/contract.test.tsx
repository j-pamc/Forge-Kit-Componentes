/**
 * Customization contract (T301).
 * Exercises the reusable helpers directly; Button is the pilot in button.test.tsx.
 */
import { describe, it, expect, afterEach } from 'vitest';
import { render, renderHook, cleanup } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { ForgeKCProvider } from '../src';
import {
  tooltipContentFor,
  useDefaults,
  useParts,
  withTooltip,
  type PartsProps
} from '../src/shared/contract';

afterEach(cleanup);

const host = (config?: Record<string, unknown>) =>
  function Host({ children }: { children: ReactNode }) {
    return <ForgeKCProvider config={config}>{children}</ForgeKCProvider>;
  };

describe('useDefaults — config.components.defaults[name]', () => {
  it('fills props left undefined from the provider config', () => {
    const { result } = renderHook(
      () => useDefaults('Button', { variant: undefined, size: 'lg' }),
      { wrapper: host({ components: { defaults: { Button: { variant: 'danger', size: 'sm' } } } }) }
    );
    expect(result.current).toEqual({ variant: 'danger', size: 'lg' });
  });

  it('keeps the props reference when there is no provider or no default', () => {
    const props = { size: 'md' as const };
    const { result } = renderHook(() => useDefaults('Button', props));
    expect(result.current).toBe(props);
  });

  it('is stable while the props and the defaults object do not change', () => {
    const props = { variant: 'ghost' as const };
    const { result, rerender } = renderHook(({ value }) => useDefaults('Button', value), {
      wrapper: host({ components: { defaults: { Button: { size: 'lg' } } } }),
      initialProps: { value: props }
    });
    const first = result.current;
    rerender({ value: props });
    expect(result.current).toBe(first);
  });
});

describe('withTooltip — a delegated tip on any root (FIX5)', () => {
  const element = <button>Save</button>;
  const propsOf = (wrapped: ReactElement) => wrapped.props as Record<string, unknown>;

  it('returns the exact same element when the tooltip is absent, null or false', () => {
    expect(withTooltip(element, undefined)).toBe(element);
    expect(withTooltip(element, null)).toBe(element);
    expect(withTooltip(element, false)).toBe(element);
  });

  it('annotates the same element instead of wrapping it in Tooltip', () => {
    const wrapped = withTooltip(element, 'Save');
    expect(wrapped.type).toBe('button');
    expect(propsOf(wrapped)['data-fkc-tooltip']).toBe('Save');
    // Native fallback when no provider mounts the shared layer.
    expect(propsOf(wrapped).title).toBe('Save');
    expect(propsOf(wrapped).trigger).toBeUndefined();
    expect(propsOf(wrapped).content).toBeUndefined();
  });

  it('passes the object options through data attributes', () => {
    const wrapped = withTooltip(element, {
      content: 'Tip',
      placement: 'right',
      delay: 50
    });
    expect(propsOf(wrapped)).toMatchObject({
      'data-fkc-tooltip': 'Tip',
      'data-fkc-tooltip-placement': 'right',
      'data-fkc-tooltip-delay': 50,
      title: 'Tip'
    });
  });

  it('returns the element unchanged when disabled', () => {
    expect(withTooltip(element, { content: 'Tip', disabled: true })).toBe(element);
  });

  it('keeps ReactNode content in the id registry until the element unmounts', () => {
    const node = <strong>Tip</strong>;
    const wrappedNode = withTooltip(element, node);
    const id = propsOf(wrappedNode)['data-fkc-tooltip-id'] as string;
    expect(id).toBeTruthy();
    expect(propsOf(wrappedNode)['data-fkc-tooltip']).toBeUndefined();

    const { unmount } = render(wrappedNode);
    expect(tooltipContentFor(id)).toBe(node);
    unmount();
    expect(tooltipContentFor(id)).toBeUndefined();

    const list = [<strong key="a">A</strong>, 'B'];
    const wrappedList = withTooltip(element, list);
    expect(propsOf(wrappedList)['data-fkc-tooltip-id']).toBeTruthy();
    expect(propsOf(wrappedList)['data-fkc-tooltip']).toBeUndefined();
  });
});

describe('useParts — per-part class names and styles', () => {
  const props: PartsProps<'icon' | 'label'> = {
    className: 'app',
    style: { margin: 4 },
    classNames: { root: 'named-root', label: 'named-label' },
    styles: { root: { padding: 8, color: 'blue' }, label: { color: 'red' } }
  };

  it('gives the base class to root and to each part, plus consumer classes', () => {
    const { result } = renderHook(() => useParts<'icon' | 'label'>('button', props));
    expect(result.current('root', { className: 'fkc-button--full extra' })).toEqual({
      className: 'fkc-button named-root app fkc-button--full extra',
      style: { padding: 8, color: 'blue', margin: 4 }
    });
    expect(result.current('label').className).toBe('fkc-button__label named-label');
  });

  it('merges extra.style, styles[part] and (root only) style so the consumer wins', () => {
    const { result } = renderHook(() => useParts<'icon' | 'label'>('button', props));
    expect(
      result.current('root', { style: { padding: 1, color: 'green' } }).style
    ).toEqual({ padding: 8, color: 'blue', margin: 4 });
    expect(
      result.current('label', { style: { fontWeight: 600 } }).style
    ).toEqual({ fontWeight: 600, color: 'red' });
  });

  it('unstyled drops base and modifier classes but keeps consumer classes', () => {
    const { result } = renderHook(() =>
      useParts<'icon' | 'label'>('button', {
        className: 'app',
        classNames: { root: 'named-root', label: 'named-label' },
        unstyled: true
      })
    );
    expect(result.current('root', { className: 'fkc-button--full extra' }).className).toBe(
      'named-root app extra'
    );
    expect(result.current('label').className).toBe('named-label');
    expect(result.current('icon').className).toBeUndefined();
  });
});
