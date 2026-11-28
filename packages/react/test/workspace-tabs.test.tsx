/**
 * Spec tests — WorkspaceTabs (spec/components/WorkspaceTabs.md; contract: src/WorkspaceTabs/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ForgeKCProvider, WorkspaceTabs } from '../src';

afterEach(cleanup);

const tabs = [
  { id: 'a', label: 'app.tsx', closable: true },
  { id: 'b', label: 'index.ts', closable: true, dirty: true },
  { id: 'c', label: 'styles.css' }
];

const tab = (name: RegExp) => screen.getByRole('tab', { name });
const middleClick = (element: Element) =>
  fireEvent(element, new MouseEvent('auxclick', { bubbles: true, cancelable: true, button: 1 }));

describe('WorkspaceTabs — tablist and add control (behaviour 1)', () => {
  it('renders a named tablist with a scrollable strip and one roving tab stop', () => {
    const { container } = render(<WorkspaceTabs tabs={tabs} label="Open files" defaultActive="a" />);
    const list = screen.getByRole('tablist', { name: 'Open files' });
    expect(list.className).toContain('fkc-workspace-tabs__strip');
    expect(container.querySelector('.fkc-workspace-tabs')?.contains(list)).toBe(true);

    const all = screen.getAllByRole('tab');
    expect(all).toHaveLength(3);
    expect(tab(/app\.tsx/).getAttribute('aria-selected')).toBe('true');
    expect(tab(/index\.ts/).getAttribute('aria-selected')).toBe('false');
    expect(all.filter((item) => item.tabIndex === 0)).toHaveLength(1);
    expect(tab(/app\.tsx/).tabIndex).toBe(0);
    expect(tab(/index\.ts/).tabIndex).toBe(-1);
  });

  it('falls back to the registry label and shows the add button only with onAdd', () => {
    const onAdd = vi.fn();
    const { unmount } = render(<WorkspaceTabs tabs={tabs} />);
    expect(screen.getByRole('tablist', { name: 'Workspace tabs' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Add tab' })).toBeNull();
    unmount();

    render(<WorkspaceTabs tabs={tabs} label="Open files" onAdd={onAdd} />);
    const add = screen.getByRole('button', { name: 'Add tab' });
    expect(add.className).toContain('fkc-workspace-tabs__add');
    fireEvent.click(add);
    expect(onAdd).toHaveBeenCalledTimes(1);
  });

  it('activates on click and respects the controlled active id', () => {
    const onActiveChange = vi.fn();
    const { rerender } = render(
      <WorkspaceTabs tabs={tabs} active="a" onActiveChange={onActiveChange} />
    );
    fireEvent.click(tab(/index\.ts/));
    expect(onActiveChange).toHaveBeenCalledWith('b');
    expect(tab(/app\.tsx/).getAttribute('aria-selected')).toBe('true');

    rerender(<WorkspaceTabs tabs={tabs} active="b" onActiveChange={onActiveChange} />);
    expect(tab(/index\.ts/).getAttribute('aria-selected')).toBe('true');
  });
});

describe('WorkspaceTabs — keyboard model (behaviour 2)', () => {
  it('ArrowLeft/ArrowRight move focus and Home/End go to the ends', () => {
    render(<WorkspaceTabs tabs={tabs} label="Open files" defaultActive="a" />);
    fireEvent.keyDown(tab(/app\.tsx/), { key: 'ArrowRight' });
    expect(document.activeElement).toBe(tab(/index\.ts/));
    expect(tab(/index\.ts/).tabIndex).toBe(0);

    fireEvent.keyDown(tab(/index\.ts/), { key: 'End' });
    expect(document.activeElement).toBe(tab(/styles\.css/));

    fireEvent.keyDown(tab(/styles\.css/), { key: 'Home' });
    expect(document.activeElement).toBe(tab(/app\.tsx/));

    fireEvent.keyDown(tab(/app\.tsx/), { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(tab(/styles\.css/));
  });

  it('mirrors the arrow keys under dir=rtl', () => {
    const previous = document.documentElement.dir;
    document.documentElement.dir = 'rtl';
    try {
      render(<WorkspaceTabs tabs={tabs} label="Open files" defaultActive="a" />);
      fireEvent.keyDown(tab(/app\.tsx/), { key: 'ArrowLeft' });
      expect(document.activeElement).toBe(tab(/index\.ts/));
      fireEvent.keyDown(tab(/index\.ts/), { key: 'ArrowRight' });
      expect(document.activeElement).toBe(tab(/app\.tsx/));
    } finally {
      document.documentElement.dir = previous;
    }
  });

  it('Enter and Space activate the focused tab', () => {
    const onActiveChange = vi.fn();
    render(
      <WorkspaceTabs
        tabs={tabs}
        label="Open files"
        defaultActive="a"
        onActiveChange={onActiveChange}
      />
    );
    fireEvent.keyDown(tab(/index\.ts/), { key: 'Enter' });
    expect(onActiveChange).toHaveBeenCalledWith('b');
    fireEvent.keyDown(tab(/styles\.css/), { key: ' ' });
    expect(onActiveChange).toHaveBeenCalledWith('c');
  });

  it('Delete and Ctrl+W close a closable tab, and middle click closes too', () => {
    const onClose = vi.fn();
    render(<WorkspaceTabs tabs={tabs} label="Open files" onClose={onClose} />);
    fireEvent.keyDown(tab(/app\.tsx/), { key: 'Delete' });
    expect(onClose).toHaveBeenNthCalledWith(1, 'a');
    fireEvent.keyDown(tab(/app\.tsx/), { key: 'w', ctrlKey: true });
    expect(onClose).toHaveBeenNthCalledWith(2, 'a');
    middleClick(tab(/app\.tsx/));
    expect(onClose).toHaveBeenNthCalledWith(3, 'a');

    onClose.mockClear();
    fireEvent.keyDown(tab(/styles\.css/), { key: 'Delete' });
    middleClick(tab(/styles\.css/));
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe('WorkspaceTabs — keyboard reorder (behaviour 3)', () => {
  it('Alt+Arrow moves the focused tab, calls onReorder and announces it', () => {
    const onReorder = vi.fn();
    render(<WorkspaceTabs tabs={tabs} label="Open files" onReorder={onReorder} />);
    const list = screen.getByRole('tablist', { name: 'Open files' });
    const status = screen.getByRole('status');
    expect(status.getAttribute('aria-live')).toBe('polite');

    fireEvent.keyDown(tab(/app\.tsx/), { key: 'ArrowRight', altKey: true });
    expect(onReorder).toHaveBeenCalledWith(['b', 'a', 'c']);
    expect(status.textContent).toContain('app.tsx');
    expect(status.textContent).toContain('Move right');
    expect(status.textContent).toContain('2');

    onReorder.mockClear();
    fireEvent.keyDown(tab(/app\.tsx/), { key: 'ArrowLeft', altKey: true });
    expect(onReorder).not.toHaveBeenCalled();
    expect(list).toBeTruthy();

    expect(tab(/app\.tsx/).getAttribute('draggable')).toBeNull();
  });
});

describe('WorkspaceTabs — dirty marker and close names (behaviour 4)', () => {
  it('shows the Unsaved text marker for sighted and assistive technology users', () => {
    render(<WorkspaceTabs tabs={tabs} label="Open files" onClose={() => {}} />);
    const marker = screen.getByText('Unsaved');
    expect(marker.className).toContain('fkc-workspace-tabs__dirty');
    expect(marker.closest('[role="tab"]')).toBe(tab(/index\.ts/));
    expect(tab(/index\.ts/).textContent).toContain('Unsaved');
    expect(tab(/app\.tsx/).querySelector('.fkc-workspace-tabs__dirty')).toBeNull();
  });

  it('each close button has an accessible name with the tab label', () => {
    render(<WorkspaceTabs tabs={tabs} label="Open files" onClose={() => {}} />);
    const close = screen.getByRole('button', { name: 'Close index.ts' });
    expect(close.className).toContain('fkc-workspace-tabs__close');
    expect(screen.getByRole('button', { name: 'Close app.tsx' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Close styles.css' })).toBeNull();
  });

  it('texts override the registry and the provider overrides the registry too', () => {
    const { unmount } = render(
      <WorkspaceTabs
        tabs={tabs}
        label="Open files"
        onClose={() => {}}
        onAdd={() => {}}
        texts={{
          unsaved: 'Modified',
          close: 'Dismiss',
          add: 'New tab',
          moveLeft: 'Left',
          moveRight: 'Right'
        }}
      />
    );
    expect(screen.getByText('Modified')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Dismiss app.tsx' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'New tab' })).toBeTruthy();
    unmount();

    render(
      <ForgeKCProvider texts={{ 'workspaceTabs.close': 'Fechar' }}>
        <WorkspaceTabs tabs={tabs} label="Open files" onClose={() => {}} />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('button', { name: 'Fechar app.tsx' })).toBeTruthy();
  });
});

describe('WorkspaceTabs — audit fixes', () => {
  it('uses the provider text for the tablist name', () => {
    render(
      <ForgeKCProvider texts={{ 'workspaceTabs.label': 'Separadores' }}>
        <WorkspaceTabs tabs={[{ id: 'a', label: 'A' }]} />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('tablist', { name: 'Separadores' })).toBeTruthy();
  });
});
