/**
 * A mouse pick in a multiple Select keeps the popup open and anchored. The list part styles
 * used to wipe every inline property on each render, including the positioner's left/top, so
 * after the first pick the list fell to the end of the document and the next press missed it.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
// user-event is in the pnpm store (via Storybook) but not declared by this package.
import userEvent from '../../../node_modules/.pnpm/node_modules/@testing-library/user-event';
import { Select } from '../src';

afterEach(cleanup);

const PEOPLE = [
  { value: 'ada', label: 'Ada Lovelace' },
  { value: 'alan', label: 'Alan Turing' },
  { value: 'grace', label: 'Grace Hopper' }
];

const field = () => screen.getByRole('combobox', { name: 'Assignees' });
const option = (name: string) => screen.getByRole('option', { name: new RegExp(name) });

describe('Select — mouse picks in multiple mode', { timeout: 30_000 }, () => {
  it('keeps the list open and anchored after two picks in a row', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Select multiple label="Assignees" options={PEOPLE} defaultValue={['ada']} onChange={onChange} />);
    await user.click(field());
    const list = screen.getByRole('listbox');
    const anchored = () => list.style.getPropertyValue('top') !== '';
    expect(anchored()).toBe(true);

    await user.click(option('Alan Turing'));
    expect(field().getAttribute('aria-expanded')).toBe('true');
    expect(anchored()).toBe(true);

    await user.click(option('Grace Hopper'));
    expect(field().getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('listbox')).toBe(list);
    expect(anchored()).toBe(true);
    expect(onChange).toHaveBeenLastCalledWith(['ada', 'alan', 'grace']);
  });

  it('still closes a single Select after a pick', async () => {
    const user = userEvent.setup();
    render(<Select label="Assignees" options={PEOPLE} />);
    await user.click(field());
    await user.click(option('Alan Turing'));
    expect(field().getAttribute('aria-expanded')).toBe('false');
  });

  it('closes on Escape and on a click outside', async () => {
    const user = userEvent.setup();
    render(
      <>
        <button type="button">Outside</button>
        <Select multiple label="Assignees" options={PEOPLE} />
      </>
    );
    await user.click(field());
    await user.keyboard('{Escape}');
    expect(field().getAttribute('aria-expanded')).toBe('false');
    await user.click(field());
    await user.click(screen.getByRole('button', { name: 'Outside' }));
    expect(field().getAttribute('aria-expanded')).toBe('false');
  });
});
