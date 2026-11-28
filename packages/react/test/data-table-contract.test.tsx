/**
 * Customization contract — DataTable family.
 * The public DataTable maps every part; the engine and the column menu own the DOM.
 */
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ForgeKCProvider, DataTable } from '../src';
import { DataTableEngine } from '../src/DataTableEngine';
import {
  DataTableColumnMenu,
  type DataTableColumnMenuProps
} from '../src/DataTableColumnMenu';

afterEach(cleanup);

type Row = { id: string; name: string };
const rows: Row[] = [
  { id: 'a', name: 'Ada' },
  { id: 'b', name: 'Bob' }
];
const columns = [{ id: 'name', header: 'Name', cell: (row: Row) => row.name }];
const table = { columns, rows, getRowId: (row: Row) => row.id };
const publicTable = { columns, data: rows, getRowId: (row: Row) => row.id };

const menuTexts = {
  columns: 'Columns',
  moveLeft: 'Move {name} left',
  moveRight: 'Move {name} right',
  filter: 'Filter {name}'
};
const menuProps = {
  columns,
  hidden: [],
  reorder: true,
  hide: false,
  texts: menuTexts,
  onVisibilityChange: () => {},
  onMove: () => {}
};

const openMenu = () => fireEvent.click(screen.getByRole('button', { name: 'Columns' }));

describe('DataTable — customization contract', () => {
  it('applies a provider default and lets a prop override it', () => {
    const config = { components: { defaults: { DataTable: { view: 'cards' } } } };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <DataTable {...publicTable} />
      </ForgeKCProvider>
    );
    const root = document.querySelector('.fkc-data-table') as HTMLElement;
    expect(root.getAttribute('data-fkc-view')).toBe('cards');
    expect(root.querySelector('.fkc-data-table__cards-wrap')).toBeTruthy();
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <DataTable {...publicTable} view="table" />
      </ForgeKCProvider>
    );
    expect(
      (document.querySelector('.fkc-data-table') as HTMLElement).getAttribute('data-fkc-view')
    ).toBe('table');
  });

  it('puts classNames.<part> on the matching part', () => {
    render(<DataTable {...publicTable} classNames={{ header: 'my-header' }} />);
    expect(document.querySelector('thead th')!.className).toContain('my-header');
  });

  it('unstyled removes fkc-* classes but keeps data attributes and ARIA', () => {
    render(<DataTable {...publicTable} unstyled className="app-table" />);
    const root = document.querySelector('.app-table') as HTMLElement;
    expect(root.className).not.toContain('fkc-data-table');
    expect(root.getAttribute('data-fkc-layout')).toBeTruthy();
    expect(root.querySelector('[role="region"]')).toBeTruthy();
    expect(document.querySelector('thead th')!.className).not.toContain('fkc-data-table');
  });

  it('puts style on the root', () => {
    render(<DataTable {...publicTable} style={{ marginTop: 12 }} />);
    const root = document.querySelector('.fkc-data-table') as HTMLElement;
    expect(root.style.marginTop).toBe('12px');
  });

  it('feeds color and background into the colour tokens', () => {
    render(<DataTable {...publicTable} color="--brand-ink" background="#0b5fff" />);
    const root = document.querySelector('.fkc-data-table') as HTMLElement;
    expect(root.style.getPropertyValue('--fkc-data-table-fg')).toBe('var(--brand-ink)');
    expect(root.style.getPropertyValue('--fkc-data-table-bg')).toBe('#0b5fff');
  });
});

describe('DataTableEngine — customization contract', () => {
  it('applies a provider default', () => {
    render(
      <ForgeKCProvider config={{ components: { defaults: { DataTableEngine: { view: 'cards' } } } }}>
        <DataTableEngine {...table} />
      </ForgeKCProvider>
    );
    expect(
      (document.querySelector('.fkc-data-table') as HTMLElement).getAttribute('data-fkc-view')
    ).toBe('cards');
  });

  it('puts classNames.<part> on the matching part', () => {
    render(<DataTableEngine {...table} classNames={{ cell: 'my-cell' }} />);
    expect(document.querySelector('tbody td')!.className).toContain('my-cell');
  });

  it('unstyled removes the base class but keeps data attributes and ARIA', () => {
    render(<DataTableEngine {...table} unstyled />);
    const root = document.querySelector('[data-fkc-layout]') as HTMLElement;
    expect(root.className).not.toContain('fkc-data-table');
    expect(root.getAttribute('data-fkc-view')).toBe('auto');
    expect(root.querySelector('[role="region"]')).toBeTruthy();
  });

  it('puts style on the root', () => {
    render(<DataTableEngine {...table} style={{ marginTop: 12 }} />);
    expect((document.querySelector('.fkc-data-table') as HTMLElement).style.marginTop).toBe('12px');
  });
});

describe('DataTableColumnMenu — customization contract', () => {
  it('applies a provider default', () => {
    render(
      <ForgeKCProvider
        config={{ components: { defaults: { DataTableColumnMenu: { hide: true } } } }}
      >
        <DataTableColumnMenu
          {...(menuProps as unknown as DataTableColumnMenuProps<Row>)}
          hide={undefined as unknown as boolean}
        />
      </ForgeKCProvider>
    );
    openMenu();
    expect(screen.getByRole('checkbox')).toBeTruthy();
  });

  it('puts classNames.<part> on the matching part', () => {
    render(<DataTableColumnMenu {...menuProps} classNames={{ 'column-menu': 'my-menu' }} />);
    openMenu();
    expect(document.querySelector('.fkc-data-table__column-menu')!.className).toContain('my-menu');
  });

  it('unstyled removes the base class but keeps ARIA', () => {
    render(<DataTableColumnMenu {...menuProps} unstyled />);
    openMenu();
    const list = document.querySelector('ul') as HTMLElement;
    expect(list.className).not.toContain('fkc-data-table');
    expect(screen.getAllByRole('button').some((b) => b.getAttribute('aria-label'))).toBe(true);
  });

  it('puts style on the root', () => {
    render(<DataTableColumnMenu {...menuProps} style={{ marginTop: 12 }} />);
    openMenu();
    expect((document.querySelector('.fkc-data-table__column-menu') as HTMLElement).style.marginTop).toBe(
      '12px'
    );
  });
});
