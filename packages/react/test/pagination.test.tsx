/**
 * Spec tests — Pagination (spec/components/Pagination.md)
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, cleanup, fireEvent, screen } from '@testing-library/react';
import { ForgeKCProvider, Pagination } from '../src';

afterEach(cleanup);

const page = (name: string) => screen.getByRole('button', { name });

describe('Pagination (spec sections 2-4)', () => {
  it('windows the list with siblings and boundaries and marks ellipses decorative', () => {
    const { container } = render(<Pagination total={100} pageSize={10} page={5} />);
    // boundaries(1): 1 … 4 5 6 … 10
    const labels = [...container.querySelectorAll('.fkc-pagination__page')].map(
      (b) => b.textContent
    );
    expect(labels).toEqual(['1', '4', '5', '6', '10']);
    expect(container.querySelectorAll('.fkc-pagination__ellipsis')).toHaveLength(2);
    expect(
      container.querySelector('.fkc-pagination__ellipsis')!.getAttribute('aria-hidden')
    ).toBe('true');
    const current = page('Page 5 of 10');
    expect(current.getAttribute('aria-current')).toBe('page');
    expect(container.querySelector('[data-fkc-current]')!.getAttribute('data-fkc-current')).toBe('5');
  });

  it('page buttons are named "Page X of Y" from the message keys', () => {
    render(<Pagination total={100} pageSize={10} page={1} />);
    expect(page('Page 1 of 10')).toBeTruthy();
    expect(page('Page 2 of 10')).toBeTruthy(); // inside the window
  });

  it('prev/next are disabled at the bounds and never call onChange there', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <Pagination total={30} pageSize={10} page={1} onChange={onChange} />
    );
    const prev = screen.getByRole('button', { name: 'Previous' }) as HTMLButtonElement;
    expect(prev.disabled).toBe(true);
    fireEvent.click(prev);
    expect(onChange).not.toHaveBeenCalled();
    const next = screen.getByRole('button', { name: 'Next' });
    expect((next as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(next);
    expect(onChange).toHaveBeenCalledWith(2);

    rerender(<Pagination total={30} pageSize={10} page={3} onChange={onChange} />);
    expect((screen.getByRole('button', { name: 'Next' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('clamps an out-of-range page into 1..pages', () => {
    const { container } = render(<Pagination total={25} pageSize={10} page={99} />);
    const labels = [...container.querySelectorAll('.fkc-pagination__page')].map(
      (b) => b.textContent
    );
    expect(labels).toContain('3');
    expect(container.querySelector('[data-fkc-current]')!.getAttribute('data-fkc-current')).toBe('3');
  });

  it('shows a single hidden page instead of an ellipsis', () => {
    const { container } = render(<Pagination total={40} pageSize={10} page={1} />);
    const labels = [...container.querySelectorAll('.fkc-pagination__page')].map(
      (b) => b.textContent
    );
    expect(labels).toEqual(['1', '2', '3', '4']);
    expect(container.querySelectorAll('.fkc-pagination__ellipsis')).toHaveLength(0);
  });

  it('does not propagate NaN into the page count', () => {
    const { container } = render(<Pagination total={Number.NaN} pageSize={10} />);
    expect(container.textContent).not.toContain('NaN');
    expect(container.querySelector('.fkc-pagination__status')!.textContent).toBe('Page 1 of 1');
  });

  it('clamps an uncontrolled defaultPage to the last page', () => {
    const { container } = render(<Pagination total={25} pageSize={10} defaultPage={99} />);
    expect(container.querySelector('[data-fkc-current]')!.getAttribute('data-fkc-current')).toBe('3');
  });

  it('a live region announces the page and updates with it', () => {
    const { container, rerender } = render(<Pagination total={100} pageSize={10} page={2} />);
    const status = container.querySelector('.fkc-pagination__status')!;
    expect(status.getAttribute('aria-live')).toBe('polite');
    expect(status.textContent).toBe('Page 2 of 10');
    rerender(<Pagination total={100} pageSize={10} page={3} />);
    expect(container.querySelector('.fkc-pagination__status')!.textContent).toBe('Page 3 of 10');
  });

  it('showTotal renders the total key; pageSize select reports the size', () => {
    const onPageSizeChange = vi.fn();
    const { container } = render(
      <Pagination
        total={120}
        pageSize={20}
        page={1}
        showTotal
        pageSizeOptions={[20, 50]}
        onPageSizeChange={onPageSizeChange}
      />
    );
    expect(container.querySelector('.fkc-pagination__total')!.textContent).toBe('Total: 120');
    const select = screen.getByRole('combobox', { name: 'Rows per page' }); // axe select-name
    expect(select.querySelector('.fkc-select__value')!.textContent).toBe('20');
    fireEvent.click(select);
    fireEvent.click(screen.getByRole('option', { name: '50' }));
    expect(onPageSizeChange).toHaveBeenCalledWith(50);
  });

  it('shows a pageSize missing from the options and reports the chosen size', () => {
    const onPageSizeChange = vi.fn();
    render(
      <Pagination
        total={100}
        pageSize={15}
        page={1}
        pageSizeOptions={[10, 20]}
        onPageSizeChange={onPageSizeChange}
      />
    );
    const select = screen.getByRole('combobox', { name: 'Rows per page' });
    expect(select.querySelector('.fkc-select__value')!.textContent).toBe('15');
    fireEvent.click(select);
    fireEvent.click(screen.getByRole('option', { name: '20' }));
    expect(onPageSizeChange).toHaveBeenCalledWith(20);
  });

  it('the compact prop mirrors to data-fkc-compact', () => {
    const { container } = render(<Pagination total={50} page={1} compact />);
    expect(container.querySelector('.fkc-pagination')!.getAttribute('data-fkc-compact')).toBe('');
    cleanup();
    const { container: plain } = render(<Pagination total={50} page={1} />);
    expect(plain.querySelector('.fkc-pagination')!.hasAttribute('data-fkc-compact')).toBe(false);
  });

  it('nav label defaults to Pagination and can be overridden; texts come from context', () => {
    const { container } = render(<Pagination total={10} page={1} />);
    expect(container.querySelector('nav')!.getAttribute('aria-label')).toBe('Pagination');
    cleanup();

    render(
      <ForgeKCProvider texts={{ 'pagination.prev': 'Anterior', 'pagination.next': 'Seguinte' }}>
        <Pagination total={10} page={1} label="Rows" />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Seguinte' })).toBeTruthy();
    expect(document.querySelector('nav')!.getAttribute('aria-label')).toBe('Rows');
  });
});

describe('Pagination with an unknown total (hasNext)', () => {
  it('shows Previous, the current page and Next, and no total', () => {
    const { container } = render(<Pagination total={0} page={3} hasNext showTotal />);
    expect(container.querySelector('.fkc-pagination__status')!.textContent).toBe('Page 3');
    expect(container.querySelectorAll('.fkc-pagination__page')).toHaveLength(1);
    expect(container.querySelector('.fkc-pagination__total')).toBeNull();
    expect((screen.getByRole('button', { name: 'Next' }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('disables Next on the last page and reports the next page otherwise', () => {
    const onChange = vi.fn();
    const { rerender } = render(<Pagination total={0} page={2} hasNext onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onChange).toHaveBeenCalledWith(3);
    rerender(<Pagination total={0} page={2} hasNext={false} onChange={onChange} />);
    expect((screen.getByRole('button', { name: 'Next' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
    expect(onChange).toHaveBeenLastCalledWith(1);
  });
});

describe('Pagination — audit fixes', () => {
  it('a zero page size never renders an Infinity page and the chevrons mirror in RTL', () => {
    const { container } = render(<Pagination total={50} pageSize={0} page={1} />);
    expect(container.textContent).not.toContain('Infinity');
    expect(container.querySelectorAll('.fkc-icon--directional').length).toBe(2);
  });
});

describe('Pagination — customization contract', () => {
  it('applies compact from the provider defaults, and a prop overrides it', () => {
    const config = { components: { defaults: { Pagination: { compact: true } } } };
    const { container, unmount } = render(
      <ForgeKCProvider config={config}>
        <Pagination total={50} page={1} />
      </ForgeKCProvider>
    );
    expect(container.querySelector('.fkc-pagination')!.getAttribute('data-fkc-compact')).toBe('');
    unmount();

    const { container: second } = render(
      <ForgeKCProvider config={config}>
        <Pagination total={50} page={1} compact={false} />
      </ForgeKCProvider>
    );
    expect(second.querySelector('.fkc-pagination')!.hasAttribute('data-fkc-compact')).toBe(false);
  });

  it('puts classNames.list and styles.list on the page list', () => {
    const { container } = render(
      <Pagination
        total={50}
        page={1}
        classNames={{ list: 'list-class' }}
        styles={{ list: { gap: 2 } }}
      />
    );
    const list = container.querySelector('.fkc-pagination__list') as HTMLElement;
    expect(list.className).toBe('fkc-pagination__list list-class');
    expect(list.style.gap).toBe('2px');
  });

  it('unstyled removes the fkc-pagination classes but keeps data attributes and ARIA', () => {
    const { container } = render(
      <Pagination unstyled className="app-pager" total={50} page={1} />
    );
    const nav = container.querySelector('nav') as HTMLElement;
    expect(nav.className).toBe('app-pager');
    expect(nav.getAttribute('aria-label')).toBe('Pagination');
    expect(nav.getAttribute('data-fkc-current')).toBe('1');
    expect(container.querySelector('.fkc-pagination')).toBeNull();
    expect(container.querySelector('.fkc-pagination__page')).toBeNull();
  });

  it('puts style on the root nav and forwards root HTML attributes', () => {
    const { container } = render(
      <Pagination total={50} page={1} style={{ marginTop: 4 }} id="pager" data-testid="pager" />
    );
    const nav = container.querySelector('nav') as HTMLElement;
    expect(nav.style.marginTop).toBe('4px');
    expect(nav.id).toBe('pager');
    expect(nav.getAttribute('data-testid')).toBe('pager');
  });
});
