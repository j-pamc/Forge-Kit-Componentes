/**
 * useVirtualWindow: fixed row pitch, ResizeObserver-driven viewport and scroll windowing.
 */
import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { createRef } from 'react';
import { useVirtualWindow } from '../src/useVirtualWindow';

type ROCallback = () => void;
let resizeCallback: ROCallback | null = null;

class MockResizeObserver {
  constructor(callback: ROCallback) {
    resizeCallback = callback;
  }
  observe() {}
  disconnect() {
    resizeCallback = null;
  }
  unobserve() {}
}

const original = (globalThis as { ResizeObserver?: unknown }).ResizeObserver;

beforeEach(() => {
  resizeCallback = null;
  (globalThis as { ResizeObserver?: unknown }).ResizeObserver = MockResizeObserver;
});

afterEach(() => {
  if (original) (globalThis as { ResizeObserver?: unknown }).ResizeObserver = original;
  else Reflect.deleteProperty(globalThis, 'ResizeObserver');
});

const listWithHeight = (read: () => number) => {
  const element = document.createElement('div');
  Object.defineProperty(element, 'clientHeight', { configurable: true, get: read });
  return element;
};

describe('useVirtualWindow', () => {
  it('grows the rendered window when the container resizes', () => {
    const listRef = createRef<HTMLElement>();
    let height = 100;
    listRef.current = listWithHeight(() => height);

    const { result } = renderHook(() =>
      useVirtualWindow({ count: 100, enabled: true, listRef, estimate: 32, overscan: 0 })
    );

    expect(result.current.end).toBe(4); // 100 / 32
    expect(resizeCallback).toBeTypeOf('function');

    height = 320;
    act(() => resizeCallback?.());

    expect(result.current.end).toBe(10); // 320 / 32
  });
});
