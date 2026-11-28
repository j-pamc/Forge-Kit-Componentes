/**
 * Spec tests — Toolbar (spec/components/Toolbar.md; contract: src/Toolbar/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { act } from '@testing-library/react';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { Button, ForgeKCProvider, Toolbar } from '../src';

afterEach(cleanup);

const formatButtons = (
  <>
    <Button>Bold</Button>
    <Button>Italic</Button>
    <Button>Underline</Button>
  </>
);

describe('Toolbar — render and attributes', () => {
  it('div with role toolbar, accessible name and the default data attributes', () => {
    render(
      <Toolbar label="Text formatting" className="custom">
        {formatButtons}
      </Toolbar>
    );
    const toolbar = screen.getByRole('toolbar', { name: 'Text formatting' });
    expect(toolbar.tagName).toBe('DIV');
    expect(toolbar.className).toBe('fkc-toolbar custom');
    expect(toolbar.getAttribute('aria-orientation')).toBe('horizontal');
    expect(toolbar.getAttribute('data-fkc-orientation')).toBe('horizontal');
    expect(toolbar.getAttribute('data-fkc-size')).toBe('md');
  });

  it('orientation and size reflect in aria and the data attributes', () => {
    const { rerender } = render(
      <Toolbar label="Formatting" orientation="vertical" size="sm">
        {formatButtons}
      </Toolbar>
    );
    let toolbar = screen.getByRole('toolbar', { name: 'Formatting' });
    expect(toolbar.getAttribute('aria-orientation')).toBe('vertical');
    expect(toolbar.getAttribute('data-fkc-orientation')).toBe('vertical');
    expect(toolbar.getAttribute('data-fkc-size')).toBe('sm');

    rerender(
      <Toolbar label="Formatting" orientation="horizontal" size="lg">
        {formatButtons}
      </Toolbar>
    );
    toolbar = screen.getByRole('toolbar', { name: 'Formatting' });
    expect(toolbar.getAttribute('aria-orientation')).toBe('horizontal');
    expect(toolbar.getAttribute('data-fkc-orientation')).toBe('horizontal');
    expect(toolbar.getAttribute('data-fkc-size')).toBe('lg');
  });
});

describe('Toolbar — one tab stop (behaviour 1)', () => {
  it('keeps a single roving tab stop and lets focus enter and leave the toolbar', () => {
    render(
      <>
        <button type="button">Before</button>
        <Toolbar label="Text formatting">{formatButtons}</Toolbar>
        <button type="button">After</button>
      </>
    );
    const toolbar = screen.getByRole('toolbar', { name: 'Text formatting' });
    const buttons = within(toolbar).getAllByRole('button');
    expect(buttons.filter((button) => button.tabIndex === 0)).toHaveLength(1);
    expect(buttons[0]!.tabIndex).toBe(0);
    expect(buttons[1]!.tabIndex).toBe(-1);
    expect(buttons[2]!.tabIndex).toBe(-1);

    const before = screen.getByRole('button', { name: 'Before' });
    const after = screen.getByRole('button', { name: 'After' });
    before.focus();
    expect(document.activeElement).toBe(before);
    buttons[0]!.focus();
    expect(document.activeElement).toBe(buttons[0]);
    after.focus();
    expect(document.activeElement).toBe(after);
  });

  it('moves the single tab stop with the arrow keys', () => {
    render(<Toolbar label="Text formatting">{formatButtons}</Toolbar>);
    const buttons = within(screen.getByRole('toolbar')).getAllByRole('button');
    buttons[0]!.focus();

    fireEvent.keyDown(buttons[0]!, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(buttons[1]);
    expect(buttons[1]!.tabIndex).toBe(0);
    expect(buttons[0]!.tabIndex).toBe(-1);

    fireEvent.keyDown(buttons[1]!, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(buttons[0]);
    expect(buttons.filter((button) => button.tabIndex === 0)).toHaveLength(1);
  });
});

describe('Toolbar — arrow keys (behaviour 2)', () => {
  it('horizontal moves with Left/Right and ignores Up/Down', () => {
    render(<Toolbar label="Text formatting">{formatButtons}</Toolbar>);
    const buttons = within(screen.getByRole('toolbar')).getAllByRole('button');
    buttons[0]!.focus();

    fireEvent.keyDown(buttons[0]!, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(buttons[0]);

    fireEvent.keyDown(buttons[0]!, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(buttons[1]);
    fireEvent.keyDown(buttons[1]!, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(buttons[0]);
  });

  it('vertical moves with Up/Down and ignores Left/Right', () => {
    render(
      <Toolbar label="Text formatting" orientation="vertical">
        {formatButtons}
      </Toolbar>
    );
    const buttons = within(screen.getByRole('toolbar')).getAllByRole('button');
    buttons[0]!.focus();

    fireEvent.keyDown(buttons[0]!, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(buttons[0]);

    fireEvent.keyDown(buttons[0]!, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(buttons[1]);
    fireEvent.keyDown(buttons[1]!, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(buttons[0]);
  });

  it('mirrors Left/Right under dir=rtl', () => {
    render(
      <div dir="rtl">
        <Toolbar label="Text formatting">{formatButtons}</Toolbar>
      </div>
    );
    const buttons = within(screen.getByRole('toolbar')).getAllByRole('button');
    buttons[0]!.focus();

    fireEvent.keyDown(buttons[0]!, { key: 'ArrowRight' }); // in RTL: previous (wraps)
    expect(document.activeElement).toBe(buttons[2]);
    fireEvent.keyDown(buttons[2]!, { key: 'ArrowLeft' }); // in RTL: next
    expect(document.activeElement).toBe(buttons[0]);
  });

  it('Home and End jump to the first and last enabled control', () => {
    render(<Toolbar label="Text formatting">{formatButtons}</Toolbar>);
    const buttons = within(screen.getByRole('toolbar')).getAllByRole('button');
    buttons[1]!.focus();

    fireEvent.keyDown(buttons[1]!, { key: 'End' });
    expect(document.activeElement).toBe(buttons[2]);
    fireEvent.keyDown(buttons[2]!, { key: 'Home' });
    expect(document.activeElement).toBe(buttons[0]);
  });
});

describe('Toolbar — disabled controls (behaviour 3)', () => {
  it('skips disabled controls in both directions', () => {
    render(
      <Toolbar label="Text formatting">
        <Button>Bold</Button>
        <Button disabled>Italic</Button>
        <Button>Underline</Button>
      </Toolbar>
    );
    const buttons = within(screen.getByRole('toolbar')).getAllByRole('button');
    expect(buttons[0]!.tabIndex).toBe(0); // first enabled is the initial tab stop
    expect(buttons[1]!.tabIndex).toBe(-1);
    expect(buttons[2]!.tabIndex).toBe(-1);

    buttons[0]!.focus();
    fireEvent.keyDown(buttons[0]!, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(buttons[2]);

    fireEvent.keyDown(buttons[2]!, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(buttons[0]);
  });

  it('wraps only because the roving primitive loops by default', () => {
    render(<Toolbar label="Text formatting">{formatButtons}</Toolbar>);
    const buttons = within(screen.getByRole('toolbar')).getAllByRole('button');
    buttons[0]!.focus();
    fireEvent.keyDown(buttons[0]!, { key: 'End' });
    expect(document.activeElement).toBe(buttons[2]);
    fireEvent.keyDown(buttons[2]!, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(buttons[0]);
  });
});

describe('Toolbar — container never scrolls the page sideways (behaviour 4)', () => {
  it('wraps and scrolls inside its own box', () => {
    const css = readFileSync(
      path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'toolbar.css'),
      'utf8'
    );
    expect(css).toContain('@layer fkc.components');
    expect(css).toContain('flex-wrap: wrap');
    expect(css).toContain('max-inline-size: 100%');
    expect(css).toContain('overflow-x: auto');
    expect(css).toContain('[data-fkc-orientation="vertical"]');
    expect(css).toContain('flex-direction: column');
  });
});

describe('Toolbar — audit fixes', () => {
  it('css: a vertical toolbar scrolls on its own axis', () => {
    const css = readFileSync(path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'toolbar.css'), 'utf8');
    expect(css).toMatch(/data-fkc-orientation="vertical"\] \{[^}]*overflow-y: auto/);
  });
});

describe('Toolbar — overflow menu (T1272)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('collapses controls that do not fit into a more-horizontal menu', () => {
    const observers: Array<() => void> = [];
    class StubResizeObserver {
      constructor(callback: () => void) {
        observers.push(callback);
      }
      observe() {}
      disconnect() {}
    }
    vi.stubGlobal('ResizeObserver', StubResizeObserver);
    const widthDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth');
    const offsetDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth');
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
      configurable: true,
      get() {
        return (this as HTMLElement).classList.contains('fkc-toolbar') ? 120 : 0;
      }
    });
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
      configurable: true,
      get() {
        return 50;
      }
    });
    try {
      render(
        <Toolbar label="Formatting">
          <Button>Bold</Button>
          <Button>Italic</Button>
          <Button>Underline</Button>
        </Toolbar>
      );
      const toolbar = screen.getByRole('toolbar', { name: 'Formatting' });
      act(() => observers[observers.length - 1]!());
      const more = within(toolbar).getByRole('button', { name: 'More' });
      expect(more.getAttribute('aria-haspopup')).toBe('menu');
      expect(more.querySelector('.fkc-toolbar__more-icon.fkc-icon')).toBeTruthy();
      expect(more.getAttribute('aria-expanded')).toBe('false');

      fireEvent.click(more);
      expect(more.getAttribute('aria-expanded')).toBe('true');
      const overflow = within(toolbar).getByRole('menu', { name: 'More' });
      expect(within(overflow).getByRole('button', { name: 'Underline' })).toBeTruthy();
      fireEvent.keyDown(toolbar, { key: 'Escape' });
      expect(more.getAttribute('aria-expanded')).toBe('false');
    } finally {
      if (widthDescriptor) Object.defineProperty(HTMLElement.prototype, 'clientWidth', widthDescriptor);
      else delete (HTMLElement.prototype as { clientWidth?: number }).clientWidth;
      if (offsetDescriptor) Object.defineProperty(HTMLElement.prototype, 'offsetWidth', offsetDescriptor);
      else delete (HTMLElement.prototype as { offsetWidth?: number }).offsetWidth;
    }
  });
});

describe('Toolbar — customization contract', () => {
  it('fills orientation from components.defaults.Toolbar', () => {
    const { container } = render(
      <ForgeKCProvider config={{ components: { defaults: { Toolbar: { orientation: 'vertical' } } } }}>
        <Toolbar label="Formatting">{formatButtons}</Toolbar>
      </ForgeKCProvider>
    );
    expect((container.querySelector('.fkc-toolbar') as HTMLElement).getAttribute('data-fkc-orientation')).toBe('vertical');
  });

  it('puts classNames.item on each item wrapper', () => {
    const { container } = render(
      <Toolbar label="Formatting" classNames={{ item: 'app-item' }}>{formatButtons}</Toolbar>
    );
    expect(container.querySelector('.fkc-toolbar__item')!.className).toBe('fkc-toolbar__item app-item');
  });

  it('unstyled removes the fkc-toolbar classes but keeps role and ARIA', () => {
    const { container } = render(
      <Toolbar label="Formatting" unstyled className="app-toolbar">{formatButtons}</Toolbar>
    );
    const root = container.querySelector('[role="toolbar"]') as HTMLElement;
    expect(root.className).toBe('app-toolbar');
    expect(root.getAttribute('aria-label')).toBe('Formatting');
    expect(container.querySelector('.fkc-toolbar__items')).toBeNull();
  });

  it('puts style on the root', () => {
    const { container } = render(
      <Toolbar label="Formatting" style={{ marginTop: 4 }}>{formatButtons}</Toolbar>
    );
    expect((container.querySelector('.fkc-toolbar') as HTMLElement).style.marginTop).toBe('4px');
  });

  it('feeds color and background into the component tokens', () => {
    const { container } = render(
      <Toolbar label="Formatting" color="#fff" background="#123">{formatButtons}</Toolbar>
    );
    const root = container.querySelector('.fkc-toolbar') as HTMLElement;
    expect(root.style.getPropertyValue('--fkc-toolbar-fg')).toBe('#fff');
    expect(root.style.getPropertyValue('--fkc-toolbar-bg')).toBe('#123');
  });
});
