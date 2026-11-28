/**
 * Spec tests — TimePicker (spec/components/TimePicker.md; contract: src/TimePicker/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import { ForgeKCProvider, TimePicker } from '../src';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
});

const segments = () => screen.getAllByRole('spinbutton');
const part = (name: string) => segments().find((node) => node.getAttribute('aria-label') === name)!;

describe('TimePicker — segments and group', () => {
  it('renders a group with one spin-like segment per part', () => {
    render(<TimePicker label="Start time" />);
    const group = screen.getByRole('group', { name: 'Start time' });
    expect(group.className).toContain('fkc-time-picker');
    expect(group.getAttribute('data-fkc-size')).toBe('md');
    expect(segments()).toHaveLength(2);
    expect(screen.getByRole('spinbutton', { name: 'Hours' })).toBeTruthy();
    expect(screen.getByRole('spinbutton', { name: 'Minutes' })).toBeTruthy();
  });

  it('falls back to the registry group name and shows placeholders', () => {
    render(<TimePicker />);
    expect(screen.getByRole('group', { name: 'Time' })).toBeTruthy();
    expect(screen.getByRole('spinbutton', { name: 'Hours' }).textContent).toBe('hh');
    expect(screen.getByRole('spinbutton', { name: 'Minutes' }).textContent).toBe('mm');
  });

  it('exposes aria-valuenow/min/max on every segment', () => {
    render(<TimePicker label="Start time" defaultValue="09:30" />);
    const hours = part('Hours');
    const minutes = part('Minutes');
    expect(hours.getAttribute('role')).toBe('spinbutton');
    expect(hours.getAttribute('tabindex')).toBe('0');
    expect(hours.getAttribute('aria-valuemin')).toBe('0');
    expect(hours.getAttribute('aria-valuemax')).toBe('23');
    expect(hours.getAttribute('aria-valuenow')).toBe('9');
    expect(minutes.getAttribute('aria-valuemin')).toBe('0');
    expect(minutes.getAttribute('aria-valuemax')).toBe('59');
    expect(minutes.getAttribute('aria-valuenow')).toBe('30');
  });

  it('adds seconds and AM/PM segments when requested', () => {
    const { unmount } = render(<TimePicker label="Time" seconds defaultValue="09:30:45" />);
    expect(segments()).toHaveLength(3);
    expect(part('Seconds').textContent).toBe('45');
    unmount();

    render(<TimePicker label="Time" format="12h" defaultValue="13:05" />);
    expect(segments()).toHaveLength(3);
    expect(part('Hours').getAttribute('aria-valuemin')).toBe('1');
    expect(part('Hours').getAttribute('aria-valuemax')).toBe('12');
    expect(part('Hours').textContent).toBe('01');
    expect(part('AM/PM').getAttribute('aria-valuemax')).toBe('1');
    expect(part('AM/PM').getAttribute('aria-valuenow')).toBe('1');
    expect(part('AM/PM').getAttribute('aria-valuetext')).toBe('PM');
  });
});

describe('TimePicker — typing and keyboard', () => {
  it('typing digits fills a segment and advances after two digits', () => {
    const onChange = vi.fn();
    render(<TimePicker label="Start time" onChange={onChange} />);
    const hours = part('Hours');
    const minutes = part('Minutes');

    fireEvent.keyDown(hours, { key: '0' });
    expect(hours.textContent).toBe('0');
    // T1219: an incomplete value does not emit null on every keystroke.
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.keyDown(hours, { key: '9' });
    expect(hours.textContent).toBe('09');
    expect(document.activeElement).toBe(minutes);

    fireEvent.keyDown(minutes, { key: '3' });
    fireEvent.keyDown(minutes, { key: '0' });
    expect(onChange).toHaveBeenLastCalledWith('09:30');
  });

  it('ArrowUp and ArrowDown wrap around', () => {
    const { unmount } = render(<TimePicker label="Start time" defaultValue="23:00" />);
    const hours = part('Hours');
    fireEvent.keyDown(hours, { key: 'ArrowUp' });
    expect(hours.textContent).toBe('00');
    fireEvent.keyDown(hours, { key: 'ArrowDown' });
    expect(hours.textContent).toBe('23');
    unmount();

    render(<TimePicker label="Empty" />);
    const emptyHours = screen.getByRole('spinbutton', { name: 'Hours' });
    fireEvent.keyDown(emptyHours, { key: 'ArrowDown' });
    expect(emptyHours.textContent).toBe('23');
  });

  it('minutes move by step', () => {
    const onChange = vi.fn();
    render(<TimePicker label="Start time" defaultValue="09:55" step={5} onChange={onChange} />);
    fireEvent.keyDown(part('Minutes'), { key: 'ArrowUp' });
    expect(part('Minutes').textContent).toBe('00');
    expect(onChange).toHaveBeenLastCalledWith('09:00');
  });

  it('Left and Right move between segments, mirrored in RTL', () => {
    render(<TimePicker label="Start time" defaultValue="09:30" />);
    const hours = part('Hours');
    const minutes = part('Minutes');
    hours.focus();
    fireEvent.keyDown(hours, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(minutes);
    fireEvent.keyDown(minutes, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(hours);

    cleanup();
    render(
      <div dir="rtl">
        <TimePicker label="Start time" defaultValue="09:30" />
      </div>
    );
    const rtlHours = part('Hours');
    const rtlMinutes = part('Minutes');
    rtlHours.focus();
    fireEvent.keyDown(rtlHours, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(rtlMinutes);
    fireEvent.keyDown(rtlMinutes, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(rtlHours);
  });

  it('Backspace clears a segment', () => {
    const onChange = vi.fn();
    render(<TimePicker label="Start time" defaultValue="09:30" onChange={onChange} />);
    const hours = part('Hours');
    fireEvent.keyDown(hours, { key: 'Backspace' });
    expect(hours.textContent).toBe('hh');
    expect(onChange).toHaveBeenLastCalledWith(null);
  });
});

describe('TimePicker — value and range', () => {
  it('onChange waits for a complete value while a segment is empty', () => {
    const onChange = vi.fn();
    render(<TimePicker label="Start time" onChange={onChange} />);
    const minutes = part('Minutes');
    fireEvent.keyDown(minutes, { key: '0' });
    fireEvent.keyDown(minutes, { key: '5' });
    expect(onChange).not.toHaveBeenCalled();
    expect(part('Minutes').textContent).toBe('05');
    fireEvent.keyDown(part('Hours'), { key: '0' });
    fireEvent.keyDown(part('Hours'), { key: '9' });
    expect(onChange).toHaveBeenLastCalledWith('09:05');
  });

  it('onChange is null outside min and max', () => {
    const onChange = vi.fn();
    render(
      <TimePicker
        label="Start time"
        defaultValue="09:00"
        min="08:00"
        max="09:00"
        onChange={onChange}
      />
    );
    const hours = part('Hours');
    fireEvent.keyDown(hours, { key: 'ArrowDown' });
    expect(onChange).toHaveBeenLastCalledWith('08:00');
    fireEvent.keyDown(hours, { key: 'ArrowUp' });
    expect(onChange).toHaveBeenLastCalledWith('09:00');
    fireEvent.keyDown(hours, { key: 'ArrowUp' });
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it('normalises a 12-hour value to 24 hours', () => {
    const onChange = vi.fn();
    render(<TimePicker label="Start time" format="12h" defaultValue="01:05" onChange={onChange} />);
    fireEvent.keyDown(part('AM/PM'), { key: 'ArrowUp' });
    expect(onChange).toHaveBeenLastCalledWith('13:05');
  });

  it('value is controlled and follows the parent', () => {
    const onChange = vi.fn();
    const { rerender } = render(<TimePicker label="Start time" value="09:30" onChange={onChange} />);
    expect(part('Hours').textContent).toBe('09');
    rerender(<TimePicker label="Start time" value="13:05" onChange={onChange} />);
    expect(part('Hours').textContent).toBe('13');
    expect(part('Minutes').textContent).toBe('05');
  });

  it('a hidden input with name carries the value for forms', () => {
    const { container } = render(<TimePicker name="start" defaultValue="09:30" />);
    const hidden = container.querySelector('input[type="hidden"]') as HTMLInputElement;
    expect(hidden).toBeTruthy();
    expect(hidden.name).toBe('start');
    expect(hidden.value).toBe('09:30');
    fireEvent.keyDown(part('Hours'), { key: 'ArrowUp' });
    expect(hidden.value).toBe('10:30');
  });

  it('omits the hidden input without a name', () => {
    const { container } = render(<TimePicker defaultValue="09:30" />);
    expect(container.querySelector('input[type="hidden"]')).toBeNull();
  });
});

describe('TimePicker — states', () => {
  it('hint and error are described by the group', () => {
    render(<TimePicker label="Start time" hint="Office hours" error />);
    const group = screen.getByRole('group');
    expect(screen.getByText('Office hours').className).toContain('fkc-time-picker__hint');
    expect(group.hasAttribute('data-fkc-invalid')).toBe(true);
    expect(group.getAttribute('aria-describedby')).toBeTruthy();
  });

  it('errorMessage takes precedence over the error string', () => {
    render(<TimePicker label="Start time" error="Too early" errorMessage="Pick a later time" />);
    expect(screen.getByText('Pick a later time').className).toContain('fkc-time-picker__error');
    expect(screen.queryByText('Too early')).toBeNull();
  });

  it('disabled blocks the keyboard and removes segments from the tab order', () => {
    const onChange = vi.fn();
    render(<TimePicker label="Start time" defaultValue="09:30" disabled onChange={onChange} />);
    const group = screen.getByRole('group');
    const hours = part('Hours');
    expect(group.hasAttribute('data-fkc-disabled')).toBe(true);
    expect(hours.getAttribute('tabindex')).toBe('-1');
    expect(hours.getAttribute('aria-disabled')).toBe('true');
    fireEvent.keyDown(hours, { key: 'ArrowUp' });
    expect(hours.textContent).toBe('09');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('required is set on the segments, not on the group (aria-required is not allowed on role=group)', () => {
    render(<TimePicker label="Start time" required />);
    expect(screen.getByRole('group').hasAttribute('aria-required')).toBe(false);
    for (const segment of screen.getAllByRole('spinbutton')) expect(segment.getAttribute('aria-required')).toBe('true');
  });

  it('size maps to the data attribute', () => {
    const { rerender } = render(<TimePicker label="Start time" size="sm" />);
    expect(screen.getByRole('group').getAttribute('data-fkc-size')).toBe('sm');
    rerender(<TimePicker label="Start time" size="lg" />);
    expect(screen.getByRole('group').getAttribute('data-fkc-size')).toBe('lg');
  });
});

describe('TimePicker — audit fixes', () => {
  it('a disabled picker does not submit its value', () => {
    const { container } = render(<TimePicker label="Start" name="start" defaultValue="09:30" disabled />);
    expect((container.querySelector('input[type="hidden"]') as HTMLInputElement).disabled).toBe(true);
  });
});

describe('TimePicker — T1219 clearable', () => {
  it('clears the value and emits null', () => {
    const onChange = vi.fn();
    render(<TimePicker label="Start" defaultValue="09:30" onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: /clear/i }));
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(part('Hours').textContent).toBe('hh');
    expect(part('Minutes').textContent).toBe('mm');
  });

  it('does not render a clear button without content or when clearable is false', () => {
    const { rerender } = render(<TimePicker label="Start" />);
    expect(screen.queryByRole('button', { name: /clear/i })).toBeNull();
    rerender(<TimePicker label="Start" defaultValue="09:30" clearable={false} />);
    expect(screen.queryByRole('button', { name: /clear/i })).toBeNull();
  });

  it('honours the texts override and disables the button when disabled', () => {
    render(
      <TimePicker
        label="Start"
        defaultValue="09:30"
        disabled
        texts={{ clear: 'Apagar hora' }}
      />
    );
    const clear = screen.getByRole('button', { name: 'Apagar hora' }) as HTMLButtonElement;
    expect(clear.disabled).toBe(true);
  });
});

describe('TimePicker — customization contract', () => {
  it('applies config defaults and lets an explicit prop win', () => {
    const config = { components: { defaults: { TimePicker: { size: 'lg' } } } };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <TimePicker />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('group').getAttribute('data-fkc-size')).toBe('lg');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <TimePicker size="sm" />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('group').getAttribute('data-fkc-size')).toBe('sm');
  });

  it('puts classNames.segment on a segment and styles.wrap on the wrap', () => {
    render(
      <TimePicker
        label="Start"
        classNames={{ segment: 'named-segment' }}
        styles={{ wrap: { padding: '4px' } }}
      />
    );
    expect(part('Hours').className).toBe('fkc-time-picker__segment named-segment');
    expect((document.querySelector('.fkc-time-picker__wrap') as HTMLElement).style.padding).toBe(
      '4px'
    );
  });

  it('unstyled removes the fkc-* classes but keeps data attributes and consumer classes', () => {
    render(<TimePicker unstyled className="app-time" />);
    const root = screen.getByRole('group');
    expect(root.className).toBe('app-time');
    expect(root.hasAttribute('data-fkc-size')).toBe(true);
    expect(document.querySelector('.fkc-time-picker__wrap')).toBeNull();
  });

  it('puts style and the remaining DOM props on the root', () => {
    render(<TimePicker label="Start" data-testid="time-root" style={{ width: '12rem' }} />);
    const root = screen.getByTestId('time-root') as HTMLElement;
    expect(root.tagName).toBe('DIV');
    expect(root.style.width).toBe('12rem');
    expect(root.className).toContain('fkc-time-picker');
  });
});

describe('TimePicker — selectable popup columns (TP1)', () => {
  const openPopup = () => {
    const toggle = screen.getByRole('button', { name: 'Choose time' });
    fireEvent.click(toggle);
    return toggle;
  };
  const listboxes = () => screen.getAllByRole('listbox');
  const column = (name: string) =>
    screen.getByRole('listbox', { name }) as HTMLElement;

  it('opens from the clock button with scrollable hours and minutes columns', () => {
    Object.defineProperty(Element.prototype, 'scrollIntoView', {
      configurable: true,
      value: vi.fn()
    });
    render(<TimePicker label="Start" defaultValue="09:30" />);
    const toggle = openPopup();

    expect(toggle.getAttribute('aria-haspopup')).toBe('dialog');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('dialog', { name: 'Start' })).toBeTruthy();
    expect(listboxes().map((node) => node.getAttribute('aria-label'))).toEqual([
      'Hours',
      'Minutes'
    ]);
    expect(within(column('Hours')).getAllByRole('option')).toHaveLength(24);
    expect(within(column('Minutes')).getAllByRole('option')).toHaveLength(60);
    expect(
      within(column('Hours')).getByRole('option', { name: '09' }).getAttribute('aria-selected')
    ).toBe('true');
    expect(
      within(column('Minutes')).getByRole('option', { name: '30' }).getAttribute('aria-selected')
    ).toBe('true');
    // The selected item is scrolled to the middle of each column on open.
    expect(
      (Element.prototype.scrollIntoView as ReturnType<typeof vi.fn>).mock.calls.length
    ).toBeGreaterThanOrEqual(2);
  });

  it('adds seconds and AM/PM columns in the 12-hour format', () => {
    render(<TimePicker label="Start" format="12h" seconds defaultValue="13:05:45" />);
    openPopup();
    expect(listboxes().map((node) => node.getAttribute('aria-label'))).toEqual([
      'Hours',
      'Minutes',
      'Seconds',
      'AM/PM'
    ]);
    expect(within(column('Hours')).getAllByRole('option')).toHaveLength(12);
    expect(within(column('Seconds')).getAllByRole('option')).toHaveLength(60);
    expect(within(column('AM/PM')).getAllByRole('option')).toHaveLength(2);
    expect(within(column('AM/PM')).getByRole('option', { name: 'PM' }).getAttribute('aria-selected')).toBe(
      'true'
    );
  });

  it('clicking an item chooses it, keeps the popup open and syncs the field', () => {
    const onChange = vi.fn();
    render(<TimePicker label="Start" defaultValue="09:30" onChange={onChange} />);
    openPopup();

    fireEvent.click(within(column('Hours')).getByRole('option', { name: '10' }));
    expect(part('Hours').textContent).toBe('10');
    expect(onChange).toHaveBeenLastCalledWith('10:30');
    expect(screen.getByRole('dialog', { name: 'Start' })).toBeTruthy();

    fireEvent.click(within(column('Minutes')).getByRole('option', { name: '45' }));
    expect(part('Minutes').textContent).toBe('45');
    expect(onChange).toHaveBeenLastCalledWith('10:45');
  });

  it('arrow keys move within a column, Enter confirms and Escape cancels', () => {
    const onChange = vi.fn();
    render(<TimePicker label="Start" defaultValue="09:30" onChange={onChange} />);
    openPopup();

    const hours = column('Hours');
    const nine = within(hours).getByRole('option', { name: '09' });
    nine.focus();
    fireEvent.keyDown(nine, { key: 'ArrowDown' });
    const ten = within(hours).getByRole('option', { name: '10' });
    expect(document.activeElement).toBe(ten);
    expect(ten.getAttribute('aria-selected')).toBe('true');
    expect(part('Hours').textContent).toBe('10');
    expect(onChange).toHaveBeenLastCalledWith('10:30');

    // Every column owns exactly one tab stop; Tab walks through them in order.
    const stops = [...document.querySelectorAll<HTMLElement>('[data-fkc-time-option][tabindex="0"]')];
    expect(stops).toHaveLength(2);
    expect(stops[0]!.closest('[role="listbox"]')).toBe(column('Hours'));
    expect(stops[1]!.closest('[role="listbox"]')).toBe(column('Minutes'));

    fireEvent.keyDown(ten, { key: 'Tab' });
    const thirty = within(column('Minutes')).getByRole('option', { name: '30' });
    expect(document.activeElement).toBe(thirty);
    fireEvent.keyDown(thirty, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(ten);

    fireEvent.keyDown(ten, { key: 'Enter' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(part('Hours'));
    expect(part('Hours').textContent).toBe('10'); // Enter confirmed 10:30

    // Reopen, change a value and cancel: the field returns to the value at open.
    openPopup();
    fireEvent.click(within(column('Hours')).getByRole('option', { name: '11' }));
    expect(onChange).toHaveBeenLastCalledWith('11:30');
    fireEvent.keyDown(within(column('Hours')).getByRole('option', { name: '11' }), {
      key: 'Escape'
    });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(part('Hours').textContent).toBe('10');
    expect(onChange).toHaveBeenLastCalledWith('10:30');
    expect(document.activeElement).toBe(part('Hours'));
  });

  it('step limits the minutes column and min/max disable items', () => {
    render(
      <TimePicker
        label="Start"
        defaultValue="09:30"
        step={15}
        min="09:00"
        max="10:00"
      />
    );
    openPopup();
    const minutes = within(column('Minutes')).getAllByRole('option');
    expect(minutes.map((node) => node.textContent)).toEqual(['00', '15', '30', '45']);
    expect(within(column('Minutes')).getByRole('option', { name: '30' }).getAttribute('aria-selected')).toBe(
      'true'
    );

    const hours = column('Hours');
    expect((within(hours).getByRole('option', { name: '08' }) as HTMLButtonElement).disabled).toBe(true);
    expect((within(hours).getByRole('option', { name: '09' }) as HTMLButtonElement).disabled).toBe(false);
    expect((within(hours).getByRole('option', { name: '11' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(within(hours).getByRole('option', { name: '08' }));
    expect(part('Hours').textContent).toBe('09');
  });

  it('Alt+ArrowDown opens the popup from the field', () => {
    render(<TimePicker label="Start" defaultValue="09:30" />);
    fireEvent.keyDown(part('Hours'), { key: 'ArrowDown', altKey: true });
    expect(screen.getByRole('dialog', { name: 'Start' })).toBeTruthy();
    expect(document.activeElement).toBe(
      within(column('Hours')).getByRole('option', { name: '09' })
    );
  });

  it('Now selects the current time, rounded to the minute step', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 27, 14, 27, 0));
    const onChange = vi.fn();
    render(<TimePicker label="Start" step={5} onChange={onChange} />);
    openPopup();
    fireEvent.click(screen.getByRole('button', { name: 'Now' }));
    expect(part('Hours').textContent).toBe('14');
    expect(part('Minutes').textContent).toBe('25');
    expect(onChange).toHaveBeenLastCalledWith('14:25');
  });

  it('keeps the popup closed when disabled or read-only', () => {
    const { rerender } = render(<TimePicker label="Start" disabled defaultValue="09:30" />);
    const toggle = screen.getByRole('button', { name: 'Choose time' }) as HTMLButtonElement;
    expect(toggle.disabled).toBe(true);
    fireEvent.click(toggle);
    expect(screen.queryByRole('dialog')).toBeNull();

    rerender(<TimePicker label="Start" readOnly defaultValue="09:30" />);
    expect(
      (screen.getByRole('button', { name: 'Choose time' }) as HTMLButtonElement).disabled
    ).toBe(true);
  });
});
