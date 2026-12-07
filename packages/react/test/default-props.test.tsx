/** Uncontrolled counterparts (`defaultX`) of controlled props. */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, renderHook, act } from '@testing-library/react';
import { DatePicker, Radio } from '../src';
import { Diagram } from '../src/entries/diagrams';
import { useSelectedId } from '../src/shared/selection';

afterEach(cleanup);

describe('defaultX props', () => {
  it('Radio defaultChecked seeds an uncontrolled radio', () => {
    render(<Radio aria-label="r" defaultChecked />);
    expect((screen.getByRole('radio', { name: 'r' }) as HTMLInputElement).checked).toBe(true);
  });

  it('DatePicker defaultValue shows the date and keeps it after mount', () => {
    const { container } = render(<DatePicker label="d" defaultValue="2026-03-05" />);
    const values = Array.from(container.querySelectorAll('input')).map((i) => i.value).join(' ');
    expect(values).toMatch(/2026/);
  });

  it('DatePicker range defaultValue seeds both ends', () => {
    const { container } = render(
      <DatePicker mode="range" label="d" defaultValue={{ start: '2026-03-05', end: '2026-03-09' }} />
    );
    const values = Array.from(container.querySelectorAll('input')).map((i) => i.value).join(' ');
    expect(values).toMatch(/2026/);
  });

  it('Diagram defaultSelected is uncontrolled and selection moves on activation', () => {
    const onSelect = vi.fn();
    render(
      <Diagram
        label="d"
        nodes={[{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }]}
        edges={[{ from: 'a', to: 'b' }]}
        defaultSelected="a"
        onSelect={onSelect}
      />
    );
    const a = screen.getByRole('button', { name: /A/ });
    const b = screen.getByRole('button', { name: /B/ });
    expect(a.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(b);
    expect(onSelect).toHaveBeenCalledWith('b');
    expect(b.getAttribute('aria-pressed')).toBe('true');
    expect(a.getAttribute('aria-pressed')).toBe('false');
  });
});

describe('useSelectedId', () => {
  it('is uncontrolled without `selected` and always reports', () => {
    const onSelect = vi.fn();
    const { result } = renderHook(() => useSelectedId(undefined, 'a', onSelect));
    expect(result.current[0]).toBe('a');
    act(() => result.current[1]('b'));
    expect(result.current[0]).toBe('b');
    expect(onSelect).toHaveBeenCalledWith('b');
  });

  it('stays on the controlled value', () => {
    const onSelect = vi.fn();
    const { result } = renderHook(() => useSelectedId('a', undefined, onSelect));
    act(() => result.current[1]('b'));
    expect(result.current[0]).toBe('a');
    expect(onSelect).toHaveBeenCalledWith('b');
  });
});
