/**
 * Spec tests — ListGroup (spec/components/ListGroup.md; contract: src/ListGroup/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ForgeKCProvider, ListGroup } from '../src';

afterEach(cleanup);

const css = readFileSync(
  path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'list-group.css'),
  'utf8'
);

describe('ListGroup — list structure and item kinds', () => {
  it('renders a ul with an accessible name and one li per item', () => {
    render(
      <ListGroup
        label="Projects"
        items={[
          { id: 'a', title: 'Apollo' },
          { id: 'b', title: 'Borealis' },
          { id: 'c', title: 'Cetus' }
        ]}
      />
    );
    const list = screen.getByRole('list', { name: 'Projects' });
    expect(list.tagName).toBe('UL');
    expect(list.className).toContain('fkc-list-group');
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getAllByRole('listitem')[0]!.className).toContain('fkc-list-group__item');
  });

  it('items with href are links, items with onSelect are buttons, plain items are text', () => {
    const { unmount } = render(
      <ListGroup
        label="Projects"
        items={[
          { id: 'a', title: 'Apollo', href: '/projects/apollo' },
          { id: 'b', title: 'Borealis' }
        ]}
      />
    );
    const link = screen.getByRole('link', { name: 'Apollo' });
    expect(link.tagName).toBe('A');
    expect(link.getAttribute('href')).toBe('/projects/apollo');
    expect(link.className).toContain('fkc-list-group__link');
    expect(screen.getByText('Borealis').closest('.fkc-list-group__text')).toBeTruthy();
    unmount();

    render(
      <ListGroup
        label="Projects"
        onSelect={() => {}}
        items={[
          { id: 'a', title: 'Apollo' },
          { id: 'b', title: 'Borealis' }
        ]}
      />
    );
    const button = screen.getByRole('button', { name: 'Apollo' });
    expect(button.tagName).toBe('BUTTON');
    expect(button.getAttribute('type')).toBe('button');
    expect(button.className).toContain('fkc-list-group__button');
    expect(screen.getByText('Apollo').closest('li')).toBeTruthy();
  });

  it('keeps icon and trailing as parts and the title and description in the content', () => {
    render(
      <ListGroup
        label="Projects"
        items={[
          {
            id: 'a',
            title: 'Apollo',
            description: '3 open tasks',
            icon: <span>◆</span>,
            trailing: <span>12</span>
          }
        ]}
      />
    );
    expect(document.querySelector('.fkc-list-group__icon')?.getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByText('Apollo').className).toContain('fkc-list-group__title');
    expect(screen.getByText('3 open tasks').className).toContain('fkc-list-group__description');
    expect(document.querySelector('.fkc-list-group__trailing')?.textContent).toBe('12');
  });
});

describe('ListGroup — selection and keyboard', () => {
  it('marks the selected item with aria-current=true and data-fkc-selected', () => {
    render(
      <ListGroup
        label="Projects"
        defaultSelected="b"
        onSelect={() => {}}
        items={[
          { id: 'a', title: 'Apollo' },
          { id: 'b', title: 'Borealis' }
        ]}
      />
    );
    const selected = screen.getByText('Borealis').closest('li')!;
    expect(selected.getAttribute('aria-current')).toBe('true');
    expect(selected.hasAttribute('data-fkc-selected')).toBe(true);
    expect(screen.getByText('Apollo').closest('li')!.hasAttribute('data-fkc-selected')).toBe(false);
  });

  it('click and Enter/Space activate the item with its id', () => {
    const onSelect = vi.fn();
    render(
      <ListGroup
        label="Projects"
        onSelect={onSelect}
        items={[
          { id: 'a', title: 'Apollo' },
          { id: 'b', title: 'Borealis' }
        ]}
      />
    );
    const first = screen.getByRole('button', { name: 'Apollo' });
    fireEvent.click(first);
    expect(onSelect).toHaveBeenLastCalledWith('a');
    fireEvent.keyDown(first, { key: 'Enter' });
    expect(onSelect).toHaveBeenLastCalledWith('a');
    fireEvent.keyDown(first, { key: ' ' });
    expect(onSelect).toHaveBeenCalledTimes(3);
  });

  it('ArrowDown and ArrowUp move focus between enabled actionable items', () => {
    render(
      <ListGroup
        label="Projects"
        onSelect={() => {}}
        items={[
          { id: 'a', title: 'Apollo' },
          { id: 'b', title: 'Borealis', disabled: true },
          { id: 'c', title: 'Cetus' }
        ]}
      />
    );
    const first = screen.getByRole('button', { name: 'Apollo' });
    const last = screen.getByRole('button', { name: 'Cetus' });
    first.focus();
    fireEvent.keyDown(first, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(last);
    fireEvent.keyDown(last, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(first);
  });
});

describe('ListGroup — disabled items', () => {
  it('disables the button, keeps aria-disabled and takes it out of the tab order', () => {
    const onSelect = vi.fn();
    render(
      <ListGroup
        label="Projects"
        onSelect={onSelect}
        items={[
          { id: 'a', title: 'Apollo' },
          { id: 'b', title: 'Borealis', disabled: true }
        ]}
      />
    );
    const button = screen.getByRole('button', { name: 'Borealis' });
    const row = button.closest('li')!;
    expect(button.hasAttribute('disabled')).toBe(true);
    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(row.getAttribute('aria-disabled')).toBe('true');
    expect(row.hasAttribute('data-fkc-disabled')).toBe(true);
    fireEvent.click(button);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('a disabled link has aria-disabled and is not tabbable', () => {
    render(
      <ListGroup
        label="Projects"
        items={[{ id: 'a', title: 'Apollo', href: '/projects/apollo', disabled: true }]}
      />
    );
    const link = screen.getByRole('link', { name: 'Apollo' });
    expect(link.getAttribute('aria-disabled')).toBe('true');
    expect(link.getAttribute('tabindex')).toBe('-1');
    expect(link.closest('li')!.getAttribute('aria-disabled')).toBe('true');
  });
});

describe('ListGroup — variant, size and overflow', () => {
  it('sets data-fkc-variant and data-fkc-size', () => {
    const { rerender } = render(
      <ListGroup label="Projects" variant="flush" size="sm" items={[{ id: 'a', title: 'Apollo' }]} />
    );
    const list = screen.getByRole('list', { name: 'Projects' });
    expect(list.getAttribute('data-fkc-variant')).toBe('flush');
    expect(list.getAttribute('data-fkc-size')).toBe('sm');
    rerender(<ListGroup label="Projects" items={[{ id: 'a', title: 'Apollo' }]} />);
    expect(list.getAttribute('data-fkc-variant')).toBe('bordered');
    expect(list.getAttribute('data-fkc-size')).toBe('md');
  });

  it('long text wraps instead of overflowing', () => {
    const longTitle =
      'A very long project title that must wrap across several lines without ever leaving the list container';
    render(<ListGroup label="Projects" items={[{ id: 'a', title: longTitle }]} />);
    expect(screen.getByText(longTitle).className).toContain('fkc-list-group__title');
    expect(css).toContain('overflow-wrap: anywhere');
    expect(css).toMatch(/min-inline-size:\s*0/);
    expect(css).toMatch(/max-inline-size:\s*100%/);
    expect(css).not.toMatch(/white-space:\s*nowrap/);
  });

  it('keeps the default accessible name in the registry and lets the provider override it', () => {
    const { unmount } = render(<ListGroup items={[{ id: 'a', title: 'Apollo' }]} />);
    expect(screen.getByRole('list').getAttribute('aria-label')).toBe('List');
    unmount();

    render(
      <ForgeKCProvider texts={{ 'listGroup.label': 'Project list' }}>
        <ListGroup items={[{ id: 'a', title: 'Apollo' }]} />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('list', { name: 'Project list' })).toBeTruthy();
  });
});

describe('ListGroup — audit fixes', () => {
  it('a key press that the browser also turns into a click selects once', () => {
    vi.useFakeTimers();
    const onSelect = vi.fn();
    render(<ListGroup label="Files" items={[{ id: 'a', title: 'Alpha' }]} onSelect={onSelect} />);
    const button = screen.getByRole('button', { name: /alpha/i });
    fireEvent.keyDown(button, { key: 'Enter' });
    fireEvent.click(button); // the click some browsers still dispatch
    fireEvent.keyUp(button, { key: 'Enter' });
    vi.advanceTimersByTime(5);
    expect(onSelect).toHaveBeenCalledTimes(1);
    fireEvent.click(button); // a real later click still works
    expect(onSelect).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });

  it('css keeps focus and selection visible in forced colors', () => {
    const css = readFileSync(path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'list-group.css'), 'utf8');
    expect(css).toContain('@media (forced-colors: active)');
  });
});

describe('ListGroup — customization contract', () => {
  const rows = [{ id: 'a', title: 'Alpha', description: 'First' }];

  it('fills variant from components.defaults.ListGroup', () => {
    const { container } = render(
      <ForgeKCProvider config={{ components: { defaults: { ListGroup: { variant: 'plain' } } } }}>
        <ListGroup items={rows} />
      </ForgeKCProvider>
    );
    expect((container.querySelector('.fkc-list-group') as HTMLElement).getAttribute('data-fkc-variant')).toBe('plain');
  });

  it('puts classNames.title on the item title', () => {
    render(<ListGroup items={rows} classNames={{ title: 'app-title' }} />);
    expect((document.querySelector('.fkc-list-group__title') as HTMLElement).className).toBe('fkc-list-group__title app-title');
  });

  it('unstyled removes the fkc-list-group classes but keeps data-* and ARIA', () => {
    const { container } = render(
      <ListGroup items={rows} unstyled className="app-list" />
    );
    const root = container.querySelector('[data-fkc-variant]') as HTMLElement;
    expect(root.className).toBe('app-list');
    expect(root.getAttribute('aria-label')).toBe('List');
    expect(container.querySelector('.fkc-list-group__item')).toBeNull();
  });

  it('puts style on the root', () => {
    const { container } = render(<ListGroup items={rows} style={{ marginTop: 4 }} />);
    expect((container.querySelector('.fkc-list-group') as HTMLElement).style.marginTop).toBe('4px');
  });

  it('feeds color and background into the component tokens', () => {
    const { container } = render(<ListGroup items={rows} color="#fff" background="#abc" />);
    const root = container.querySelector('.fkc-list-group') as HTMLElement;
    expect(root.style.getPropertyValue('--fkc-list-group-fg')).toBe('#fff');
    expect(root.style.getPropertyValue('--fkc-list-group-bg')).toBe('#abc');
  });
});
