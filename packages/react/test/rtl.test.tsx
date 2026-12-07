/**
 * Audit 2026-11 (A10): arrow keys follow the text direction in the DatePicker calendar, Tabs and Menu submenus.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, cleanup, fireEvent, screen } from '@testing-library/react';
import { Button, DatePicker, Menu as DropdownMenu, Tabs, type MenuItem } from '../src';

afterEach(() => {
  cleanup();
  document.documentElement.removeAttribute('dir');
});

const activeDay = (container: HTMLElement) =>
  container.querySelector('.fkc-calendar__day[tabindex="0"]') as HTMLElement;

describe('DatePicker calendar in RTL', () => {
  it('ArrowLeft goes to the next day and ArrowRight to the previous one', () => {
    const { container } = render(
      <div dir="rtl">
        <DatePicker inline today="2026-11-20" value="2026-11-10" defaultMonth="2026-11-01" />
      </div>
    );
    fireEvent.keyDown(activeDay(container), { key: 'ArrowLeft' });
    expect(activeDay(container).getAttribute('data-fkc-day')).toBe('2026-11-11');
    fireEvent.keyDown(activeDay(container), { key: 'ArrowRight' });
    expect(activeDay(container).getAttribute('data-fkc-day')).toBe('2026-11-10');
  });

  it('keeps ArrowRight = next day in LTR', () => {
    const { container } = render(<DatePicker inline today="2026-11-20" value="2026-11-10" defaultMonth="2026-11-01" />);
    fireEvent.keyDown(activeDay(container), { key: 'ArrowRight' });
    expect(activeDay(container).getAttribute('data-fkc-day')).toBe('2026-11-11');
  });
});

describe('Tabs in RTL', () => {
  const items = [
    { id: 'a', label: 'A', content: <p>a</p> },
    { id: 'b', label: 'B', content: <p>b</p> }
  ];

  it('follows a dir attribute on an ancestor, not only on <html>', () => {
    render(
      <div dir="rtl">
        <Tabs items={items} label="t" />
      </div>
    );
    const first = screen.getByRole('tab', { name: 'A' });
    first.focus();
    fireEvent.keyDown(first, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'B' }));
  });
});

describe('Menu submenu keys in RTL', () => {
  const withSub: MenuItem[] = [
    {
      type: 'submenu',
      id: 'share',
      label: 'Share',
      items: [{ id: 'copy', label: 'Copy link', onSelect: vi.fn() }]
    }
  ];

  it('ArrowLeft opens the submenu and ArrowRight closes it', () => {
    render(
      <div dir="rtl">
        <DropdownMenu items={withSub} trigger={<Button>Actions</Button>} />
      </div>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Actions' }));
    const share = screen.getByRole('menuitem', { name: 'Share' });
    fireEvent.keyDown(share, { key: 'ArrowLeft' });
    expect(share.getAttribute('aria-expanded')).toBe('true');
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    expect(document.querySelectorAll('[role="menu"]')).toHaveLength(1);
  });
});
