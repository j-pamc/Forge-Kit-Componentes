/** WCAG 2.5.3 and ARIA ownership fixes found by the axe sweep of every story. */
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { InplaceEdit, RadioGroup, Tabs, TransferList } from '../src';
import { RichTextEditor } from '../src/RichTextEditor';
import { Scheduler } from '../src/Scheduler';

afterEach(cleanup);

describe('accessible names contain the visible text', () => {
  it('InplaceEdit starts with its value, or with the placeholder', () => {
    render(<InplaceEdit label="Client" defaultValue="Acme" />);
    expect(screen.getByRole('button', { name: 'Acme, Edit Client' })).toBeTruthy();
    cleanup();
    render(<InplaceEdit label="Client" placeholder="Set a client" />);
    expect(screen.getByRole('button', { name: 'Set a client, Edit Client' })).toBeTruthy();
    cleanup();
    render(<InplaceEdit label="Client" />);
    expect(screen.getByRole('button', { name: 'Edit Client' })).toBeTruthy();
  });

  it('TransferList options include their description', () => {
    render(<TransferList label="Team" items={[{ id: 'a', label: 'Ada', description: 'Engineering' }]} />);
    expect(screen.getByRole('option', { name: 'Ada Engineering' })).toBeTruthy();
  });

  it('Scheduler month days are named by the date and their events', () => {
    render(
      <Scheduler
        view="month"
        defaultDate="2026-11-12"
        locale="en-GB"
        items={[{ id: 'a', title: 'Planning', start: '2026-11-12T09:00', end: '2026-11-12T10:00' }]}
      />
    );
    expect(screen.getByRole('gridcell', { name: /Thursday.*12 November.*Planning/ })).toBeTruthy();
  });

  it('task checkboxes are named after their text and the saved HTML stays clean', () => {
    const html =
      '<ul data-task-list=""><li data-checked="false"><span data-task-checkbox="" contenteditable="false" role="checkbox" aria-checked="false"></span>&nbsp;Write the guide</li></ul>';
    const { container } = render(<RichTextEditor label="Notes" name="notes" defaultValue={html} />);
    expect(screen.getByRole('checkbox', { name: 'Write the guide' })).toBeTruthy();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Write the guide' }));
    expect(container.querySelector<HTMLInputElement>('input[name="notes"]')!.value).not.toContain('aria-label');
    cleanup();
    render(<RichTextEditor label="Notes" readOnly defaultValue={html} />);
    expect(screen.getByRole('checkbox', { name: 'Write the guide' })).toBeTruthy();
  });
});

describe('ARIA ownership', () => {
  it('an empty TransferList listbox holds no message, only a description', () => {
    render(<TransferList label="Team" items={[]} />);
    for (const list of screen.getAllByRole('listbox')) {
      expect(list.children).toHaveLength(0);
      const message = document.getElementById(list.getAttribute('aria-describedby')!);
      expect(message?.textContent).toBe('No items');
    }
  });

  it('a tablist owns its tabs and leaves the close buttons outside', () => {
    const items = [
      { id: 'a', label: 'a.ts', closable: true },
      { id: 'b', label: 'b.ts', closable: true }
    ];
    render(<Tabs variant="document" label="Files" items={items} onClose={() => undefined} />);
    const list = screen.getByRole('tablist', { name: 'Files' });
    expect(within(list).queryAllByRole('button')).toHaveLength(0);
    expect(list.getAttribute('aria-owns')!.split(' ')).toEqual(screen.getAllByRole('tab').map((tab) => tab.id));
    expect(screen.getByRole('button', { name: 'Close a.ts' })).toBeTruthy();
    cleanup();
    render(<Tabs label="Files" items={items} />);
    expect(within(screen.getByRole('tablist')).getAllByRole('tab')).toHaveLength(2);
  });

  it('a required RadioGroup is a radiogroup', () => {
    render(<RadioGroup label="Plan" required options={[{ value: 'a', label: 'A' }]} />);
    expect(screen.getByRole('radiogroup').getAttribute('aria-required')).toBe('true');
  });
});
