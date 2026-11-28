/**
 * Spec tests — DatePicker (spec/components/DatePicker.md)
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { ForgeKCProvider, DatePicker } from '../src';

afterEach(cleanup);

const T = { today: '2026-11-20' };
const seg = (part: 'day' | 'month' | 'year') =>
  document.querySelector(`[data-fkc-part="${part}"]`) as HTMLInputElement;
const type = (part: 'day' | 'month' | 'year', value: string) =>
  fireEvent.change(seg(part), { target: { value } });
const enter = (part: 'day' | 'month' | 'year') =>
  fireEvent.keyDown(seg(part), { key: 'Enter' });

describe('DatePicker — segments (spec sections 2-4)', () => {
  it('renders three named segments in the locale order with the Intl separator', () => {
    render(<DatePicker today={T.today} locale="pt-AO" value="2026-11-08" />);
    // pt-AO is DMY: day, month, year
    const wrap = document.querySelector('.fkc-date-picker__wrap')!;
    const parts = [...wrap.querySelectorAll('[data-fkc-part]')].map((el) =>
      el.getAttribute('data-fkc-part')
    );
    expect(parts).toEqual(['day', 'month', 'year']);
    expect(seg('day').value).toBe('08');
    expect(seg('month').value).toBe('11');
    expect(seg('year').value).toBe('2026');
    expect(seg('day').getAttribute('aria-label')).toBe('Day');
    expect(seg('month').getAttribute('aria-label')).toBe('Month');
    expect(seg('year').getAttribute('aria-label')).toBe('Year');
    expect(document.querySelector('.fkc-date-picker__separator')!.textContent).toBe('/');
    expect(seg('day').getAttribute('inputmode')).toBe('numeric');
    expect(seg('year').getAttribute('maxlength')).toBe('4');
  });

  it('en (US) locale reorders the segments to MDY', () => {
    render(<DatePicker today={T.today} locale="en" value="2026-11-08" />);
    const parts = [...document.querySelectorAll('[data-fkc-part]')].map((el) =>
      el.getAttribute('data-fkc-part')
    );
    expect(parts).toEqual(['month', 'day', 'year']);
    expect(seg('month').value).toBe('11');
    expect(seg('day').value).toBe('08');
  });

  it('segment labels come from the context texts (i18n)', () => {
    render(
      <ForgeKCProvider
        texts={{
          'datepicker.day': 'Dia',
          'datepicker.month': 'Mês',
          'datepicker.year': 'Ano'
        }}
      >
        <DatePicker today={T.today} locale="pt-AO" />
      </ForgeKCProvider>
    );
    expect(seg('day').getAttribute('aria-label')).toBe('Dia');
    expect(seg('month').getAttribute('aria-label')).toBe('Mês');
    expect(seg('year').getAttribute('aria-label')).toBe('Ano');
  });

  it('Enter commits a valid date (normalised, zero-padded)', () => {
    const onChange = vi.fn();
    render(<DatePicker today={T.today} locale="pt-AO" onChange={onChange} />);
    type('day', '5');
    type('month', '3');
    type('year', '2026');
    enter('year');
    expect(onChange).toHaveBeenCalledWith('2026-03-05');
    expect(seg('day').value).toBe('05');
    expect(seg('month').value).toBe('03');
  });

  it('auto-advance on a full day/month segment; Backspace goes back', () => {
    render(<DatePicker today={T.today} locale="pt-AO" />);
    seg('day').focus();
    type('day', '1');
    expect(document.activeElement).toBe(seg('day')); // not full yet
    type('day', '12');
    expect(document.activeElement).toBe(seg('month'));
    type('month', '09');
    expect(document.activeElement).toBe(seg('year'));
    fireEvent.keyDown(seg('year'), { key: 'Backspace' }); // empty year → month
    expect(document.activeElement).toBe(seg('month'));
    fireEvent.keyDown(seg('month'), { key: 'Backspace' }); // non-empty: deletes, stays
    expect(document.activeElement).toBe(seg('month'));
    type('month', '');
    fireEvent.keyDown(seg('month'), { key: 'Backspace' }); // empty → previous
    expect(document.activeElement).toBe(seg('day'));
  });

  it('completing all four year digits commits on the fly', () => {
    const onChange = vi.fn();
    render(<DatePicker today={T.today} locale="pt-AO" onChange={onChange} />);
    type('day', '28');
    type('month', '02');
    type('year', '2024'); // leap day
    expect(onChange).toHaveBeenCalledWith('2024-02-28');
  });

  it('invalid date: no onChange, visible error (aria-invalid + root flag), never corrected', () => {
    const onChange = vi.fn();
    render(<DatePicker today={T.today} locale="pt-AO" onChange={onChange} />);
    type('day', '31');
    type('month', '02');
    type('year', '2026');
    enter('year');
    expect(onChange).not.toHaveBeenCalled();
    expect(document.querySelector('.fkc-date-picker')!.hasAttribute('data-fkc-invalid')).toBe(true);
    expect(seg('day').getAttribute('aria-invalid')).toBe('true');
    expect(seg('month').getAttribute('aria-invalid')).toBe('true');
    expect(seg('day').value).toBe('31'); // text kept, not silently fixed
  });

  it('a 2-digit year never completes (strict 4-digit rule)', () => {
    const onChange = vi.fn();
    render(<DatePicker today={T.today} locale="pt-AO" onChange={onChange} />);
    type('day', '05');
    type('month', '11');
    type('year', '26');
    enter('year');
    expect(onChange).not.toHaveBeenCalled();
    expect(seg('year').getAttribute('aria-invalid')).toBe('true');
  });

  it('Escape reverts the segments to the last committed value', () => {
    const onChange = vi.fn();
    render(<DatePicker today={T.today} locale="pt-AO" value="2026-11-08" onChange={onChange} />);
    type('day', '99');
    fireEvent.keyDown(seg('day'), { key: 'Escape' });
    expect(seg('day').value).toBe('08');
    expect(seg('month').value).toBe('11');
    expect(onChange).not.toHaveBeenCalled();
    expect(document.querySelector('.fkc-date-picker')!.hasAttribute('data-fkc-invalid')).toBe(false);
  });

  it('clear button only with a value; clears via onChange(null)', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <DatePicker today={T.today} locale="pt-AO" value="2026-11-08" onChange={onChange} />
    );
    expect(document.querySelector('.fkc-date-picker__clear')).toBeTruthy();
    fireEvent.click(document.querySelector('.fkc-date-picker__clear') as HTMLElement);
    expect(onChange).toHaveBeenCalledWith(null);
    expect(seg('day').value).toBe('');

    rerender(<DatePicker today={T.today} locale="pt-AO" value={null} onChange={onChange} />);
    expect(document.querySelector('.fkc-date-picker__clear')).toBeNull();
  });

  it('disabled: segments and toggle are disabled and nothing opens', () => {
    const { container } = render(
      <DatePicker today={T.today} locale="pt-AO" value="2026-11-08" disabled />
    );
    expect(seg('day').disabled).toBe(true);
    const toggle = container.querySelector('.fkc-date-picker__toggle') as HTMLButtonElement;
    expect(toggle.disabled).toBe(true);
    expect(container.querySelector('.fkc-date-picker')!.hasAttribute('data-fkc-disabled')).toBe(
      true
    );
    fireEvent.click(toggle);
    expect(document.querySelector('[role="grid"]')).toBeNull();
  });
});

describe('DatePicker — popover calendar (spec rule 6-7)', () => {
  it('toggle carries the open label and dialog semantics; open shows the grid', () => {
    const { container } = render(
      <ForgeKCProvider texts={{ 'datepicker.open': 'Escolher data' }}>
        <DatePicker today={T.today} locale="pt-AO" />
      </ForgeKCProvider>
    );
    const toggle = container.querySelector('.fkc-date-picker__toggle') as HTMLButtonElement;
    expect(toggle.getAttribute('aria-label')).toBe('Escolher data');
    expect(toggle.getAttribute('aria-haspopup')).toBe('dialog');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(document.querySelector('[role="grid"]')).toBeTruthy();
    // focus moves into the active day (APG dialog)
    const active = document.querySelector('.fkc-calendar__day[tabindex="0"]') as HTMLElement;
    expect(document.activeElement).toBe(active);
  });

  it('selecting a day commits, updates the segments, closes and returns focus', () => {
    const onChange = vi.fn();
    const { container } = render(
      <DatePicker today={T.today} locale="pt-AO" onChange={onChange} defaultMonth="2026-11-01" />
    );
    fireEvent.click(container.querySelector('.fkc-date-picker__toggle') as HTMLElement);
    fireEvent.click(document.querySelector('[data-fkc-day="2026-11-12"]') as HTMLElement);
    expect(onChange).toHaveBeenCalledWith('2026-11-12');
    expect(seg('day').value).toBe('12');
    expect(seg('month').value).toBe('11');
    expect(seg('year').value).toBe('2026');
    expect(document.querySelector('[role="grid"]')).toBeNull();
    expect(document.activeElement).toBe(seg('day'));
  });

  it('Escape inside the calendar closes it and returns focus to the toggle (LayerStack)', () => {
    const { container } = render(<DatePicker today={T.today} locale="pt-AO" />);
    const toggle = container.querySelector('.fkc-date-picker__toggle') as HTMLElement;
    fireEvent.click(toggle);
    expect(document.querySelector('[role="grid"]')).toBeTruthy();
    fireEvent.keyDown(document.querySelector('.fkc-calendar__day[tabindex="0"]') as HTMLElement, {
      key: 'Escape'
    });
    expect(document.querySelector('[role="grid"]')).toBeNull();
    expect(document.activeElement).toBe(toggle);
  });

  it('min/max/disabledDays are forwarded to the calendar', () => {
    const { container } = render(
      <DatePicker
        today={T.today}
        locale="pt-AO"
        defaultMonth="2026-11-01"
        min="2026-11-05"
        max="2026-11-25"
        disabledDays={[0]}
      />
    );
    fireEvent.click(container.querySelector('.fkc-date-picker__toggle') as HTMLElement);
    expect(document.querySelector('[data-fkc-day="2026-11-04"]')!.getAttribute('aria-disabled')).toBe('true');
    expect(document.querySelector('[data-fkc-day="2026-11-26"]')!.getAttribute('aria-disabled')).toBe('true');
    expect(document.querySelector('[data-fkc-day="2026-11-08"]')!.getAttribute('aria-disabled')).toBe('true');
    expect(document.querySelector('[data-fkc-day="2026-11-12"]')!.hasAttribute('aria-disabled')).toBe(false);
  });
});

describe('DatePicker — error prop', () => {
  const wrap = () => document.querySelector('.fkc-date-picker__wrap') as HTMLElement;

  it('error true: aria-invalid is set, no message element', () => {
    render(<DatePicker today={T.today} locale="pt-AO" error />);
    expect(seg('day').getAttribute('aria-invalid')).toBe('true');
    expect(document.querySelector('.fkc-date-picker')!.hasAttribute('data-fkc-invalid')).toBe(true);
    expect(document.querySelector('.fkc-date-picker__error')).toBeNull();
    expect(wrap().hasAttribute('aria-describedby')).toBe(false);
  });

  it('errorMessage only: invalid and the message is shown and referenced by aria-describedby', () => {
    render(<DatePicker today={T.today} locale="pt-AO" errorMessage="Pick a date" />);
    expect(seg('day').getAttribute('aria-invalid')).toBe('true');
    expect(document.querySelector('.fkc-date-picker')!.hasAttribute('data-fkc-invalid')).toBe(true);
    const message = screen.getByText('Pick a date');
    expect(wrap().getAttribute('aria-describedby')).toBe(message.id);
  });

  it('error string only: message shown (backward compatible)', () => {
    render(<DatePicker today={T.today} locale="pt-AO" error="Required" />);
    expect(seg('day').getAttribute('aria-invalid')).toBe('true');
    const message = screen.getByText('Required');
    expect(wrap().getAttribute('aria-describedby')).toBe(message.id);
  });

  it('error true plus errorMessage: the message is shown (errorMessage wins)', () => {
    render(<DatePicker today={T.today} locale="pt-AO" error errorMessage="Fill this" />);
    expect(seg('day').getAttribute('aria-invalid')).toBe('true');
    const message = screen.getByText('Fill this');
    expect(wrap().getAttribute('aria-describedby')).toBe(message.id);
  });

  it('error false with no message: not invalid', () => {
    render(<DatePicker today={T.today} locale="pt-AO" error={false} />);
    expect(seg('day').hasAttribute('aria-invalid')).toBe(false);
    expect(document.querySelector('.fkc-date-picker')!.hasAttribute('data-fkc-invalid')).toBe(false);
    expect(wrap().hasAttribute('aria-describedby')).toBe(false);
    expect(document.querySelector('.fkc-date-picker__error')).toBeNull();
  });
});

describe('DatePicker — merged modes (T1020, T1215–T1218)', () => {
  it('mode="range" renders two fields and one shared calendar', () => {
    const { container } = render(
      <DatePicker
        mode="range"
        today={T.today}
        locale="pt-AO"
        defaultMonth="2026-11-01"
        value={{ start: '2026-11-10', end: '2026-11-20' }}
      />
    );
    const root = container.querySelector('.fkc-date-picker')!;
    expect(root.getAttribute('data-fkc-mode')).toBe('range');
    expect(container.querySelectorAll('.fkc-date-picker__field')).toHaveLength(2);
    expect(container.querySelector('[data-fkc-field="start"] [data-fkc-part="day"]')).toBeTruthy();
    expect(container.querySelector('[data-fkc-field="end"] [data-fkc-part="day"]')).toBeTruthy();
  });

  it('mode="range" commits the full range on each accepted step', () => {
    const onChange = vi.fn();
    const { container } = render(
      <DatePicker
        mode="range"
        today={T.today}
        locale="pt-AO"
        defaultMonth="2026-11-01"
        onChange={onChange}
      />
    );
    fireEvent.click(
      container.querySelector('[data-fkc-field="start"] .fkc-date-picker__toggle') as HTMLElement
    );
    fireEvent.click(document.querySelector('[data-fkc-day="2026-11-12"]') as HTMLElement);
    expect(onChange).toHaveBeenLastCalledWith({ start: '2026-11-12', end: null });
    fireEvent.click(document.querySelector('[data-fkc-day="2026-11-20"]') as HTMLElement);
    expect(onChange).toHaveBeenLastCalledWith({ start: '2026-11-12', end: '2026-11-20' });
  });

  it('mode="range" accepts presets shaped as { label, value }', () => {
    const onChange = vi.fn();
    render(
      <DatePicker
        mode="range"
        today={T.today}
        onChange={onChange}
        presets={[
          { label: 'Next week', value: { start: '2026-11-15', end: '2026-11-21' } }
        ]}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Next week' }));
    expect(onChange).toHaveBeenCalledWith({ start: '2026-11-15', end: '2026-11-21' });
  });

  it('mode="range" previews the span between the start and the hovered day', () => {
    const { container } = render(
      <DatePicker
        mode="range"
        today={T.today}
        locale="pt-AO"
        defaultMonth="2026-11-01"
        value={{ start: '2026-11-10', end: null }}
      />
    );
    fireEvent.click(
      container.querySelector('[data-fkc-field="start"] .fkc-date-picker__toggle') as HTMLElement
    );
    fireEvent.mouseEnter(document.querySelector('[data-fkc-day="2026-11-16"]') as HTMLElement);
    expect(document.querySelector('[data-fkc-day="2026-11-12"]')!.hasAttribute('data-fkc-range-preview')).toBe(true);
    expect(document.querySelector('[data-fkc-day="2026-11-16"]')!.hasAttribute('data-fkc-range-preview')).toBe(true);
    expect(document.querySelector('[data-fkc-day="2026-11-20"]')!.hasAttribute('data-fkc-range-preview')).toBe(false);
    fireEvent.mouseLeave(document.querySelector('.fkc-calendar') as HTMLElement);
    expect(document.querySelector('[data-fkc-day="2026-11-12"]')!.hasAttribute('data-fkc-range-preview')).toBe(false);
  });

  it('inline single mode is the old Calendar: grid only, no field or toggle', () => {
    const onChange = vi.fn();
    const { container } = render(
      <DatePicker inline today={T.today} defaultMonth="2026-11-01" value="2026-11-08" onChange={onChange} />
    );
    expect(container.querySelector('[role="grid"]')).toBeTruthy();
    expect(container.querySelectorAll('[data-fkc-part]')).toHaveLength(0);
    expect(container.querySelector('.fkc-date-picker__wrap')).toBeNull();
    expect(container.querySelector('.fkc-date-picker__toggle')).toBeNull();
    fireEvent.click(document.querySelector('[data-fkc-day="2026-11-12"]') as HTMLElement);
    expect(onChange).toHaveBeenCalledWith('2026-11-12');
  });

  it('firstDayOfWeek defaults from the locale (en-US Sunday, pt-AO Monday)', () => {
    const { container } = render(
      <DatePicker inline today={T.today} locale="en-US" defaultMonth="2026-11-01" />
    );
    expect(container.querySelector('.fkc-calendar__grid')!.getAttribute('data-fkc-first-day')).toBe('0');
    expect(container.querySelectorAll('[role="columnheader"]')[0]!.getAttribute('aria-label')).toBe('Sunday');
    cleanup();
    const { container: pt } = render(
      <DatePicker inline today={T.today} locale="pt-AO" defaultMonth="2026-11-01" />
    );
    expect(pt.querySelector('.fkc-calendar__grid')!.getAttribute('data-fkc-first-day')).toBe('1');
    expect(pt.querySelectorAll('[role="columnheader"]')[0]!.getAttribute('aria-label')).toBe(
      'segunda-feira'
    );
  });
});

describe('DatePicker — audit fixes', () => {
  const typeDate = (d: string, m: string, y: string) => {
    for (const [part, value] of [['day', d], ['month', m], ['year', y]] as const) {
      fireEvent.change(seg(part), { target: { value } });
    }
    fireEvent.keyDown(seg('year'), { key: 'Enter' });
  };

  it('a typed date outside min/max or in disabledDates is refused like the calendar does', () => {
    const onChange = vi.fn();
    render(<DatePicker min="2026-11-05" max="2026-11-20" disabledDates={['2026-11-10']} onChange={onChange} />);
    typeDate('01', '11', '2026');
    typeDate('25', '11', '2026');
    typeDate('10', '11', '2026');
    expect(onChange).not.toHaveBeenCalled();
    expect(seg('day').getAttribute('aria-invalid')).toBe('true');
    typeDate('12', '11', '2026');
    expect(onChange).toHaveBeenCalledWith('2026-11-12');
  });

  it('a disabled picker has a disabled clear button', () => {
    render(<DatePicker value="2026-11-12" clearable disabled />);
    expect((screen.getByRole('button', { name: /clear/i }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('puts required on one segment only, so one native error is raised', () => {
    const { container } = render(<DatePicker required />);
    expect(container.querySelectorAll('input.fkc-date-picker__segment[required]')).toHaveLength(1);
  });

  it('closes the popup when the picker becomes disabled', () => {
    const { rerender } = render(<DatePicker />);
    fireEvent.click(screen.getByRole('button', { name: /choose date/i }));
    expect(document.querySelector('.fkc-date-picker__panel')).toBeTruthy();
    rerender(<DatePicker disabled />);
    expect(document.querySelector('.fkc-date-picker__panel')).toBeNull();
  });
});

describe('DatePicker — customization contract', () => {
  it('applies config defaults and lets an explicit prop win', () => {
    const config = { components: { defaults: { DatePicker: { size: 'lg' } } } };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <DatePicker today={T.today} />
      </ForgeKCProvider>
    );
    expect(document.querySelector('.fkc-date-picker')!.getAttribute('data-fkc-size')).toBe('lg');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <DatePicker today={T.today} size="sm" />
      </ForgeKCProvider>
    );
    expect(document.querySelector('.fkc-date-picker')!.getAttribute('data-fkc-size')).toBe('sm');
  });

  it('puts classNames.wrap on the wrap and styles.segment on the segment', () => {
    render(
      <DatePicker
        today={T.today}
        classNames={{ wrap: 'named-wrap' }}
        styles={{ segment: { color: 'red' } }}
      />
    );
    const wrap = document.querySelector('.fkc-date-picker__wrap') as HTMLElement;
    expect(wrap.className).toBe('fkc-date-picker__wrap named-wrap');
    expect((seg('day') as HTMLElement).style.color).toBe('red');
  });

  it('unstyled removes the fkc-* classes but keeps data attributes and consumer classes', () => {
    const { container } = render(<DatePicker today={T.today} unstyled className="app-date" />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toBe('app-date');
    expect(root.hasAttribute('data-fkc-size')).toBe(true);
    expect(container.querySelector('.fkc-date-picker__wrap')).toBeNull();
  });

  it('puts style and the remaining DOM props on the root', () => {
    render(<DatePicker today={T.today} data-testid="dp-root" style={{ width: '12rem' }} />);
    const root = screen.getByTestId('dp-root') as HTMLElement;
    expect(root.tagName).toBe('DIV');
    expect(root.style.width).toBe('12rem');
    expect(root.className).toContain('fkc-date-picker');
  });
});
