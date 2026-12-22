/**
 * Spec tests — VirtualList (spec/components/VirtualList.md; contract: src/VirtualList/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { KeyboardEvent } from 'react';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { FilterBar, ForgeKCProvider, VirtualList } from '../src';

const css = readFileSync(
  path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'virtual-list.css'),
  'utf8'
);

afterEach(cleanup);

const items = Array.from({ length: 1000 }, (_, index) => index);
const baseProps = {
  items,
  getKey: (item: unknown) => String(item),
  renderItem: (item: unknown) => `Item ${String(item)}`
};

describe('VirtualList — window and attributes', () => {
  it('role list with the accessible name, spacers and only window plus overscan rows', () => {
    render(<VirtualList {...baseProps} label="Numbers" itemHeight={40} height={320} overscan={6} />);
    const list = screen.getByRole('listbox', { name: 'Numbers' });
    expect(list.className).toContain('fkc-virtual-list');
    expect(list.getAttribute('tabindex')).toBe('0');

    const rows = screen.getAllByRole('option');
    // jsdom reports clientHeight 0: the hook falls back to 10 rows plus 6 overscan.
    expect(rows.length).toBe(16);
    expect(rows.length).toBeLessThan(items.length);
    expect(document.querySelectorAll('.fkc-virtual-list__spacer').length).toBe(2);

    expect(rows[0]!.getAttribute('aria-setsize')).toBe('1000');
    expect(rows[0]!.getAttribute('aria-posinset')).toBe('1');
    expect(rows[15]!.getAttribute('aria-posinset')).toBe('16');
  });

  it('uses the registry text when no label is given', () => {
    render(<VirtualList {...baseProps} />);
    expect(screen.getByRole('listbox', { name: 'List' })).toBeTruthy();
  });

  it('marks exactly one option as selected while moving with the keyboard', () => {
    render(<VirtualList {...baseProps} />);
    const list = screen.getByRole('listbox');
    fireEvent.keyDown(list, { key: 'ArrowDown' });

    const selected = screen
      .getAllByRole('option')
      .filter((option) => option.getAttribute('aria-selected') === 'true');
    expect(selected).toHaveLength(1);
    expect(list.getAttribute('aria-activedescendant')).toBe(selected[0]!.id);
  });

  it('scroll moves the window (useVirtualWindow)', () => {
    render(<VirtualList {...baseProps} itemHeight={40} height={320} overscan={6} />);
    const list = screen.getByRole('listbox');
    Object.defineProperty(list, 'clientHeight', { configurable: true, value: 120 });
    list.scrollTop = 400;
    fireEvent.scroll(list);

    const rows = screen.getAllByRole('option');
    expect(rows[0]!.textContent).toBe('Item 4');
    expect(rows.length).toBe(15);
  });

  it('calls the caller onScroll and still moves the window', () => {
    const onScroll = vi.fn();
    render(<VirtualList {...baseProps} itemHeight={40} height={320} overscan={6} onScroll={onScroll} />);
    const list = screen.getByRole('listbox');
    Object.defineProperty(list, 'clientHeight', { configurable: true, value: 120 });
    list.scrollTop = 400;
    fireEvent.scroll(list);

    expect(onScroll).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole('option')[0]!.textContent).toBe('Item 4');
  });
});

describe('VirtualList — keyboard navigation', () => {
  const smallItems = Array.from({ length: 100 }, (_, index) => index);
  const props = {
    items: smallItems,
    getKey: (item: unknown) => String(item),
    renderItem: (item: unknown) => `Item ${String(item)}`,
    label: 'Numbers',
    itemHeight: 40,
    height: 320
  };

  it('ArrowDown/ArrowUp move the active row and aria-activedescendant', () => {
    const onActiveChange = vi.fn();
    render(<VirtualList {...props} onActiveChange={onActiveChange} />);
    const list = screen.getByRole('listbox');

    fireEvent.keyDown(list, { key: 'ArrowDown' });
    let active = document.querySelector('.fkc-virtual-list__item[data-fkc-active]')!;
    expect(active.textContent).toBe('Item 1');
    expect(list.getAttribute('aria-activedescendant')).toBe(active.id);
    expect(onActiveChange).toHaveBeenLastCalledWith(1);

    fireEvent.keyDown(list, { key: 'ArrowUp' });
    active = document.querySelector('.fkc-virtual-list__item[data-fkc-active]')!;
    expect(active.textContent).toBe('Item 0');
  });

  it('PageUp/PageDown move by a page', () => {
    render(<VirtualList {...props} />);
    const list = screen.getByRole('listbox');

    fireEvent.keyDown(list, { key: 'PageDown' });
    expect(document.querySelector('[data-fkc-active]')!.textContent).toBe('Item 8');

    fireEvent.keyDown(list, { key: 'PageUp' });
    expect(document.querySelector('[data-fkc-active]')!.textContent).toBe('Item 0');
  });

  it('Home/End jump to the first and last rows and scroll them into view', () => {
    render(<VirtualList {...props} />);
    const list = screen.getByRole('listbox');

    fireEvent.keyDown(list, { key: 'End' });
    expect(list.getAttribute('aria-activedescendant')).toMatch(/-row-99$/);
    expect(list.scrollTop).toBeGreaterThan(0);
    expect(document.querySelector('[data-fkc-active]')!.textContent).toBe('Item 99');

    fireEvent.keyDown(list, { key: 'Home' });
    expect(list.getAttribute('aria-activedescendant')).toMatch(/-row-0$/);
    expect(document.querySelector('[data-fkc-active]')!.textContent).toBe('Item 0');
  });

  it('calls the caller onKeyDown before running the internal navigation', () => {
    const onKeyDown = vi.fn();
    const onActiveChange = vi.fn();
    render(<VirtualList {...props} onKeyDown={onKeyDown} onActiveChange={onActiveChange} />);
    const list = screen.getByRole('listbox');

    fireEvent.keyDown(list, { key: 'ArrowDown' });
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(onActiveChange).toHaveBeenLastCalledWith(1);
  });

  it('skips internal navigation when the caller onKeyDown prevents the default', () => {
    const onKeyDown = vi.fn((event: KeyboardEvent<HTMLDivElement>) => event.preventDefault());
    const onActiveChange = vi.fn();
    render(<VirtualList {...props} onKeyDown={onKeyDown} onActiveChange={onActiveChange} />);
    const list = screen.getByRole('listbox');

    fireEvent.keyDown(list, { key: 'ArrowDown' });
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(onActiveChange).not.toHaveBeenCalled();
    expect(document.querySelector('[data-fkc-active]')!.textContent).toBe('Item 0');
  });
});

describe('VirtualList — items changes', () => {
  it('keeps the scroll position clamped when items shrink', () => {
    const { rerender } = render(
      <VirtualList {...baseProps} itemHeight={40} height={320} />
    );
    const list = screen.getByRole('listbox');
    list.scrollTop = 3000;
    fireEvent.scroll(list);

    rerender(
      <VirtualList
        items={[0, 1, 2]}
        getKey={(item: unknown) => String(item)}
        renderItem={(item: unknown) => `Item ${String(item)}`}
        itemHeight={40}
        height={320}
      />
    );

    expect(list.scrollTop).toBe(0);
  });

  it('an empty list renders no rows but keeps the label', () => {
    render(
      <VirtualList items={[]} getKey={() => ''} renderItem={() => null} label="Nothing here" />
    );
    expect(screen.getByRole('listbox', { name: 'Nothing here' })).toBeTruthy();
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
    expect(document.querySelectorAll('.fkc-virtual-list__spacer')).toHaveLength(0);
  });

  it('keeps the inline-size cap in the stylesheet instead of forcing an inline maxWidth', () => {
    render(<VirtualList {...baseProps} />);
    const list = screen.getByRole('listbox');
    expect(list.style.maxWidth).toBe('');
    expect(css).toContain('max-inline-size: 100%');
  });
});

describe('VirtualList — caller styles', () => {
  it('applies height as blockSize when the caller did not set one', () => {
    render(<VirtualList {...baseProps} height={320} />);
    expect(screen.getByRole('listbox').style.blockSize).toBe('320px');
  });

  it('does not override a caller blockSize or height', () => {
    const { rerender } = render(
      <VirtualList {...baseProps} height={320} style={{ blockSize: 500, maxWidth: '600px' }} />
    );
    const list = screen.getByRole('listbox');
    expect(list.style.blockSize).toBe('500px');
    expect(list.style.maxWidth).toBe('600px');

    rerender(<VirtualList {...baseProps} height={320} style={{ height: 480 }} />);
    expect(list.style.blockSize).toBe('');
    expect(list.style.height).toBe('480px');
  });
});

describe('VirtualList — tall rows', () => {
  it('warns once in development when a rendered row is taller than itemHeight', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { rerender } = render(<VirtualList {...baseProps} itemHeight={40} height={320} />);
    const row = screen.getAllByRole('option')[0]!;
    Object.defineProperty(row, 'scrollHeight', { configurable: true, value: 64 });

    rerender(<VirtualList {...baseProps} itemHeight={40} height={360} />);
    expect(warn.mock.calls.flat().join(' ')).toContain(
      '[ForgeKC] <VirtualList> row taller than itemHeight (64px > 40px); raise itemHeight.'
    );

    rerender(<VirtualList {...baseProps} itemHeight={40} height={400} />);
    const tallRowWarnings = warn.mock.calls.filter((call) =>
      String(call[0]).includes('row taller than itemHeight')
    );
    expect(tallRowWarnings).toHaveLength(1);
  });
});

describe('VirtualList — audit fixes', () => {
  it('an itemHeight of 0 does not divide by zero and still renders rows', () => {
    const { container } = render(<VirtualList {...baseProps} itemHeight={0} />);
    expect(container.querySelectorAll('[role="listitem"], [role="option"]').length).toBeGreaterThan(0);
  });
});

describe('VirtualList — filterBar', () => {
  const people = [
    { id: 'ana', name: 'Ana' },
    { id: 'bruno', name: 'Bruno' },
    { id: 'carla', name: 'Carla' }
  ];
  const personFields = [
    {
      id: 'name',
      label: 'Name',
      type: 'text' as const,
      get: (item: unknown) => (item as { name: string }).name
    }
  ];
  const personProps = {
    items: people,
    getKey: (item: unknown) => (item as { id: string }).id,
    renderItem: (item: unknown) => `Person ${(item as { name: string }).name}`
  };

  it('renders the composed filter bar with the result count', () => {
    render(
      <VirtualList
        {...personProps}
        label="People"
        filterBar={<FilterBar fields={personFields} />}
      />
    );
    expect(screen.getByRole('group', { name: 'Fields' })).toBeTruthy();
    expect(screen.getByText('3 results')).toBeTruthy();
  });

  it('filters items and keeps the virtual window sizes in sync', () => {
    render(
      <VirtualList
        {...personProps}
        label="People"
        filterBar={<FilterBar fields={personFields} />}
        filters={{
          search: '',
          filters: [{ field: 'name', operator: 'contains', value: 'Brun' }]
        }}
      />
    );
    expect(screen.getByText('Person Bruno')).toBeTruthy();
    expect(screen.queryByText('Person Ana')).toBeNull();
    expect(screen.getAllByRole('option')[0]!.getAttribute('aria-setsize')).toBe('1');
    expect(screen.getByText('1 results')).toBeTruthy();
  });

  it('calls onFiltersChange when a quick filter is chosen', () => {
    const onFiltersChange = vi.fn();
    render(
      <VirtualList
        {...personProps}
        label="People"
        filterBar={
          <FilterBar
            fields={personFields}
            quickFilters={[
              {
                label: 'Ana only',
                state: {
                  search: '',
                  filters: [{ field: 'name', operator: 'contains', value: 'Ana' }]
                }
              }
            ]}
          />
        }
        onFiltersChange={onFiltersChange}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Ana only' }));
    expect(onFiltersChange).toHaveBeenCalledWith({
      search: '',
      filters: [{ field: 'name', operator: 'contains', value: 'Ana' }]
    });
    expect(screen.queryByText('Person Bruno')).toBeNull();
  });
});

describe('VirtualList — customization contract', () => {
  it('a provider default fills an undefined prop', () => {
    render(
      <ForgeKCProvider config={{ components: { defaults: { VirtualList: { label: 'From config' } } } }}>
        <VirtualList {...baseProps} />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('listbox', { name: 'From config' })).toBeTruthy();
  });

  it('classNames.item lands on the rows and style lands on the root', () => {
    render(<VirtualList {...baseProps} classNames={{ item: 'my-row' }} style={{ marginTop: 4 }} />);
    const list = screen.getByRole('listbox') as HTMLElement;
    expect(list.style.marginTop).toBe('4px');
    expect(list.querySelectorAll('[role="option"]')[0]!.className).toContain('my-row');
  });

  it('unstyled drops the base classes but keeps ARIA', () => {
    render(<VirtualList {...baseProps} unstyled className="app-list" />);
    const list = screen.getByRole('listbox');
    expect(list.className).toBe('app-list');
    expect(list.getAttribute('aria-label')).toBeTruthy();
    expect(list.querySelectorAll('.fkc-virtual-list__item').length).toBe(0);
  });
});
