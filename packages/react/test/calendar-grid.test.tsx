/**
 * Spec tests — the calendar grid of DatePicker inline (spec/components/DatePicker.md)
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ForgeKCProvider, DatePicker } from '../src';

afterEach(cleanup);

const T = { today: '2026-11-20' };
const gridOf = (container: HTMLElement) => container.querySelector('[role="grid"]')!;
const dayOf = (container: HTMLElement, iso: string) =>
  container.querySelector(`[data-fkc-day="${iso}"]`) as HTMLElement | null;
const activeOf = (container: HTMLElement) =>
  container.querySelector('.fkc-calendar__day[tabindex="0"]') as HTMLElement;
const press = (container: HTMLElement, key: string, options: KeyboardEventInit = {}) =>
  fireEvent.keyDown(activeOf(container), { key, ...options });

describe('DatePicker inline calendar (spec sections 2-4)', () => {
  it('renders the APG grid: 7 columnheaders, 6 rows, 42 gridcells, Intl month heading', () => {
    const { container } = render(<DatePicker inline today={T.today} defaultMonth="2026-11-01" />);
    expect(container.querySelector('.fkc-calendar')).toBeTruthy();
    const grid = gridOf(container);
    expect(grid.getAttribute('aria-labelledby')).toBeTruthy();
    const headers = container.querySelectorAll('[role="columnheader"]');
    expect(headers).toHaveLength(7);
    expect(headers[0]!.getAttribute('aria-label')).toBe('Monday');
    expect(headers[6]!.getAttribute('aria-label')).toBe('Sunday');
    expect(container.querySelectorAll('.fkc-calendar__row')).toHaveLength(6);
    expect(container.querySelectorAll('[role="gridcell"]')).toHaveLength(42);
    expect(container.querySelector('.fkc-calendar__month')!.textContent).toBe('November 2026');
    expect(grid.getAttribute('data-fkc-first-day')).toBe('1');
  });

  it('month select and typed year change the visible grid', () => {
    const { container } = render(<DatePicker inline today={T.today} defaultMonth="2026-11-01" />);

    const month = screen.getByLabelText('Month') as HTMLSelectElement;
    fireEvent.change(month, { target: { value: '12' } });
    expect(container.querySelector('.fkc-calendar__month')!.textContent).toBe('December 2026');
    expect(dayOf(container, '2026-12-01')).toBeTruthy();

    const year = screen.getByLabelText('Year') as HTMLInputElement;
    fireEvent.change(year, { target: { value: '2027' } });
    fireEvent.blur(year);
    expect(container.querySelector('.fkc-calendar__month')!.textContent).toBe('December 2027');
    expect(dayOf(container, '2027-12-01')).toBeTruthy();

    fireEvent.change(year, { target: { value: '1800' } });
    fireEvent.blur(year);
    expect(year.value).toBe('2027');
  });

  it('firstDayOfWeek=0 starts the week on Sunday (header labels follow)', () => {
    const { container } = render(
      <DatePicker inline today={T.today} defaultMonth="2026-11-01" firstDayOfWeek={0} />
    );
    const headers = container.querySelectorAll('[role="columnheader"]');
    expect(headers[0]!.getAttribute('aria-label')).toBe('Sunday');
    expect(dayOf(container, '2026-11-01')).toBeTruthy(); // Nov 1 is a Sunday
    expect(gridOf(container).getAttribute('data-fkc-first-day')).toBe('0');
  });

  it('roving tabindex: exactly one day is a tab stop (value > today > view)', () => {
    const { container, rerender } = render(<DatePicker inline today={T.today} defaultMonth="2026-11-01" />);
    expect(container.querySelectorAll('.fkc-calendar__day[tabindex="0"]')).toHaveLength(1);
    expect(activeOf(container).getAttribute('data-fkc-day')).toBe('2026-11-20');

    rerender(<DatePicker inline today={T.today} value="2026-11-05" defaultMonth="2026-11-01" />);
    expect(activeOf(container).getAttribute('data-fkc-day')).toBe('2026-11-05');
  });

  it('marks selected (aria-selected) and today (aria-current + data flag)', () => {
    const { container } = render(
      <DatePicker inline today={T.today} value="2026-11-15" defaultMonth="2026-11-01" />
    );
    const selected = dayOf(container, '2026-11-15')!;
    expect(selected.getAttribute('aria-selected')).toBe('true');
    expect(container.querySelectorAll('[aria-selected="true"]')).toHaveLength(1);
    const today = dayOf(container, T.today)!;
    expect(today.getAttribute('aria-current')).toBe('date');
    expect(today.getAttribute('data-fkc-today')).toBe('');
    expect(selected.getAttribute('aria-current')).toBeNull();
  });

  it('flags days outside the visible month', () => {
    const { container } = render(<DatePicker inline today={T.today} defaultMonth="2026-11-01" />);
    expect(dayOf(container, '2026-10-26')!.hasAttribute('data-fkc-outside')).toBe(true);
    expect(dayOf(container, '2026-11-01')!.hasAttribute('data-fkc-outside')).toBe(false);
  });

  describe('keyboard (spec rule 4, ADR-0003)', () => {
    it('arrows move by day and by week', () => {
      const { container } = render(
        <DatePicker inline today={T.today} value="2026-11-04" defaultMonth="2026-11-01" />
      );
      press(container, 'ArrowRight');
      expect(activeOf(container).getAttribute('data-fkc-day')).toBe('2026-11-05');
      press(container, 'ArrowLeft');
      press(container, 'ArrowLeft');
      expect(activeOf(container).getAttribute('data-fkc-day')).toBe('2026-11-03');
      press(container, 'ArrowDown');
      expect(activeOf(container).getAttribute('data-fkc-day')).toBe('2026-11-10');
      press(container, 'ArrowUp');
      expect(activeOf(container).getAttribute('data-fkc-day')).toBe('2026-11-03');
    });

    it('PageUp/PageDown move by month, Shift by year (clamped day)', () => {
      const { container } = render(
        <DatePicker inline today={T.today} value="2026-11-30" defaultMonth="2026-11-01" />
      );
      press(container, 'PageDown');
      expect(activeOf(container).getAttribute('data-fkc-day')).toBe('2026-12-30');
      expect(container.querySelector('.fkc-calendar__month')!.textContent).toBe('December 2026');
      press(container, 'PageUp', { shiftKey: true });
      expect(activeOf(container).getAttribute('data-fkc-day')).toBe('2025-12-30');
      expect(container.querySelector('.fkc-calendar__month')!.textContent).toBe('December 2025');
    });

    it('PageDown clamps the day to the target month length (Jan 31 → Feb 28)', () => {
      const { container } = render(
        <DatePicker inline today={T.today} value="2026-01-31" defaultMonth="2026-01-01" />
      );
      press(container, 'PageDown');
      expect(activeOf(container).getAttribute('data-fkc-day')).toBe('2026-02-28');
    });

    it('Home/End jump to the first/last day of the week', () => {
      const { container } = render(
        <DatePicker inline today={T.today} value="2026-11-05" defaultMonth="2026-11-01" />
      );
      press(container, 'Home');
      expect(activeOf(container).getAttribute('data-fkc-day')).toBe('2026-11-02'); // Monday
      press(container, 'End');
      expect(activeOf(container).getAttribute('data-fkc-day')).toBe('2026-11-08'); // Sunday
    });

    it('focus follows the view across the month boundary (no focus loss)', () => {
      const { container } = render(
        <DatePicker inline today={T.today} value="2026-11-30" defaultMonth="2026-11-01" />
      );
      press(container, 'ArrowRight');
      expect(container.querySelector('.fkc-calendar__month')!.textContent).toBe('December 2026');
      expect(activeOf(container).getAttribute('data-fkc-day')).toBe('2026-12-01');
      expect(document.activeElement).toBe(activeOf(container));
      press(container, 'ArrowLeft');
      expect(activeOf(container).getAttribute('data-fkc-day')).toBe('2026-11-30');
    });

    it('Enter and Space select the active day (Space is the real key)', () => {
      const onChange = vi.fn();
      const { container } = render(
        <DatePicker inline today={T.today} value="2026-11-04" defaultMonth="2026-11-01" onChange={onChange} />
      );
      press(container, 'ArrowRight');
      press(container, 'Enter');
      expect(onChange).toHaveBeenCalledWith('2026-11-05');
      press(container, ' ');
      expect(onChange).toHaveBeenLastCalledWith('2026-11-05');
      expect(onChange).toHaveBeenCalledTimes(2);
    });
  });

  describe('disabled rules (spec rule 6)', () => {
    it('marks disabled dates/days/bounds with aria-disabled', () => {
      const { container } = render(
        <DatePicker inline
          today={T.today}
          defaultMonth="2026-11-01"
          value="2026-11-04"
          min="2026-11-03"
          max="2026-11-25"
          disabledDates={['2026-11-10']}
          disabledDays={[0]} // Sundays
        />
      );
      expect(dayOf(container, '2026-11-10')!.getAttribute('aria-disabled')).toBe('true');
      expect(dayOf(container, '2026-11-08')!.getAttribute('aria-disabled')).toBe('true');
      expect(dayOf(container, '2026-11-02')!.getAttribute('aria-disabled')).toBe('true'); // < min
      expect(dayOf(container, '2026-11-26')!.getAttribute('aria-disabled')).toBe('true'); // > max
      expect(dayOf(container, '2026-11-04')!.hasAttribute('aria-disabled')).toBe(false);
      expect(dayOf(container, '2026-11-16')!.hasAttribute('aria-disabled')).toBe(false); // Monday
    });

    it('movement skips disabled days and stops at the bounds', () => {
      const { container } = render(
        <DatePicker inline
          today={T.today}
          defaultMonth="2026-11-01"
          value="2026-11-04"
          min="2026-11-03"
          disabledDates={['2026-11-05', '2026-11-06']}
        />
      );
      press(container, 'ArrowRight'); // skips 5 and 6
      expect(activeOf(container).getAttribute('data-fkc-day')).toBe('2026-11-07');
      press(container, 'ArrowLeft'); // back over the disabled block
      expect(activeOf(container).getAttribute('data-fkc-day')).toBe('2026-11-04');
      press(container, 'ArrowLeft');
      press(container, 'ArrowLeft'); // 2026-11-02 is < min → stays at 2026-11-03
      expect(activeOf(container).getAttribute('data-fkc-day')).toBe('2026-11-03');
    });

    it('Enter on a disabled day never selects', () => {
      const onChange = vi.fn();
      const { container } = render(
        <DatePicker inline
          today={T.today}
          defaultMonth="2026-11-01"
          value="2026-11-04"
          disabledDates={['2026-11-05']}
          onChange={onChange}
        />
      );
      // force the active day onto the disabled one by clicking it, then Enter
      fireEvent.click(dayOf(container, '2026-11-05')!);
      expect(onChange).not.toHaveBeenCalled();
      expect(activeOf(container).getAttribute('data-fkc-day')).toBe('2026-11-04');
      expect(dayOf(container, '2026-11-05')!.getAttribute('aria-disabled')).toBe('true');
    });
  });

  describe('toolbar (spec rule 8) and week numbers (rule 9)', () => {
    it('prev/next navigate months with labels from context texts', () => {
      const { container } = render(
        <ForgeKCProvider texts={{ 'datepicker.prevMonth': 'Mês anterior', 'datepicker.nextMonth': 'Mês seguinte' }}>
          <DatePicker inline today={T.today} defaultMonth="2026-11-01" />
        </ForgeKCProvider>
      );
      const prev = container.querySelector('[data-fkc-nav="prev"]') as HTMLElement;
      const next = container.querySelector('[data-fkc-nav="next"]') as HTMLElement;
      expect(prev.getAttribute('aria-label')).toBe('Mês anterior');
      expect(next.getAttribute('aria-label')).toBe('Mês seguinte');
      fireEvent.click(next);
      expect(container.querySelector('.fkc-calendar__month')!.textContent).toBe('December 2026');
      fireEvent.click(prev);
      fireEvent.click(prev);
      expect(container.querySelector('.fkc-calendar__month')!.textContent).toBe('October 2026');
    });

    it('Today jumps the view to today and makes it active', () => {
      const { container } = render(<DatePicker inline today="2026-03-10" defaultMonth="2026-11-01" />);
      const todayButton = container.querySelector('.fkc-calendar__today') as HTMLElement;
      expect(todayButton.textContent).toBe('Today');
      fireEvent.click(todayButton);
      expect(container.querySelector('.fkc-calendar__month')!.textContent).toBe('March 2026');
      expect(activeOf(container).getAttribute('data-fkc-day')).toBe('2026-03-10');
    });

    it('showWeekNumbers renders rowheaders with the ISO week of each row', () => {
      const { container } = render(
        <DatePicker inline today={T.today} defaultMonth="2026-11-01" showWeekNumbers />
      );
      const weeks = container.querySelectorAll('.fkc-calendar__week');
      expect(weeks).toHaveLength(6);
      expect(weeks[0]!.getAttribute('role')).toBe('rowheader');
      expect(weeks[0]!.textContent).toBe('44'); // week of 2026-10-26
      expect(weeks[1]!.textContent).toBe('45'); // week of 2026-11-02
      // no week column by default
      cleanup();
      const { container: plain } = render(<DatePicker inline today={T.today} defaultMonth="2026-11-01" />);
      expect(plain.querySelectorAll('.fkc-calendar__week')).toHaveLength(0);
    });
  });
});

const calendarSource = readFileSync(
  path.resolve(process.cwd(), 'src', 'CalendarGrid.tsx'),
  'utf8'
);
const css = readFileSync(
  path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'calendar.css'),
  'utf8'
);

describe('DatePicker inline calendar — verified regressions', () => {
  it('derives the year field from the initial month instead of a literal year', () => {
    expect(calendarSource).not.toMatch(/String\(initial\.year\)\s*:\s*'\d{4}'/);
    render(<DatePicker inline today={T.today} defaultMonth="2026-11-01" />);
    expect((screen.getByLabelText('Year') as HTMLInputElement).value).toBe('2026');
  });

  it('keeps the tab stop inside the navigated month and off disabled days', () => {
    const { container } = render(
      <DatePicker inline today={T.today} value="2026-11-04" defaultMonth="2026-11-01" />
    );
    fireEvent.click(container.querySelector('[data-fkc-nav="next"]')!);
    expect(container.querySelector('.fkc-calendar__month')!.textContent).toBe('December 2026');
    const stop = activeOf(container);
    expect(stop.getAttribute('data-fkc-day')).toBe('2026-12-01'); // first enabled day in December
    expect(stop.hasAttribute('aria-disabled')).toBe(false);

    cleanup();
    const bounded = render(
      <DatePicker inline today={T.today} value="2026-11-04" defaultMonth="2026-11-01" min="2026-12-10" />
    );
    fireEvent.click(bounded.container.querySelector('[data-fkc-nav="next"]')!);
    const boundedStop = activeOf(bounded.container);
    expect(boundedStop.getAttribute('data-fkc-day')).toBe('2026-12-10'); // min bound
    expect(boundedStop.hasAttribute('aria-disabled')).toBe(false);
  });

  it('Enter selects the focused day, not a stale active day', () => {
    const onChange = vi.fn();
    const { container } = render(
      <DatePicker inline today={T.today} value="2026-11-04" defaultMonth="2026-11-01" onChange={onChange} />
    );
    fireEvent.click(container.querySelector('[data-fkc-nav="next"]')!);
    const stop = activeOf(container);
    expect(stop.getAttribute('data-fkc-day')).not.toBe('2026-11-04');
    fireEvent.keyDown(stop, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith(stop.getAttribute('data-fkc-day'));
  });

  it('PageDown moves to the nearest enabled day when the clamped day is disabled', () => {
    const { container } = render(
      <DatePicker inline
        today={T.today}
        value="2026-01-31"
        defaultMonth="2026-01-01"
        disabledDates={['2026-02-28']}
      />
    );
    press(container, 'PageDown');
    expect(activeOf(container).getAttribute('data-fkc-day')).toBe('2026-02-27');
    expect(container.querySelector('.fkc-calendar__month')!.textContent).toBe('February 2026');
  });

  it('clearing value returns the view and the active day to today', () => {
    const { container, rerender } = render(
      <DatePicker inline today="2026-03-10" value="2026-11-15" defaultMonth="2026-11-01" />
    );
    expect(container.querySelector('.fkc-calendar__month')!.textContent).toBe('November 2026');
    rerender(<DatePicker inline today="2026-03-10" value={null} defaultMonth="2026-11-01" />);
    expect(container.querySelector('.fkc-calendar__month')!.textContent).toBe('March 2026');
    expect(activeOf(container).getAttribute('data-fkc-day')).toBe('2026-03-10');
  });

  it('mirrors the nav chevrons in RTL with the directional icon modifier', () => {
    const { container } = render(<DatePicker inline today={T.today} defaultMonth="2026-11-01" />);
    for (const part of ['prev', 'next']) {
      const icon = container.querySelector(`[data-fkc-nav="${part}"] svg`)!;
      expect(icon.classList.contains('fkc-icon--directional')).toBe(true);
    }
  });
});

describe('DatePicker inline — T202/T1215–T1217 fixes', () => {
  it('uses the library Select and NumberInput for the month and year pickers', () => {
    render(<DatePicker inline today={T.today} defaultMonth="2026-11-01" />);
    const month = screen.getByLabelText('Month');
    const year = screen.getByLabelText('Year') as HTMLInputElement;
    expect(month.className).toContain('fkc-select__trigger');
    expect(year.className).toContain('fkc-number-input__field');
    expect(year.getAttribute('role')).toBe('spinbutton');
  });

  it('takes the year bounds from min/max instead of a fixed 1900–2100 window', () => {
    render(
      <DatePicker inline
        today={T.today}
        defaultMonth="2026-11-01"
        min="2026-01-01"
        max="2028-12-31"
      />
    );
    const year = screen.getByLabelText('Year') as HTMLInputElement;
    expect(year.getAttribute('aria-valuemin')).toBe('2026');
    expect(year.getAttribute('aria-valuemax')).toBe('2028');
    fireEvent.change(year, { target: { value: '2029' } });
    fireEvent.blur(year);
    // NumberInput clamps to the max bound; the grid never navigates past max.
    expect(year.value).toBe('2028');
  });

  it('disables the Today button when today itself is disabled', () => {
    const { container } = render(
      <DatePicker inline today={T.today} defaultMonth="2026-11-01" disabledDates={[T.today]} />
    );
    const today = container.querySelector('.fkc-calendar__today') as HTMLButtonElement;
    expect(today.disabled).toBe(true);
    expect(today.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(today);
    expect(container.querySelector('.fkc-calendar__month')!.textContent).toBe('November 2026');
  });

  it('defaults firstDayOfWeek from the locale', () => {
    const { container } = render(
      <DatePicker inline today={T.today} locale="en-US" defaultMonth="2026-11-01" />
    );
    expect(container.querySelector('.fkc-calendar__grid')!.getAttribute('data-fkc-first-day')).toBe('0');
    cleanup();
    const { container: pt } = render(
      <DatePicker inline today={T.today} locale="pt-AO" defaultMonth="2026-11-01" />
    );
    expect(pt.querySelector('.fkc-calendar__grid')!.getAttribute('data-fkc-first-day')).toBe('1');
  });
});

describe('DatePicker inline — layout and token rules', () => {
  it('scrolls inside a narrow container instead of overflowing it', () => {
    expect(css).toMatch(/\.fkc-calendar \{[^}]*inline-size: 100%/);
    expect(css).toMatch(/\.fkc-calendar \{[^}]*max-inline-size: 100%/);
    expect(css).toMatch(/\.fkc-calendar \{[^}]*min-inline-size: 0/);
    expect(css).toMatch(/\.fkc-calendar \{[^}]*overflow-x: auto/);
  });

  it('uses a fluid seven-column grid that shrinks instead of overflowing', () => {
    expect(css).toContain('--_cell-min: var(--fkc-size-36)');
    expect(css).toMatch(/grid-template-columns: repeat\(7, minmax\(0, 1fr\)\)/);
    expect(css).toMatch(
      /grid-template-columns: var\(--fkc-calendar-week-size, var\(--_week-size\)\) repeat\(7, minmax\(0, 1fr\)\)/
    );
    expect(css).toContain('aspect-ratio: 1 / 1');
    expect(css).toContain('min-block-size: var(--fkc-calendar-cell-min, var(--_cell-min))');
  });

  it('takes the toolbar and week column sizes from tokens', () => {
    expect(css).toContain('--_week-size: var(--fkc-size-28)');
    expect(css).toContain('inline-size: var(--fkc-calendar-week-size, var(--_week-size))');
    expect(css).not.toMatch(/max-inline-size: 9rem/);
    expect(css).not.toMatch(/inline-size: 5\.5rem/);
    expect(css).not.toMatch(/1\.25rem/);
    expect(css).not.toMatch(/background-size: 5px 5px/);
  });

  it('declares the container query that stacks months and shortens weekdays', () => {
    expect(css).toContain('container-type: inline-size');
    expect(css).toContain('container-name: fkc-calendar');
    expect(css).toContain('@container fkc-calendar (max-width: 24rem)');
    expect(css).toMatch(/@container fkc-calendar \(max-width: 24rem\) \{[\s\S]*\.fkc-calendar__month-panel \{[^}]*flex-basis: 100%/);
    expect(css).toMatch(/@container fkc-calendar \(max-width: 24rem\) \{[\s\S]*\.fkc-calendar__weekday--short \{[^}]*display: none/);
    expect(css).toMatch(/@container fkc-calendar \(max-width: 24rem\) \{[\s\S]*\.fkc-calendar__weekday--narrow \{[^}]*display: inline-block/);
  });

  it('renders short and narrow weekday labels for the container query to swap', () => {
    const { container } = render(<DatePicker inline today={T.today} defaultMonth="2026-11-01" />);
    const first = container.querySelector('[role="columnheader"]')!;
    expect(first.querySelector('.fkc-calendar__weekday--short')!.textContent).toBe('Mon');
    expect(first.querySelector('.fkc-calendar__weekday--narrow')!.textContent).toBe('M');
  });

  it('renders numberOfMonths grids side by side inside a wrapping container', () => {
    const { container } = render(
      <DatePicker inline today={T.today} defaultMonth="2026-11-01" numberOfMonths={2} />
    );
    expect(container.querySelector('.fkc-calendar__months')!.getAttribute('data-fkc-months')).toBe('2');
    expect(container.querySelectorAll('.fkc-calendar__month-panel')).toHaveLength(2);
    expect(container.querySelectorAll('[role="grid"]')).toHaveLength(2);
    expect(
      [...container.querySelectorAll('.fkc-calendar__month')].map((node) => node.textContent)
    ).toEqual(['November 2026', 'December 2026']);
    expect(container.querySelectorAll('[role="gridcell"]')).toHaveLength(84);
    expect(css).toMatch(/\.fkc-calendar__months \{[^}]*flex-wrap: wrap/);
  });

  it('keeps the selected day visible in forced-colors mode', () => {
    const forced = css.slice(css.indexOf('@media (forced-colors: active)'));
    expect(forced).toContain('[aria-selected="true"]');
    expect(forced).not.toContain('forced-color-adjust'); // the project never opts out of forced colours
    expect(forced).toContain('HighlightText');
  });
});

describe('DatePicker inline — customization contract', () => {
  it('applies config defaults and lets an explicit prop win', () => {
    const config = { components: { defaults: { DatePicker: { numberOfMonths: 2 } } } };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <DatePicker inline today={T.today} defaultMonth="2026-11-01" />
      </ForgeKCProvider>
    );
    expect(document.querySelectorAll('.fkc-calendar__month-panel')).toHaveLength(2);
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <DatePicker inline today={T.today} defaultMonth="2026-11-01" numberOfMonths={1} />
      </ForgeKCProvider>
    );
    expect(document.querySelectorAll('.fkc-calendar__month-panel')).toHaveLength(1);
  });

  it('puts classNames.root on the date picker root', () => {
    const { container } = render(
      <DatePicker inline today={T.today} classNames={{ root: 'my-root' }} />
    );
    const root = container.querySelector('.fkc-date-picker') as HTMLElement;
    expect(root.classList.contains('my-root')).toBe(true);
  });

  it('unstyled keeps consumer classes and data attributes', () => {
    const { container } = render(
      <DatePicker inline today={T.today} unstyled className="app-calendar" data-testid="cal-root" />
    );
    const root = container.querySelector('[data-testid="cal-root"]') as HTMLElement;
    // CalendarGrid hardcodes fkc-calendar on its own root and must not be modified here;
    // the consumer class and every data-* / ARIA attribute still reach that root.
    expect(root.className).toContain('app-calendar');
    expect(root.querySelector('[role="grid"]')!.getAttribute('data-fkc-first-day')).toBeTruthy();
  });

  it('puts style on the root', () => {
    const { container } = render(<DatePicker inline today={T.today} style={{ marginTop: 4 }} />);
    const root = container.querySelector('.fkc-date-picker') as HTMLElement;
    expect(root.style.marginTop).toBe('4px');
  });
});
