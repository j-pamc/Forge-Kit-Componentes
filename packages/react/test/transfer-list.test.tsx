/**
 * Spec tests — TransferList (spec/components/TransferList.md; contract: src/TransferList/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within, waitFor } from '@testing-library/react';
import { ForgeKCProvider, TransferList } from '../src';

afterEach(cleanup);

const items = [
  { id: 'ada', label: 'Ada' },
  { id: 'alan', label: 'Alan' },
  { id: 'grace', label: 'Grace' },
  { id: 'linus', label: 'Linus' }
];

const availableList = () => screen.getByRole('listbox', { name: 'Available' });
const chosenList = () => screen.getByRole('listbox', { name: 'Chosen' });
const option = (list: HTMLElement, name: string) => within(list).getByRole('option', { name });

describe('TransferList — structure (behaviour 1)', () => {
  it('renders a named group, two multiselectable listboxes and four named buttons', () => {
    render(<TransferList label="Team" items={items} defaultValue={['ada']} />);

    const group = screen.getByRole('group', { name: 'Team' });
    expect(group.tagName).toBe('DIV');
    expect(group.className).toContain('fkc-transfer-list');

    const listboxes = screen.getAllByRole('listbox');
    expect(listboxes).toHaveLength(2);
    expect(listboxes[0]!.getAttribute('aria-multiselectable')).toBe('true');
    expect(listboxes[1]!.getAttribute('aria-multiselectable')).toBe('true');
    expect(availableList().getAttribute('aria-labelledby')).toBeTruthy();
    expect(chosenList().getAttribute('aria-labelledby')).toBeTruthy();

    expect(screen.getByRole('button', { name: 'Move selected to chosen' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Move selected to available' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Move all to chosen' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Move all to available' })).toBeTruthy();
  });

  it('disables each button when it has nothing to move', () => {
    render(<TransferList label="Team" items={items} defaultValue={['ada']} />);

    const selectedRight = screen.getByRole('button', {
      name: 'Move selected to chosen'
    }) as HTMLButtonElement;
    const selectedLeft = screen.getByRole('button', {
      name: 'Move selected to available'
    }) as HTMLButtonElement;
    const allRight = screen.getByRole('button', { name: 'Move all to chosen' }) as HTMLButtonElement;
    const allLeft = screen.getByRole('button', {
      name: 'Move all to available'
    }) as HTMLButtonElement;

    expect(selectedRight.disabled).toBe(true);
    expect(selectedLeft.disabled).toBe(true);
    expect(allRight.disabled).toBe(false);
    expect(allLeft.disabled).toBe(false);
  });

  it('all four buttons are disabled when there is nothing to move', () => {
    render(<TransferList label="Team" items={[]} />);
    for (const button of screen.getAllByRole('button')) {
      expect((button as HTMLButtonElement).disabled).toBe(true);
    }
  });

  it('reflects the size token in the data attribute', () => {
    render(<TransferList label="Team" items={items} size="sm" />);
    expect(screen.getByRole('group').getAttribute('data-fkc-size')).toBe('sm');
  });

  it('takes the button and search names from texts', () => {
    render(
      <TransferList
        label="Team"
        items={items}
        searchable
        texts={{
          moveRight: 'Add',
          moveLeft: 'Remove',
          moveAllRight: 'Add all',
          moveAllLeft: 'Remove all',
          search: 'Find'
        }}
      />
    );

    expect(screen.getByRole('button', { name: 'Add' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Remove' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Add all' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Remove all' })).toBeTruthy();
    expect(screen.getByRole('searchbox', { name: 'Find Available' })).toBeTruthy();
    expect(screen.getByRole('searchbox', { name: 'Find Chosen' })).toBeTruthy();
  });
});

describe('TransferList — ARIA validity', () => {
  it('required lives on the chosen listbox, not on the group, and options hold no focusable control', () => {
    render(<TransferList label="Team" items={items} defaultValue={['ada']} required />);
    const group = screen.getByRole('group', { name: 'Team' });
    expect(group.hasAttribute('aria-required')).toBe(false);
    const listboxes = screen.getAllByRole('listbox');
    expect(listboxes.map((box) => box.getAttribute('aria-required'))).toEqual([null, 'true']);
    for (const option of screen.getAllByRole('option')) {
      const mark = option.querySelector('.fkc-transfer-list__option-mark') as HTMLElement;
      expect(mark.getAttribute('aria-hidden')).toBe('true');
      expect(mark.hasAttribute('inert')).toBe(true);
    }
  });
});

describe('TransferList — selection and keyboard (behaviour 2)', () => {
  it('selects with click and toggles with Ctrl or Meta plus click', () => {
    render(<TransferList label="Team" items={items} />);

    const ada = option(availableList(), 'Ada');
    const alan = option(availableList(), 'Alan');
    const grace = option(availableList(), 'Grace');

    fireEvent.click(ada);
    expect(ada.getAttribute('aria-selected')).toBe('true');

    fireEvent.click(alan, { ctrlKey: true });
    expect(alan.getAttribute('aria-selected')).toBe('true');
    expect(ada.getAttribute('aria-selected')).toBe('true');

    fireEvent.click(ada, { metaKey: true });
    expect(ada.getAttribute('aria-selected')).toBe('false');
    expect(alan.getAttribute('aria-selected')).toBe('true');

    fireEvent.click(grace);
    expect(grace.getAttribute('aria-selected')).toBe('true');
    expect(alan.getAttribute('aria-selected')).toBe('false');
  });

  it('selects a contiguous range with Shift plus click', () => {
    render(<TransferList label="Team" items={items} />);

    fireEvent.click(option(availableList(), 'Ada'));
    fireEvent.click(option(availableList(), 'Grace'), { shiftKey: true });

    const selected = within(availableList())
      .getAllByRole('option')
      .filter((element) => element.getAttribute('aria-selected') === 'true')
      .map((element) => element.textContent);
    expect(selected).toEqual(['Ada', 'Alan', 'Grace']);
  });

  it('toggles the focused option with Space', () => {
    render(<TransferList label="Team" items={items} />);
    const ada = option(availableList(), 'Ada');
    ada.focus();

    fireEvent.keyDown(ada, { key: ' ' });
    expect(ada.getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(ada, { key: ' ' });
    expect(ada.getAttribute('aria-selected')).toBe('false');
  });

  it('moves the active option with ArrowDown and ArrowUp', () => {
    render(<TransferList label="Team" items={items} />);
    const ada = option(availableList(), 'Ada');
    ada.focus();

    fireEvent.keyDown(ada, { key: 'ArrowDown' });
    expect((document.activeElement as HTMLElement).textContent).toBe('Alan');

    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'ArrowDown' });
    expect((document.activeElement as HTMLElement).textContent).toBe('Grace');

    fireEvent.keyDown(document.activeElement as HTMLElement, { key: 'ArrowUp' });
    expect((document.activeElement as HTMLElement).textContent).toBe('Alan');
  });

  it('moves the focused option to the other list with Enter', () => {
    const onChange = vi.fn();
    render(<TransferList label="Team" items={items} onChange={onChange} />);
    const alan = option(availableList(), 'Alan');
    alan.focus();

    fireEvent.keyDown(alan, { key: 'Enter' });

    expect(onChange).toHaveBeenCalledWith(['alan']);
    expect(within(availableList()).queryByRole('option', { name: 'Alan' })).toBeNull();
    expect(option(chosenList(), 'Alan')).toBeTruthy();
  });

  it('ignores clicks and Space on a disabled option', () => {
    render(
      <TransferList
        label="Team"
        items={[
          { id: 'ada', label: 'Ada', disabled: true },
          { id: 'alan', label: 'Alan' }
        ]}
      />
    );
    const ada = option(availableList(), 'Ada');

    fireEvent.click(ada);
    expect(ada.getAttribute('aria-selected')).toBe('false');

    ada.focus();
    fireEvent.keyDown(ada, { key: ' ' });
    expect(ada.getAttribute('aria-selected')).toBe('false');
  });
});

describe('TransferList — moves and announcement (behaviour 3)', () => {
  it('moves selected options with the buttons and announces the count politely', () => {
    const onChange = vi.fn();
    render(<TransferList label="Team" items={items} defaultValue={['ada']} onChange={onChange} />);

    const live = screen.getByRole('status');
    expect(live.getAttribute('aria-live')).toBe('polite');

    fireEvent.click(option(availableList(), 'Alan'));
    fireEvent.click(screen.getByRole('button', { name: 'Move selected to chosen' }));

    expect(onChange).toHaveBeenLastCalledWith(['ada', 'alan']);
    expect(live.textContent).toBe('1 moved to chosen');
    expect(
      within(chosenList())
        .getAllByRole('option')
        .map((element) => element.textContent)
    ).toEqual(['Ada', 'Alan']);

    fireEvent.click(option(chosenList(), 'Ada'));
    fireEvent.click(screen.getByRole('button', { name: 'Move selected to available' }));

    expect(onChange).toHaveBeenLastCalledWith(['alan']);
    expect(live.textContent).toBe('1 moved to available');
  });

  it('does not move a selection hidden by the filter', () => {
    const onChange = vi.fn();
    render(<TransferList label="Team" items={items} searchable onChange={onChange} />);

    fireEvent.click(option(availableList(), 'Alan'));
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search Available' }), {
      target: { value: 'gr' }
    });
    fireEvent.click(screen.getByRole('button', { name: 'Move selected to chosen' }));

    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps focus in the pane after the moved option unmounts', async () => {
    render(<TransferList label="Team" items={items} />);
    const alan = option(availableList(), 'Alan');
    alan.focus();

    fireEvent.keyDown(alan, { key: 'Enter' });

    await waitFor(() => expect(document.activeElement).toBe(availableList()));
  });

  it('moves all movable options and skips disabled items', () => {
    const onChange = vi.fn();
    render(
      <TransferList
        label="Team"
        items={[
          { id: 'ada', label: 'Ada' },
          { id: 'alan', label: 'Alan', disabled: true },
          { id: 'grace', label: 'Grace' }
        ]}
        onChange={onChange}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Move all to chosen' }));

    expect(onChange).toHaveBeenCalledWith(['ada', 'grace']);
    expect(screen.getByRole('status').textContent).toBe('2 moved to chosen');
    expect(within(availableList()).queryByRole('option', { name: 'Ada' })).toBeNull();
    expect(option(availableList(), 'Alan')).toBeTruthy();
    expect(option(chosenList(), 'Grace')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Move all to chosen' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('moves all chosen options back to the available list', () => {
    const onChange = vi.fn();
    render(
      <TransferList
        label="Team"
        items={items}
        defaultValue={['ada', 'alan']}
        onChange={onChange}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Move all to available' }));

    expect(onChange).toHaveBeenLastCalledWith([]);
    expect(screen.getByRole('status').textContent).toBe('2 moved to available');
    expect(within(chosenList()).queryByRole('option')).toBeNull();
    expect(option(availableList(), 'Ada')).toBeTruthy();
    expect(option(availableList(), 'Alan')).toBeTruthy();
  });

  it('keeps the chosen list controlled when value is provided', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <TransferList label="Team" items={items} value={['ada']} onChange={onChange} />
    );

    fireEvent.click(option(availableList(), 'Alan'));
    fireEvent.click(screen.getByRole('button', { name: 'Move selected to chosen' }));

    expect(onChange).toHaveBeenLastCalledWith(['ada', 'alan']);
    expect(within(chosenList()).queryByRole('option', { name: 'Alan' })).toBeNull();

    rerender(<TransferList label="Team" items={items} value={['ada', 'alan']} onChange={onChange} />);
    expect(option(chosenList(), 'Alan')).toBeTruthy();
  });
});

describe('TransferList — filtering and order (behaviour 4)', () => {
  it('filters each list by label when searchable', () => {
    render(
      <TransferList label="Team" items={items} defaultValue={['ada']} searchable />
    );

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search Available' }), {
      target: { value: 'gr' }
    });
    expect(within(availableList()).queryByRole('option', { name: 'Alan' })).toBeNull();
    expect(option(availableList(), 'Grace')).toBeTruthy();

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search Chosen' }), {
      target: { value: 'zz' }
    });
    expect(within(chosenList()).queryByRole('option')).toBeNull();
  });

  it('orders the chosen list by the order of items', () => {
    render(<TransferList label="Team" items={items} defaultValue={['grace', 'ada']} />);

    expect(
      within(chosenList())
        .getAllByRole('option')
        .map((element) => element.textContent)
    ).toEqual(['Ada', 'Grace']);
  });

  it('orders moved items by the order of items after move all', () => {
    const onChange = vi.fn();
    render(<TransferList label="Team" items={items} defaultValue={['ada']} onChange={onChange} />);

    fireEvent.click(screen.getByRole('button', { name: 'Move all to chosen' }));

    expect(onChange).toHaveBeenCalledWith(['ada', 'alan', 'grace', 'linus']);
  });
});

describe('TransferList — audit fixes', () => {
  it('the move arrows carry a class so they can mirror in right-to-left', () => {
    const { container } = render(<TransferList label="Team" items={items} defaultValue={['ada']} />);
    expect(container.querySelectorAll('.fkc-transfer-list__arrow').length).toBeGreaterThanOrEqual(2);
  });
});

const people = [
  { id: 'ada', label: 'Ada Lovelace' },
  { id: 'alan', label: 'Alan Turing' },
  { id: 'grace', label: 'Grace Hopper' },
  { id: 'linus', label: 'Linus Torvalds' },
  { id: 'margaret', label: 'Margaret Hamilton' },
  { id: 'barbara', label: 'Barbara Liskov' },
  { id: 'katherine', label: 'Katherine Johnson' },
  { id: 'edsger', label: 'Edsger Dijkstra' },
  { id: 'donald', label: 'Donald Knuth' },
  { id: 'radia', label: 'Radia Perlman' },
  { id: 'frances', label: 'Frances Allen' },
  { id: 'tim', label: 'Tim Berners-Lee' }
];

describe('TransferList — TL1 basics', () => {
  it('selects only the filtered items with select-all', () => {
    const onChange = vi.fn();
    render(<TransferList label="Team" items={people} searchable onChange={onChange} />);

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search Available' }), {
      target: { value: 'ada' }
    });
    const selectAll = screen.getByRole('checkbox', {
      name: 'Select all Available'
    }) as HTMLInputElement;
    fireEvent.click(selectAll);

    const selected = within(availableList())
      .getAllByRole('option')
      .filter((element) => element.getAttribute('aria-selected') === 'true');
    expect(selected.map((element) => element.textContent)).toEqual(['Ada Lovelace']);

    fireEvent.click(screen.getByRole('button', { name: 'Move selected to chosen' }));
    expect(onChange).toHaveBeenLastCalledWith(['ada']);
  });

  it('uses a tri-state select-all checkbox', () => {
    render(<TransferList label="Team" items={items} />);
    const selectAll = screen.getByRole('checkbox', {
      name: 'Select all Available'
    }) as HTMLInputElement;

    expect(selectAll.checked).toBe(false);
    fireEvent.click(option(availableList(), 'Alan'));
    expect(selectAll.indeterminate).toBe(true);

    fireEvent.click(selectAll);
    expect(selectAll.checked).toBe(true);
    expect(selectAll.indeterminate).toBe(false);
  });

  it('updates the selected/total count in each pane header', () => {
    const { container } = render(
      <TransferList label="Team" items={items} defaultValue={['ada']} />
    );
    const count = (list: 'available' | 'chosen') =>
      container.querySelector(`[data-fkc-list="${list}"] .fkc-transfer-list__count`)?.textContent;

    expect(count('available')).toBe('0 / 4');
    expect(count('chosen')).toBe('1 / 4');

    fireEvent.click(option(availableList(), 'Alan'));
    expect(count('available')).toBe('1 / 4');

    fireEvent.click(screen.getByRole('button', { name: 'Move selected to chosen' }));
    expect(count('available')).toBe('0 / 4');
    expect(count('chosen')).toBe('2 / 4');
  });

  it('shows a search field by default for a pane with more than 8 items and filters it', () => {
    render(<TransferList label="Team" items={people} />);

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search Available' }), {
      target: { value: 'turing' }
    });
    expect(
      within(availableList())
        .getAllByRole('option')
        .map((element) => element.textContent)
    ).toEqual(['Alan Turing']);
  });

  it('hides search when searchable is false', () => {
    render(<TransferList label="Team" items={people} searchable={false} />);
    expect(screen.queryByRole('searchbox')).toBeNull();
  });

  it('renders the grid layout class and wrapper', () => {
    const { container } = render(<TransferList label="Team" items={items} />);
    expect(container.querySelector('.fkc-transfer-list')?.className).toContain(
      'fkc-transfer-list--grid'
    );
    expect(container.querySelector('.fkc-transfer-list__grid')).toBeTruthy();
  });

  it('renders the empty pane state from texts', () => {
    render(<TransferList label="Team" items={[]} texts={{ empty: 'Nothing here' }} />);
    expect(screen.getAllByText('Nothing here')).toHaveLength(2);
  });

  it('keeps both chevrons of a move-all button in one no-wrap wrapper', () => {
    const { container } = render(<TransferList label="Team" items={items} />);
    expect(container.querySelectorAll('.fkc-transfer-list__arrows')).toHaveLength(2);
    expect(
      container.querySelectorAll('.fkc-transfer-list__arrows .fkc-transfer-list__arrow')
    ).toHaveLength(4);
  });

  it('moves a selected item by dragging it to the other pane', () => {
    const onChange = vi.fn();
    render(<TransferList label="Team" items={items} onChange={onChange} />);
    const ada = option(availableList(), 'Ada');

    fireEvent.pointerDown(ada, { button: 0, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(ada, { clientX: 30, clientY: 30 });
    fireEvent.pointerUp(chosenList(), { clientX: 30, clientY: 30 });

    expect(onChange).toHaveBeenLastCalledWith(['ada']);
  });
});

describe('TransferList — customization contract', () => {
  it('applies size from provider defaults and lets a direct prop win', () => {
    const config = { components: { defaults: { TransferList: { size: 'sm' } } } };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <TransferList label="Team" items={items} />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('group').getAttribute('data-fkc-size')).toBe('sm');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <TransferList label="Team" items={items} size="md" />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('group').getAttribute('data-fkc-size')).toBe('md');
  });

  it('puts classNames.title on the pane heading', () => {
    const { container } = render(
      <TransferList label="Team" items={items} classNames={{ title: 'my-title' }} />
    );
    const title = container.querySelector('.fkc-transfer-list__title')!;
    expect(title.className).toContain('my-title');
  });

  it('unstyled removes the base class but keeps the consumer className and data-*', () => {
    render(
      <TransferList
        label="Team"
        items={items}
        unstyled
        className="my-transfer"
        data-testid="transfer"
      />
    );
    const root = screen.getByTestId('transfer');
    expect(root.className).toBe('my-transfer');
    expect(root.getAttribute('data-fkc-size')).toBe('md');
  });

  it('puts style={{ marginTop: 4 }} on the root', () => {
    render(<TransferList label="Team" items={items} style={{ marginTop: 4 }} />);
    expect(screen.getByRole('group').style.marginTop).toBe('4px');
  });
});
