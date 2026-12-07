/**
 * Spec tests — DatePicker mode="range" (spec/components/DatePicker.md)
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, cleanup, fireEvent, screen } from '@testing-library/react';
import { ForgeKCProvider, DatePicker, type DateRange } from '../src';

afterEach(cleanup);

const T = { today: '2026-11-20' };
const field = (container: HTMLElement, which: 'start' | 'end') =>
  container.querySelector(`.fkc-date-picker__field[data-fkc-field="${which}"]`)!;
const seg = (container: HTMLElement, which: 'start' | 'end', part: 'day' | 'month' | 'year') =>
  field(container, which).querySelector(`[data-fkc-part="${part}"]`) as HTMLInputElement;
const typeIn = (
  container: HTMLElement,
  which: 'start' | 'end',
  values: { day: string; month: string; year: string }
) => {
  for (const part of ['day', 'month', 'year'] as const) {
    fireEvent.change(seg(container, which, part), { target: { value: values[part] } });
  }
};
const openFrom = (container: HTMLElement, which: 'start' | 'end') =>
  fireEvent.click(field(container, which).querySelector('.fkc-date-picker__toggle') as HTMLElement);
const lastArg = <T,>(mock: ReturnType<typeof vi.fn>): T => mock.mock.calls.at(-1)![0] as T;

describe('DatePicker range — fields (spec rules 1-2)', () => {
  it('two groups in the locale order, labelled from the context keys', () => {
    const { container } = render(
      <ForgeKCProvider
        texts={{ 'datepicker.start': 'Início', 'datepicker.end': 'Fim' }}
      >
        <DatePicker mode="range"
          today={T.today}
          locale="pt-AO"
          value={{ start: '2026-11-08', end: '2026-11-12' }}
        />
      </ForgeKCProvider>
    );
    expect(field(container, 'start').getAttribute('aria-label')).toBe('Início');
    expect(field(container, 'end').getAttribute('aria-label')).toBe('Fim');
    const startParts = [...field(container, 'start').querySelectorAll('[data-fkc-part]')].map((el) =>
      el.getAttribute('data-fkc-part')
    );
    expect(startParts).toEqual(['day', 'month', 'year']); // pt-AO = DMY
    expect(seg(container, 'start', 'day').value).toBe('08');
    expect(seg(container, 'start', 'month').value).toBe('11');
    expect(seg(container, 'start', 'year').value).toBe('2026');
    expect(seg(container, 'end', 'day').value).toBe('12');
    // segment names are shared with DatePicker
    expect(seg(container, 'start', 'day').getAttribute('aria-label')).toBe('Day');
    // en reorders to MDY in both fields
    cleanup();
    const { container: en } = render(
      <DatePicker mode="range" today={T.today} locale="en" value={{ start: '2026-11-08', end: null }} />
    );
    const enParts = [...field(en, 'start').querySelectorAll('[data-fkc-part]')].map((el) =>
      el.getAttribute('data-fkc-part')
    );
    expect(enParts).toEqual(['month', 'day', 'year']);
  });

  it('typing start then end commits both values (full value per step)', () => {
    const onChange = vi.fn();
    const { container } = render(
      <DatePicker mode="range" today={T.today} locale="pt-AO" onChange={onChange} />
    );
    typeIn(container, 'start', { day: '10', month: '11', year: '2026' });
    expect(lastArg<DateRange>(onChange)).toEqual({ start: '2026-11-10', end: null });
    typeIn(container, 'end', { day: '14', month: '11', year: '2026' });
    expect(lastArg<DateRange>(onChange)).toEqual({ start: '2026-11-10', end: '2026-11-14' });
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(seg(container, 'start', 'day').value).toBe('10');
    expect(seg(container, 'end', 'day').value).toBe('14');
  });

  it('typed end before start: visible error, no onChange, never corrected', () => {
    const onChange = vi.fn();
    const { container } = render(
      <DatePicker mode="range"
        today={T.today}
        locale="pt-AO"
        value={{ start: '2026-11-10', end: '2026-11-20' }}
        onChange={onChange}
      />
    );
    typeIn(container, 'end', { day: '05', month: '11', year: '2026' });
    fireEvent.keyDown(seg(container, 'end', 'year'), { key: 'Enter' });
    expect(onChange).not.toHaveBeenCalled();
    expect(container.querySelector('.fkc-date-picker--range')!.hasAttribute('data-fkc-invalid')).toBe(true);
    expect(seg(container, 'end', 'day').getAttribute('aria-invalid')).toBe('true');
    expect(seg(container, 'end', 'day').value).toBe('05');
  });

  it('Escape reverts only the edited field', () => {
    const onChange = vi.fn();
    const { container } = render(
      <DatePicker mode="range"
        today={T.today}
        locale="pt-AO"
        value={{ start: '2026-11-10', end: '2026-11-20' }}
        onChange={onChange}
      />
    );
    fireEvent.change(seg(container, 'start', 'day'), { target: { value: '99' } });
    fireEvent.keyDown(seg(container, 'start', 'day'), { key: 'Escape' });
    expect(seg(container, 'start', 'day').value).toBe('10');
    expect(seg(container, 'end', 'day').value).toBe('20');
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('DatePicker range — shared calendar (spec rules 3-5)', () => {
  it('from the start toggle: two clicks (start, then end) with focus back on the end field', () => {
    const onChange = vi.fn();
    const { container } = render(
      <DatePicker mode="range" today={T.today} locale="pt-AO" defaultMonth="2026-11-01" onChange={onChange} />
    );
    openFrom(container, 'start');
    expect(document.querySelector('[role="grid"]')).toBeTruthy();
    fireEvent.click(document.querySelector('[data-fkc-day="2026-11-12"]') as HTMLElement);
    expect(lastArg<DateRange>(onChange)).toEqual({ start: '2026-11-12', end: null });
    expect(document.querySelector('[role="grid"]')).toBeTruthy(); // still open, picking the end
    fireEvent.click(document.querySelector('[data-fkc-day="2026-11-20"]') as HTMLElement);
    expect(lastArg<DateRange>(onChange)).toEqual({ start: '2026-11-12', end: '2026-11-20' });
    expect(document.querySelector('[role="grid"]')).toBeNull();
    expect(seg(container, 'start', 'day').value).toBe('12');
    expect(seg(container, 'end', 'day').value).toBe('20');
    expect(document.activeElement).toBe(seg(container, 'end', 'day'));
  });

  it('first click from the start clears an end that would break the order', () => {
    const onChange = vi.fn();
    const { container } = render(
      <DatePicker mode="range"
        today={T.today}
        locale="pt-AO"
        defaultMonth="2026-11-01"
        value={{ start: '2026-11-05', end: '2026-11-20' }}
        onChange={onChange}
      />
    );
    openFrom(container, 'start');
    fireEvent.click(document.querySelector('[data-fkc-day="2026-11-25"]') as HTMLElement);
    expect(lastArg<DateRange>(onChange)).toEqual({ start: '2026-11-25', end: null });
  });

  it('from the end toggle: a single click sets the end and widens when earlier', () => {
    const onChange = vi.fn();
    const { container } = render(
      <DatePicker mode="range"
        today={T.today}
        locale="pt-AO"
        defaultMonth="2026-11-01"
        value={{ start: '2026-11-10', end: '2026-11-20' }}
        onChange={onChange}
      />
    );
    openFrom(container, 'end');
    fireEvent.click(document.querySelector('[data-fkc-day="2026-11-15"]') as HTMLElement);
    expect(lastArg<DateRange>(onChange)).toEqual({ start: '2026-11-10', end: '2026-11-15' });
    expect(document.querySelector('[role="grid"]')).toBeNull();

    openFrom(container, 'end');
    fireEvent.click(document.querySelector('[data-fkc-day="2026-11-05"]') as HTMLElement);
    expect(lastArg<DateRange>(onChange)).toEqual({ start: '2026-11-05', end: '2026-11-15' });
    expect(document.activeElement).toBe(seg(container, 'start', 'day'));
  });

  it('Escape inside the calendar closes it and returns focus to the toggle (LayerStack)', () => {
    const { container } = render(<DatePicker mode="range" today={T.today} locale="pt-AO" />);
    openFrom(container, 'start');
    expect(document.querySelector('[role="grid"]')).toBeTruthy();
    fireEvent.keyDown(document.querySelector('.fkc-calendar__day[tabindex="0"]') as HTMLElement, {
      key: 'Escape'
    });
    expect(document.querySelector('[role="grid"]')).toBeNull();
    const toggle = field(container, 'start').querySelector('.fkc-date-picker__toggle') as HTMLElement;
    expect(document.activeElement).toBe(toggle);
  });

  it('min/max/disabledDays are forwarded to the calendar', () => {
    const { container } = render(
      <DatePicker mode="range"
        today={T.today}
        locale="pt-AO"
        defaultMonth="2026-11-01"
        min="2026-11-05"
        max="2026-11-25"
        disabledDays={[0]}
      />
    );
    openFrom(container, 'start');
    expect(document.querySelector('[data-fkc-day="2026-11-04"]')!.getAttribute('aria-disabled')).toBe('true');
    expect(document.querySelector('[data-fkc-day="2026-11-26"]')!.getAttribute('aria-disabled')).toBe('true');
    expect(document.querySelector('[data-fkc-day="2026-11-08"]')!.getAttribute('aria-disabled')).toBe('true');
    expect(document.querySelector('[data-fkc-day="2026-11-12"]')!.hasAttribute('aria-disabled')).toBe(false);
  });
});

describe('DatePicker range — clear, presets, disabled, inline (rules 6-9)', () => {
  it('clear empties both fields and closes the popover', () => {
    const onChange = vi.fn();
    const { container } = render(
      <DatePicker mode="range"
        today={T.today}
        locale="pt-AO"
        value={{ start: '2026-11-10', end: '2026-11-20' }}
        onChange={onChange}
      />
    );
    openFrom(container, 'start'); // open so we can also assert it closes
    fireEvent.click(container.querySelector('.fkc-date-picker__clear') as HTMLElement);
    expect(onChange).toHaveBeenLastCalledWith({ start: null, end: null });
    expect(seg(container, 'start', 'day').value).toBe('');
    expect(seg(container, 'end', 'day').value).toBe('');
    expect(document.querySelector('[role="grid"]')).toBeNull();
    expect(container.querySelector('.fkc-date-picker__clear')).toBeNull();
  });

  it('presets (consumer labels) fill both fields and emit the range', () => {
    const onChange = vi.fn();
    const { container } = render(
      <DatePicker mode="range"
        today={T.today}
        locale="pt-AO"
        onChange={onChange}
        presets={[{ label: 'Next 7 days', value: { start: '2026-11-15', end: '2026-11-21' } }]}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Next 7 days' }));
    expect(lastArg<DateRange>(onChange)).toEqual({ start: '2026-11-15', end: '2026-11-21' });
    expect(seg(container, 'start', 'day').value).toBe('15');
    expect(seg(container, 'end', 'day').value).toBe('21');
  });

  it('disabled: every segment and toggle is disabled, no popover opens', () => {
    const { container } = render(
      <DatePicker mode="range"
        today={T.today}
        locale="pt-AO"
        value={{ start: '2026-11-10', end: '2026-11-20' }}
        disabled
      />
    );
    expect(seg(container, 'start', 'day').disabled).toBe(true);
    expect(seg(container, 'end', 'year').disabled).toBe(true);
    const toggle = field(container, 'start').querySelector('.fkc-date-picker__toggle') as HTMLButtonElement;
    expect(toggle.disabled).toBe(true);
    expect(container.querySelector('.fkc-date-picker--range')!.hasAttribute('data-fkc-disabled')).toBe(true);
    fireEvent.click(toggle);
    expect(document.querySelector('[role="grid"]')).toBeNull();
  });

  it('inline renders the calendar without a popover and hides the toggles', () => {
    const { container } = render(
      <DatePicker mode="range" today={T.today} locale="pt-AO" inline defaultMonth="2026-11-01" />
    );
    expect(container.querySelector('.fkc-date-picker--range')!.hasAttribute('data-fkc-inline')).toBe(true);
    expect(document.querySelector('[role="grid"]')).toBeTruthy();
    expect(container.querySelectorAll('.fkc-date-picker__toggle')).toHaveLength(0);
    // picking works the same
    fireEvent.click(document.querySelector('[data-fkc-day="2026-11-12"]') as HTMLElement);
    expect(document.querySelector('[role="grid"]')).toBeTruthy();
  });
});

describe('DatePicker range — audit fixes', () => {
  const presets = [{ label: 'Week', value: { start: '2026-11-16', end: '2026-11-22' } }];

  it('a disabled control ignores presets and has disabled clear and preset buttons', () => {
    const onChange = vi.fn();
    render(
      <DatePicker mode="range" today={T.today} disabled clearable presets={presets} value={{ start: '2026-11-01', end: '2026-11-05' }} onChange={onChange} />
    );
    expect((screen.getByRole('button', { name: 'Week' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: /clear/i }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Week' }));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('picking the end first starts the range instead of reporting an end-only value', () => {
    const onChange = vi.fn();
    const { container } = render(
      <DatePicker mode="range" today={T.today} defaultMonth="2026-11-01" onChange={onChange} />
    );
    openFrom(container, 'end');
    fireEvent.click(document.querySelector('[data-fkc-day="2026-11-20"]') as HTMLElement);
    expect(lastArg<DateRange>(onChange)).toEqual({ start: '2026-11-20', end: null });
  });

  it('clear keeps focus inside the control', () => {
    const { container } = render(
      <DatePicker mode="range" today={T.today} clearable value={{ start: '2026-11-01', end: '2026-11-05' }} onChange={() => {}} />
    );
    fireEvent.click(screen.getByRole('button', { name: /clear/i }));
    expect(container.contains(document.activeElement)).toBe(true);
    expect(document.activeElement).not.toBe(document.body);
  });
});

describe('DatePicker range — customization contract', () => {
  it('applies config defaults and lets an explicit prop win', () => {
    const config = { components: { defaults: { DatePicker: { size: 'lg' } } } };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <DatePicker mode="range" today={T.today} />
      </ForgeKCProvider>
    );
    expect(document.querySelector('.fkc-date-picker--range')!.getAttribute('data-fkc-size')).toBe('lg');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <DatePicker mode="range" today={T.today} size="sm" />
      </ForgeKCProvider>
    );
    expect(document.querySelector('.fkc-date-picker--range')!.getAttribute('data-fkc-size')).toBe('sm');
  });

  it('puts classNames.preset on the preset buttons', () => {
    const { container } = render(
      <DatePicker mode="range"
        today={T.today}
        presets={[{ label: 'Week', value: { start: '2026-11-16', end: '2026-11-22' } }]}
        classNames={{ preset: 'my-preset' }}
      />
    );
    const preset = container.querySelector('.fkc-date-picker__preset') as HTMLElement;
    expect(preset.classList.contains('my-preset')).toBe(true);
  });

  it('unstyled removes the fkc-date-range-picker base class but keeps consumer classes and data attributes', () => {
    const { container } = render(
      <DatePicker mode="range" today={T.today} unstyled className="app-range" />
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).not.toContain('fkc-date-range-picker');
    expect(root.className).toContain('app-range');
    expect(root.getAttribute('data-fkc-size')).toBe('md');
  });

  it('puts style on the root', () => {
    const { container } = render(<DatePicker mode="range" today={T.today} style={{ marginTop: 4 }} />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.style.marginTop).toBe('4px');
  });
});
