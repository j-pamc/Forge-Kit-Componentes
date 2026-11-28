import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { ForgeKCProvider, Resizable } from '../src';

beforeEach(() => window.localStorage.clear());
afterEach(cleanup);

const separator = () => screen.getByRole('separator');

describe('T8.4 — Resizable', () => {
  it('renders an APG separator with values and both panes', () => {
    render(
      <Resizable start={<p>Start</p>} end={<p>End</p>} defaultSize={40} min={20} max={80} />
    );
    expect(screen.getByText('Start')).toBeTruthy();
    expect(screen.getByText('End')).toBeTruthy();
    expect(separator().getAttribute('aria-orientation')).toBe('vertical');
    expect(separator().getAttribute('aria-valuemin')).toBe('20');
    expect(separator().getAttribute('aria-valuemax')).toBe('80');
    expect(separator().getAttribute('aria-valuenow')).toBe('40');
    expect(separator().getAttribute('aria-label')).toBe('Resize panels');
    expect(separator().getAttribute('tabindex')).toBe('0');
  });

  it('moves with horizontal arrows and Home/End, clamped to the range', () => {
    render(<Resizable defaultSize={50} min={10} max={90} step={5} />);
    fireEvent.keyDown(separator(), { key: 'ArrowRight' });
    expect(separator().getAttribute('aria-valuenow')).toBe('55');
    fireEvent.keyDown(separator(), { key: 'ArrowLeft' });
    expect(separator().getAttribute('aria-valuenow')).toBe('50');
    fireEvent.keyDown(separator(), { key: 'Home' });
    expect(separator().getAttribute('aria-valuenow')).toBe('10');
    fireEvent.keyDown(separator(), { key: 'End' });
    expect(separator().getAttribute('aria-valuenow')).toBe('90');
  });

  it('swaps horizontal arrows in RTL and uses Up/Down when vertical', () => {
    const { unmount } = render(
      <div dir="rtl">
        <Resizable defaultSize={50} step={2} />
      </div>
    );
    fireEvent.keyDown(separator(), { key: 'ArrowRight' });
    expect(separator().getAttribute('aria-valuenow')).toBe('48');
    unmount();

    render(<Resizable orientation="vertical" defaultSize={50} step={3} />);
    expect(separator().getAttribute('aria-orientation')).toBe('horizontal');
    fireEvent.keyDown(separator(), { key: 'ArrowDown' });
    expect(separator().getAttribute('aria-valuenow')).toBe('53');
    fireEvent.keyDown(separator(), { key: 'ArrowUp' });
    expect(separator().getAttribute('aria-valuenow')).toBe('50');
  });

  it('follows a controlled size and reports clamped changes', () => {
    const onSizeChange = vi.fn();
    render(<Resizable size={40} onSizeChange={onSizeChange} max={45} />);
    fireEvent.keyDown(separator(), { key: 'ArrowRight' });
    expect(onSizeChange).toHaveBeenLastCalledWith(42);
    expect(separator().getAttribute('aria-valuenow')).toBe('40');
    fireEvent.keyDown(separator(), { key: 'End' });
    expect(onSizeChange).toHaveBeenLastCalledWith(45);
  });

  it('applies controlled value, lets it win over size and fires onChange plus the alias', () => {
    const onChange = vi.fn();
    const onSizeChange = vi.fn();
    render(
      <Resizable
        value={40}
        size={80}
        onChange={onChange}
        onSizeChange={onSizeChange}
        max={90}
      />
    );

    expect(separator().getAttribute('aria-valuenow')).toBe('40');
    fireEvent.keyDown(separator(), { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith(42);
    expect(onSizeChange).toHaveBeenLastCalledWith(42);
    expect(separator().getAttribute('aria-valuenow')).toBe('40');
  });

  it('reads and writes the persisted uncontrolled size', () => {
    window.localStorage.setItem('fkc-resizable:split', JSON.stringify(30));
    render(<Resizable persist="split" defaultSize={50} />);
    expect(separator().getAttribute('aria-valuenow')).toBe('30');
    fireEvent.keyDown(separator(), { key: 'ArrowRight' });
    expect(window.localStorage.getItem('fkc-resizable:split')).toBe('32');
  });

  it('falls back from corrupt storage and resets on double click', () => {
    window.localStorage.setItem('fkc-resizable:split', 'not-a-number');
    render(<Resizable persist="split" defaultSize={50} />);
    expect(separator().getAttribute('aria-valuenow')).toBe('50');
    fireEvent.keyDown(separator(), { key: 'ArrowRight' });
    expect(separator().getAttribute('aria-valuenow')).toBe('52');
    fireEvent.doubleClick(separator());
    expect(separator().getAttribute('aria-valuenow')).toBe('50');
  });

  it('disables the handle', () => {
    render(<Resizable disabled />);
    expect(separator().getAttribute('tabindex')).toBe('-1');
    expect(separator().getAttribute('aria-disabled')).toBe('true');
  });
});

describe('Resizable — audit fixes', () => {
  it('shows the dragging state while the handle is pressed and grows from the right edge in RTL', () => {
    const { container } = render(
      <div dir="rtl">
        <Resizable start={<p>A</p>} end={<p>B</p>} defaultSize={50} />
      </div>
    );
    const root = container.querySelector('.fkc-resizable') as HTMLElement;
    root.getBoundingClientRect = () => ({ left: 0, right: 1000, width: 1000, top: 0, bottom: 100, height: 100, x: 0, y: 0, toJSON() {} }) as DOMRect;
    const handle = screen.getByRole('separator');
    fireEvent.pointerDown(handle, { pointerId: 1 });
    expect(root.hasAttribute('data-fkc-dragging')).toBe(true);
    fireEvent.pointerMove(handle, { clientX: 900 });
    expect(handle.getAttribute('aria-valuenow')).toBe('10');
    fireEvent.pointerUp(handle, { pointerId: 1 });
    expect(root.hasAttribute('data-fkc-dragging')).toBe(false);
  });
});

describe('Resizable — customization contract', () => {
  it('fills orientation from components.defaults.Resizable', () => {
    const { container } = render(
      <ForgeKCProvider config={{ components: { defaults: { Resizable: { orientation: 'vertical' } } } }}>
        <Resizable start={<p>Start</p>} end={<p>End</p>} />
      </ForgeKCProvider>
    );
    expect((container.firstElementChild as HTMLElement).getAttribute('data-fkc-orientation')).toBe('vertical');
  });

  it('puts classNames.handle on the separator', () => {
    render(<Resizable start={<p>Start</p>} end={<p>End</p>} classNames={{ handle: 'app-handle' }} />);
    expect(separator().className).toBe('fkc-resizable__handle app-handle');
  });

  it('unstyled removes the fkc-resizable classes but keeps data-* and ARIA', () => {
    const { container } = render(
      <Resizable start={<p>Start</p>} end={<p>End</p>} unstyled className="app-resizable" />
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toBe('app-resizable');
    expect(root.getAttribute('data-fkc-orientation')).toBe('horizontal');
    expect(separator().getAttribute('role')).toBe('separator');
    expect(container.querySelector('.fkc-resizable__start')).toBeNull();
  });

  it('puts style on the root', () => {
    const { container } = render(
      <Resizable start={<p>Start</p>} end={<p>End</p>} style={{ marginTop: 4 }} />
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.style.marginTop).toBe('4px');
    expect(root.style.getPropertyValue('--fkc-resizable-size')).toBe('50%');
  });
});
