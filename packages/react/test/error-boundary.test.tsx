/**
 * Spec tests — ErrorBoundary (spec/components/ErrorBoundary.md)
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { render, cleanup, screen, fireEvent } from '@testing-library/react';
import { ForgeKCProvider, ErrorBoundary } from '../src';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** Throws on the first render, recovers after a reset (resetKeys change). */
function Flaky({ boom }: { boom: boolean }) {
  if (boom) throw new Error('render exploded');
  return <p>recovered content</p>;
}

function Boom(): never {
  throw new Error('boom');
}

describe('ErrorBoundary (spec sections 2-4)', () => {
  it('renders children untouched while healthy (adds nothing to the DOM)', () => {
    const { container } = render(
      <ErrorBoundary>
        <p>healthy</p>
      </ErrorBoundary>
    );
    expect(container.textContent).toBe('healthy');
    expect(container.querySelector('.fkc-error-boundary')).toBeNull();
  });

  it('a throwing child swaps to the default fallback with role=alert and both buttons', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {}); // React logs the failure
    const onError = vi.fn();
    render(
      <ErrorBoundary onError={onError}>
        <Boom />
      </ErrorBoundary>
    );
    const fallback = document.querySelector('.fkc-error-boundary')!;
    expect(fallback.getAttribute('role')).toBe('alert');
    expect(fallback.getAttribute('data-fkc-state')).toBe('error');
    expect(fallback.querySelector('.fkc-error-boundary__title')!.textContent).toBe(
      'Something went wrong'
    );
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Reload' })).toBeTruthy();
    expect(screen.queryByText('healthy')).toBeNull(); // nothing half-rendered
    expect(onError).toHaveBeenCalledTimes(1);
    expect((onError.mock.calls[0]![0] as Error).message).toBe('boom');
    expect(onError.mock.calls[0]![1]).toHaveProperty('componentStack');
  });

  it('texts come from the provider (i18n)', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ForgeKCProvider texts={{ 'error.title': 'Algo correu mal', 'error.retry': 'Tentar de novo' }}>
        <ErrorBoundary><Boom /></ErrorBoundary>
      </ForgeKCProvider>
    );
    expect(screen.getByText('Algo correu mal')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeTruthy();
  });

  it('custom fallbacks: node as-is, function with (error, reset)', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { unmount } = render(
      <ErrorBoundary fallback={<p>custom node</p>}><Boom /></ErrorBoundary>
    );
    expect(screen.getByText('custom node')).toBeTruthy();
    unmount();

    function FunctionFallback() {
      return (
        <ErrorBoundary
          fallback={(error, reset) => (
            <button type="button" onClick={reset}>
              fix: {error.message}
            </button>
          )}
        >
          <Flaky boom />
        </ErrorBoundary>
      );
    }
    render(<FunctionFallback />);
    const retry = screen.getByRole('button', { name: 'fix: render exploded' });
    // no way to flip the child here — the reset just re-renders (and throws again)
    fireEvent.click(retry);
    expect(screen.getByRole('button', { name: 'fix: render exploded' })).toBeTruthy();
  });

  it('retry clears the error and a once-throwing child recovers', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    let shouldThrow = true;
    function FlakyChild() {
      if (shouldThrow) throw new Error('first render fails');
      return <p>all good now</p>;
    }
    render(
      <ErrorBoundary>
        <FlakyChild />
      </ErrorBoundary>
    );
    expect(screen.queryByText('all good now')).toBeNull();
    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByText('all good now')).toBeTruthy();
    expect(document.querySelector('.fkc-error-boundary')).toBeNull();
  });

  it('a resetKeys change recovers automatically (spec rule 5)', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { rerender } = render(
      <ErrorBoundary resetKeys={['v1']}>
        <Flaky boom />
      </ErrorBoundary>
    );
    expect(document.querySelector('.fkc-error-boundary')).toBeTruthy();
    rerender(
      <ErrorBoundary resetKeys={['v2']}>
        <Flaky boom={false} />
      </ErrorBoundary>
    );
    expect(document.querySelector('.fkc-error-boundary')).toBeNull();
    expect(screen.getByText('recovered content')).toBeTruthy();
  });
});

describe('ErrorBoundary — audit fixes', () => {
  const Boom = () => {
    throw new Error('boom');
  };

  it('moves focus into the fallback when the failure took the focused element away', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>
    );
    expect(document.activeElement).toBe(document.querySelector('.fkc-error-boundary__content'));
    vi.restoreAllMocks();
  });

  it('keeps focus where it is when something else already holds it', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const outside = document.createElement('button');
    document.body.appendChild(outside);
    outside.focus();
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>
    );
    expect(document.activeElement).toBe(outside);
    outside.remove();
    vi.restoreAllMocks();
  });

  it('css: border token, wrapping title, forced colors', () => {
    const css = readFileSync(path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'error-boundary.css'), 'utf8');
    expect(css).not.toMatch(/1px/);
    expect(css).toContain('overflow-wrap: anywhere');
    expect(css).toContain('@media (forced-colors: active)');
  });

  it('texts override the default fallback labels', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary texts={{ title: 'Falhou', retry: 'Tentar', reload: 'Recarregar' }}>
        <Boom />
      </ErrorBoundary>
    );
    expect(screen.getByText('Falhou')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tentar' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Recarregar' })).toBeTruthy();
    vi.restoreAllMocks();
  });

  it('calls onReset on retry and uses the injected reload action', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const onReset = vi.fn();
    const reload = vi.fn();
    render(
      <ErrorBoundary onReset={onReset} reload={reload}>
        <Boom />
      </ErrorBoundary>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Reload' }));
    expect(reload).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onReset).toHaveBeenCalledTimes(1);
    vi.restoreAllMocks();
  });

  it('customization: provider defaults, part classes, unstyled and root style', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const Boom = () => {
      throw new Error('boom');
    };
    render(
      <ForgeKCProvider
        config={{ components: { defaults: { ErrorBoundary: { texts: { title: 'From config' } } } } }}
      >
        <ErrorBoundary classNames={{ content: 'my-content' }} style={{ marginTop: 4 }}>
          <Boom />
        </ErrorBoundary>
      </ForgeKCProvider>
    );
    const root = document.querySelector('.fkc-error-boundary') as HTMLElement;
    expect(root.querySelector('.fkc-error-boundary__title')!.textContent).toBe('From config');
    expect(root.querySelector('.my-content')).toBeTruthy();
    expect(root.style.marginTop).toBe('4px');
    cleanup();

    render(
      <ErrorBoundary unstyled className="app-boundary">
        <Boom />
      </ErrorBoundary>
    );
    const plain = document.querySelector('.app-boundary') as HTMLElement;
    expect(plain.className.split(' ')).not.toContain('fkc-error-boundary');
    expect(plain.getAttribute('role')).toBe('alert');
    vi.restoreAllMocks();
  });

  it('the page description and the docs explain fallback, onError and resetKeys', () => {
    const root = path.resolve(process.cwd(), '..', '..');
    const read = (relative: string) => readFileSync(path.resolve(root, relative), 'utf8');
    const siteDocs = read('apps/site/lib/component-docs.ts');
    expect(siteDocs).toContain(
      'Catches errors thrown while rendering a part of the page and shows a fallback instead of breaking the whole page.'
    );

    const source = read('packages/react/src/ErrorBoundary.tsx');
    const specification = read('spec/components/ErrorBoundary.md');
    for (const text of [source, specification]) {
      expect(text).toMatch(/fallback/i);
      expect(text).toMatch(/onError/);
      expect(text).toMatch(/log|report/i);
      expect(text).toMatch(/resetKeys/);
    }
  });
});
