/**
 * Spec tests — Tabs (spec/components/Tabs.md)
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, cleanup, fireEvent, screen } from '@testing-library/react';
import { ForgeKCProvider, Tabs, type TabItem } from '../src';

afterEach(cleanup);

const items: TabItem[] = [
  { id: 'general', label: 'General', content: <p>General panel</p> },
  { id: 'privacy', label: 'Privacy', badge: 3, content: <p>Privacy panel</p> },
  { id: 'advanced', label: 'Advanced', disabled: true, content: <p>Advanced panel</p> },
  { id: 'about', label: 'About', content: <p>About panel</p> }
];

const tab = (name: string | RegExp) =>
  screen.getByRole('tab', { name: typeof name === 'string' ? new RegExp(name) : name });
const selected = () => screen.getByRole('tab', { selected: true });

describe('Tabs (spec sections 2-4)', () => {
  it('renders the APG structure with ids wired and one selected tab', () => {
    const { container } = render(<Tabs items={items} defaultValue="general" />);
    const list = screen.getByRole('tablist');
    expect(list.getAttribute('aria-orientation')).toBe('horizontal');
    expect(container.querySelector('.fkc-tabs__list')).toBe(list);
    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(4);
    expect(selected().getAttribute('aria-selected')).toBe('true');
    expect(selected().tabIndex).toBe(0);
    const panel = screen.getByRole('tabpanel');
    expect(panel.getAttribute('aria-labelledby')).toBe(selected().id);
    expect(selected().getAttribute('aria-controls')).toBe(panel.id);
    expect(panel.textContent).toBe('General panel');
    // single tab stop
    expect(tabs.filter((t) => t.tabIndex === 0)).toHaveLength(1);
  });

  it('badge renders as content; disabled tab is skipped by arrows and Home/End', () => {
    render(<Tabs items={items} defaultValue="general" />);
    expect(tab('Privacy').querySelector('.fkc-tabs__badge')!.textContent).toBe('3');
    expect(tab('Advanced').getAttribute('aria-disabled')).toBe('true');

    fireEvent.keyDown(selected(), { key: 'ArrowRight' });
    expect(selected()).toBe(tab('Privacy'));
    fireEvent.keyDown(selected(), { key: 'ArrowRight' }); // Advanced is skipped
    expect(selected()).toBe(tab('About'));
    fireEvent.keyDown(selected(), { key: 'Home' });
    expect(selected()).toBe(tab('General'));
    fireEvent.keyDown(selected(), { key: 'End' });
    expect(selected()).toBe(tab('About'));
  });

  it('arrows are swapped under dir=rtl (horizontal)', () => {
    const { container } = render(<Tabs items={items} defaultValue="general" />);
    const previous = document.documentElement.dir;
    document.documentElement.dir = 'rtl';
    try {
      fireEvent.keyDown(selected(), { key: 'ArrowRight' }); // in RTL: right = previous
      expect(selected()).toBe(tab('About')); // wraps backwards
      fireEvent.keyDown(selected(), { key: 'ArrowLeft' }); // in RTL: left = next
      expect(selected()).toBe(tab('General'));
    } finally {
      document.documentElement.dir = previous;
    }
    expect(container.querySelector('.fkc-tabs')).toBeTruthy();
  });

  it('vertical orientation moves with Up/Down', () => {
    render(<Tabs items={items} defaultValue="general" orientation="vertical" />);
    expect(screen.getByRole('tablist').getAttribute('aria-orientation')).toBe('vertical');
    fireEvent.keyDown(selected(), { key: 'ArrowDown' });
    expect(selected()).toBe(tab('Privacy'));
    fireEvent.keyDown(selected(), { key: 'ArrowUp' });
    expect(selected()).toBe(tab('General'));
  });

  it('auto activation selects while moving; manual needs Enter', () => {
    const onChange = vi.fn();
    const { unmount } = render(
      <Tabs items={items} defaultValue="general" onChange={onChange} />
    );
    fireEvent.keyDown(selected(), { key: 'ArrowRight' });
    expect(onChange).toHaveBeenCalledWith('privacy');
    unmount();

    const onManual = vi.fn();
    render(
      <Tabs items={items} defaultValue="general" activation="manual" onChange={onManual} />
    );
    fireEvent.keyDown(selected(), { key: 'ArrowRight' });
    expect(onManual).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(tab('Privacy')); // focus moved only
    expect(selected()).toBe(tab('General'));
    fireEvent.keyDown(document.activeElement as Element, { key: 'Enter' });
    expect(onManual).toHaveBeenCalledWith('privacy');
  });

  it('lazy renders only the selected panel; keepMounted renders all with hidden', () => {
    const { unmount } = render(<Tabs items={items} defaultValue="general" />);
    expect(screen.queryByText('Privacy panel')).toBeNull();
    unmount();

    render(<Tabs items={items} defaultValue="general" keepMounted />);
    expect(screen.getByText('General panel')).toBeTruthy();
    const privacyPanel = screen.getByText('Privacy panel').closest('[role="tabpanel"]')!;
    expect(privacyPanel.hasAttribute('hidden')).toBe(true);
    expect(screen.getByText('General panel').closest('[role="tabpanel"]')!.hasAttribute('hidden')).toBe(false);
  });

  it('controlled value and variant/orientation attributes', () => {
    const { container, rerender } = render(
      <Tabs items={items} value="privacy" variant="pill" />
    );
    expect(selected()).toBe(tab('Privacy'));
    expect(screen.queryByText('Privacy panel')).toBeTruthy();
    expect(container.querySelector('.fkc-tabs')!.getAttribute('data-fkc-variant')).toBe('pill');
    rerender(<Tabs items={items} value="about" variant="enclosed" />);
    expect(selected()).toBe(tab('About'));
    expect(container.querySelector('.fkc-tabs')!.getAttribute('data-fkc-variant')).toBe('enclosed');
  });

  it('scrollIntoView is called for the focused tab (scrollable lists)', () => {
    const scrollSpy = vi.fn();
    const original = HTMLElement.prototype.scrollIntoView;
    HTMLElement.prototype.scrollIntoView = scrollSpy;
    try {
      render(<Tabs items={items} defaultValue="general" scrollable />);
      fireEvent.keyDown(selected(), { key: 'ArrowRight' });
      expect(scrollSpy).toHaveBeenCalled();
    } finally {
      HTMLElement.prototype.scrollIntoView = original;
    }
  });
});

describe('Tabs — audit fixes', () => {
  it('moves the tab stop to the selected tab when a controlled value changes from outside', () => {
    const { rerender } = render(<Tabs label="T" items={items} value={items[0]!.id} onChange={() => {}} />);
    rerender(<Tabs label="T" items={items} value={items[1]!.id} onChange={() => {}} />);
    const tabs = screen.getAllByRole('tab');
    expect(tabs[1]!.getAttribute('tabindex')).toBe('0');
    expect(tabs[0]!.getAttribute('tabindex')).toBe('-1');
  });
});

describe('Tabs — rendered classes and reselection', () => {
  it('renders every tab with the fkc-tabs__tab class', () => {
    render(<Tabs items={items} defaultValue="general" />);
    for (const element of screen.getAllByRole('tab')) {
      expect(element.classList.contains('fkc-tabs__tab')).toBe(true);
    }
  });

  it('calls onChange once when the already selected tab is clicked', () => {
    const onChange = vi.fn();
    render(<Tabs items={items} defaultValue="general" onChange={onChange} />);
    fireEvent.click(selected());
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('general');
  });
});

const documentItems: TabItem[] = [
  { id: 'a', label: 'app.tsx', closable: true, dirty: true },
  { id: 'b', label: 'index.ts', closable: true },
  { id: 'c', label: 'styles.css', closable: true }
];

describe('Tabs — document variant (WorkspaceTabs absorbed)', () => {
  it('shows the add button only with onAdd and calls it', () => {
    const { unmount } = render(<Tabs items={documentItems} variant="document" />);
    expect(screen.queryByRole('button', { name: 'Add tab' })).toBeNull();
    unmount();

    const onAdd = vi.fn();
    render(<Tabs items={documentItems} variant="document" onAdd={onAdd} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add tab' }));
    expect(onAdd).toHaveBeenCalledTimes(1);
  });

  it('closing the active tab activates the neighbour to the right, else to the left', () => {
    const onClose = vi.fn();
    const onChange = vi.fn();
    const { unmount } = render(
      <Tabs
        items={documentItems}
        variant="document"
        defaultValue="a"
        onClose={onClose}
        onChange={onChange}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Close app.tsx' }));
    expect(onClose).toHaveBeenCalledWith('a');
    expect(onChange).toHaveBeenCalledWith('b');
    expect(selected()).toBe(tab('index.ts'));
    unmount();

    render(
      <Tabs
        items={documentItems}
        variant="document"
        defaultValue="c"
        onClose={onClose}
        onChange={onChange}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Close styles.css' }));
    expect(onChange).toHaveBeenCalledWith('b');
    expect(selected()).toBe(tab('index.ts'));
  });

  it('closes the focused closable tab with Delete and Mod+W', () => {
    const onClose = vi.fn();
    render(<Tabs items={documentItems} variant="document" onClose={onClose} />);
    fireEvent.keyDown(tab(/app\.tsx/), { key: 'Delete' });
    fireEvent.keyDown(tab(/app\.tsx/), { key: 'w', metaKey: true });
    expect(onClose).toHaveBeenNthCalledWith(1, 'a');
    expect(onClose).toHaveBeenNthCalledWith(2, 'a');
    fireEvent.keyDown(tab(/styles\.css/), { key: 'Delete' });
    expect(onClose).toHaveBeenNthCalledWith(3, 'c');
  });

  it('does not treat the close button as a tab on Enter', () => {
    const onChange = vi.fn();
    render(
      <Tabs
        items={documentItems}
        variant="document"
        defaultValue="a"
        onChange={onChange}
        onClose={() => {}}
      />
    );
    const close = screen.getByRole('button', { name: 'Close index.ts' });
    fireEvent.keyDown(close, { key: 'Enter' });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('selects the first enabled tab when value points at a disabled one', () => {
    render(<Tabs items={items} value="advanced" />);
    expect(selected()).toBe(tab('General'));
    expect(tab('General').getAttribute('aria-selected')).toBe('true');
  });

  it('reorders with pointer drag and reports the new ids', () => {
    const onReorder = vi.fn();
    render(
      <Tabs items={documentItems} variant="document" reorderable onReorder={onReorder} />
    );
    expect(tab(/app\.tsx/).getAttribute('draggable')).toBe('true');
    fireEvent.dragStart(tab(/app\.tsx/));
    fireEvent.dragOver(tab(/styles\.css/));
    expect(tab(/styles\.css/).getAttribute('data-fkc-drop')).toBe('after');
    fireEvent.drop(tab(/styles\.css/));
    expect(onReorder).toHaveBeenCalledWith(['b', 'c', 'a']);
  });

  it('keeps keyboard reordering and announces it', () => {
    const onReorder = vi.fn();
    render(<Tabs items={documentItems} variant="document" onReorder={onReorder} />);
    fireEvent.keyDown(tab(/app\.tsx/), { key: 'ArrowRight', altKey: true });
    expect(onReorder).toHaveBeenCalledWith(['b', 'a', 'c']);
    expect(screen.getByRole('status').textContent).toContain('app.tsx');
  });

  it('renders icons, unsaved markers and no panels when content is omitted', () => {
    render(
      <Tabs
        items={[
          { id: 'a', label: 'app.tsx', icon: <span>file</span>, dirty: true },
          { id: 'b', label: 'index.ts' }
        ]}
        variant="document"
      />
    );
    expect(tab(/app\.tsx/).querySelector('.fkc-tabs__icon')).toBeTruthy();
    expect(tab(/app\.tsx/).getAttribute('data-fkc-dirty')).toBe('');
    expect(screen.getByText('Unsaved')).toBeTruthy();
    expect(screen.queryByRole('tabpanel')).toBeNull();
  });
});

describe('Tabs — invalid value and overflow', () => {
  it('selects the first item when value is not among the items (T1299)', () => {
    render(<Tabs items={items} value="missing" />);
    expect(selected()).toBe(tab('General'));
    expect(screen.getByText('General panel')).toBeTruthy();
  });

  it('offers scroll buttons when the tabs do not fit', () => {
    const client = vi
      .spyOn(HTMLElement.prototype, 'clientWidth', 'get')
      .mockReturnValue(100);
    const scroll = vi
      .spyOn(HTMLElement.prototype, 'scrollWidth', 'get')
      .mockReturnValue(300);
    try {
      render(<Tabs items={items} label="Tabs" />);
      const previous = screen.getByRole('button', { name: 'Previous' });
      const next = screen.getByRole('button', { name: 'Next' });
      expect(previous.hasAttribute('disabled')).toBe(true);
      fireEvent.click(next);
      expect(previous.hasAttribute('disabled')).toBe(false);
    } finally {
      client.mockRestore();
      scroll.mockRestore();
    }
  });
});

describe('Tabs — customization contract', () => {
  it('applies props from components.defaults.Tabs and lets an explicit prop win', () => {
    const config = {
      components: { defaults: { Tabs: { variant: 'pill', orientation: 'vertical' } } }
    };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <Tabs items={items} />
      </ForgeKCProvider>
    );
    const root = document.querySelector('.fkc-tabs') as HTMLElement;
    expect(root.getAttribute('data-fkc-variant')).toBe('pill');
    expect(root.getAttribute('data-fkc-orientation')).toBe('vertical');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <Tabs items={items} variant="enclosed" orientation="horizontal" />
      </ForgeKCProvider>
    );
    const explicit = document.querySelector('.fkc-tabs') as HTMLElement;
    expect(explicit.getAttribute('data-fkc-variant')).toBe('enclosed');
    expect(explicit.getAttribute('data-fkc-orientation')).toBe('horizontal');
  });

  it('puts classNames.root on the root and classNames.<part> on the part', () => {
    render(
      <Tabs
        items={items}
        className="root-class"
        classNames={{ root: 'named-root', tab: 'tab-class', panel: 'panel-class' }}
      />
    );
    const root = document.querySelector('.fkc-tabs') as HTMLElement;
    expect(root.className).toBe('fkc-tabs named-root root-class');
    expect(selected().className).toBe('fkc-tabs__tab tab-class');
    expect(screen.getByRole('tabpanel').className).toBe('fkc-tabs__panel panel-class');
  });

  it('unstyled removes the fkc-* classes but keeps data-* and ARIA', () => {
    render(<Tabs items={items} unstyled className="app-tabs" />);
    const root = document.querySelector('div.app-tabs') as HTMLElement;
    expect(root.className).toBe('app-tabs');
    expect(root.hasAttribute('data-fkc-variant')).toBe(true);
    const tab = selected();
    expect(tab.className).toBe('');
    expect(tab.getAttribute('role')).toBe('tab');
    expect(tab.getAttribute('aria-selected')).toBe('true');
    expect(document.querySelector('.fkc-tabs__list')).toBeNull();
  });

  it('puts style on the root and styles.<part> on the part', () => {
    render(
      <Tabs
        items={items}
        data-testid="tabs-root"
        style={{ width: '12rem' }}
        styles={{ tab: { color: 'red' } }}
      />
    );
    const root = screen.getByTestId('tabs-root') as HTMLElement;
    expect(root.tagName).toBe('DIV');
    expect(root.style.width).toBe('12rem');
    expect(selected().style.color).toBe('red');
    expect(root.style.color).toBe('');
  });

  it('feeds color and background into the component tokens', () => {
    render(<Tabs items={items} color="#111111" background="--brand-bg" />);
    const root = document.querySelector('.fkc-tabs') as HTMLElement;
    expect(root.style.getPropertyValue('--fkc-tabs-fg')).toBe('#111111');
    expect(root.style.getPropertyValue('--fkc-tabs-bg')).toBe('var(--brand-bg)');
  });
});

describe('Tabs — shared CloseButton', () => {
  it('renders the internal close control at sm and removes by click and keyboard', () => {
    const onClose = vi.fn();
    render(<Tabs items={documentItems} variant="document" onClose={onClose} />);
    const close = screen.getByRole('button', { name: 'Close app.tsx' }) as HTMLButtonElement;
    expect(close.className).toContain('fkc-close-button');
    expect(close.className).toContain('fkc-tabs__close');
    expect(close.getAttribute('data-fkc-size')).toBe('sm');

    fireEvent.click(close);
    expect(onClose).toHaveBeenCalledWith('a');

    onClose.mockClear();
    fireEvent.keyDown(tab(/app\.tsx/), { key: 'Delete' });
    expect(onClose).toHaveBeenCalledWith('a');
  });
});
