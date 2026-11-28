/** Spec tests — standalone Radio (spec/components/RadioGroup.md, section 7). */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { createRef } from 'react';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { Radio } from '../src';

afterEach(cleanup);

describe('Radio', () => {
  it('reflects checked and unchecked and renders the four parts', () => {
    const { container, rerender } = render(
      <Radio aria-label="Basic" checked={false} onChange={() => {}} />
    );
    const input = screen.getByRole('radio', { name: 'Basic' }) as HTMLInputElement;
    expect(input.checked).toBe(false);
    expect(container.querySelector('.fkc-radio')).toBeTruthy();
    expect(container.querySelector('.fkc-radio__control')).toBeTruthy();
    expect(container.querySelector('.fkc-radio__indicator')).toBeTruthy();

    rerender(<Radio aria-label="Basic" checked onChange={() => {}} />);
    expect(input.checked).toBe(true);
  });

  it('keeps a disabled radio unchanged and does not call onChange', () => {
    const onChange = vi.fn();
    render(<Radio aria-label="Team" checked={false} disabled onChange={onChange} />);
    const input = screen.getByRole('radio', { name: 'Team' }) as HTMLInputElement;
    expect(input.disabled).toBe(true);
    fireEvent.click(input);
    expect(onChange).not.toHaveBeenCalled();
    expect(input.checked).toBe(false);
  });

  it('onChange receives the checked boolean, not the event', () => {
    const onChange = vi.fn();
    render(
      <Radio aria-label="Pro" checked={false} name="plan" value="pro" onChange={onChange} />
    );
    fireEvent.click(screen.getByRole('radio', { name: 'Pro' }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(true);
    expect(typeof onChange.mock.calls[0]![0]).toBe('boolean');
  });

  it('forwards the ref to the input and styles each part', () => {
    const ref = createRef<HTMLInputElement>();
    const { container } = render(
      <Radio
        ref={ref}
        label="Basic"
        checked
        onChange={() => {}}
        classNames={{ indicator: 'custom-indicator' }}
        styles={{ label: { opacity: 0.5 } }}
      />
    );
    expect(ref.current).toBe(screen.getByRole('radio'));
    expect(container.querySelector('.fkc-radio__label')!.textContent).toBe('Basic');
    expect(container.querySelector('.fkc-radio__indicator')!.className).toContain('custom-indicator');
    expect((container.querySelector('.fkc-radio__label') as HTMLElement).style.opacity).toBe('0.5');
  });
});
