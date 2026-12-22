/**
 * Spec tests — Slider (spec/components/Slider.md; contract: src/Slider/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ForgeKCProvider, Slider } from '../src';

afterEach(cleanup);

const mockRect = (element: HTMLElement, width = 200, height = 20) => {
  vi.spyOn(element, 'getBoundingClientRect').mockReturnValue({
    left: 0,
    top: 0,
    width,
    height,
    right: width,
    bottom: height,
    x: 0,
    y: 0,
    toJSON: () => ({})
  } as DOMRect);
};

const now = () => screen.getAllByRole('slider').map((thumb) => thumb.getAttribute('aria-valuenow'));

describe('Slider — customization contract', () => {
  const defaults = {
    components: { defaults: { Slider: { size: 'lg', orientation: 'vertical', showValue: true } } }
  };

  it('fills undefined props from components.defaults.Slider; props win', () => {
    const { container } = render(
      <ForgeKCProvider config={defaults}>
        <Slider label="Volume" />
      </ForgeKCProvider>
    );
    let root = container.querySelector('.fkc-slider')!;
    expect(root.getAttribute('data-fkc-size')).toBe('lg');
    expect(root.getAttribute('data-fkc-orientation')).toBe('vertical');
    expect(container.querySelector('.fkc-slider__value')).toBeTruthy();

    render(
      <ForgeKCProvider config={defaults}>
        <Slider label="Volume" size="sm" showValue={false} />
      </ForgeKCProvider>
    );
    root = document.querySelectorAll('.fkc-slider')[1]!;
    expect(root.getAttribute('data-fkc-size')).toBe('sm');
    expect(container.querySelector('.fkc-slider__value')).toBeTruthy();
    expect(document.querySelectorAll('.fkc-slider__value')).toHaveLength(1);
  });

  it('puts classNames and styles on every part, not on the root', () => {
    const { container } = render(
      <Slider
        label="Volume"
        defaultValue={[20, 80]}
        classNames={{ label: 'label-class', thumb: 'thumb-class', fill: 'fill-class' }}
        styles={{ thumb: { borderColor: 'navy' } }}
      />
    );
    const root = container.querySelector('.fkc-slider')!;
    expect(container.querySelector('.fkc-slider__label')!.className).toBe(
      'fkc-slider__label label-class'
    );
    expect((container.querySelector('.fkc-slider__fill') as HTMLElement).className).toBe(
      'fkc-slider__fill fill-class'
    );
    const thumbs = screen.getAllByRole('slider') as HTMLButtonElement[];
    expect(thumbs).toHaveLength(2);
    for (const thumb of thumbs) {
      expect(thumb.className).toContain('thumb-class');
      expect(thumb.style.borderColor).toBe('navy');
      expect(thumb.style.insetInlineStart).not.toBe('');
    }
    expect(root.className).not.toContain('thumb-class');
  });

  it('unstyled drops fkc-* classes but keeps data and ARIA', () => {
    const { container } = render(<Slider label="Volume" defaultValue={40} unstyled className="app" />);
    const root = container.querySelector('div')!;
    expect(root.className).toBe('app');
    expect(root.dataset['fkcSize']).toBe('md');
    expect(root.getAttribute('data-fkc-orientation')).toBe('horizontal');
    expect(container.querySelector('.fkc-slider__thumb')).toBeNull();
    const thumb = screen.getByRole('slider');
    expect(thumb.getAttribute('aria-valuenow')).toBe('40');
    expect(thumb.getAttribute('aria-orientation')).toBe('horizontal');
  });

  it('style lands on the root and color/background feed the component tokens', () => {
    const { container } = render(
      <Slider label="Volume" style={{ marginTop: 6 }} color="--brand-ink" background="#fff" />
    );
    const root = container.querySelector('.fkc-slider') as HTMLElement;
    expect(root.style.marginTop).toBe('6px');
    expect(root.style.getPropertyValue('--fkc-slider-fg')).toBe('var(--brand-ink)');
    expect(root.style.getPropertyValue('--fkc-slider-bg')).toBe('#fff');
  });
});

describe('Slider — render and attributes', () => {
  it('renders one focusable thumb with role, values, orientation and label', () => {
    render(<Slider label="Volume" defaultValue={40} min={10} max={90} />);
    const thumb = screen.getByRole('slider', { name: 'Volume' });
    expect(thumb.tagName).toBe('BUTTON');
    expect(thumb.className).toContain('fkc-slider__thumb');
    expect(thumb.getAttribute('aria-valuenow')).toBe('40');
    expect(thumb.getAttribute('aria-valuemin')).toBe('10');
    expect(thumb.getAttribute('aria-valuemax')).toBe('90');
    expect(thumb.getAttribute('aria-orientation')).toBe('horizontal');
    expect(thumb.getAttribute('tabindex')).not.toBe('-1');
  });

  it('range thumbs are named Minimum and Maximum from the registry', () => {
    render(<Slider defaultValue={[20, 80]} />);
    expect(screen.getByRole('slider', { name: 'Minimum' }).getAttribute('aria-valuenow')).toBe('20');
    expect(screen.getByRole('slider', { name: 'Maximum' }).getAttribute('aria-valuenow')).toBe('80');
    expect(now()).toEqual(['20', '80']);
  });

  it('size, orientation and disabled reflect in the root data attributes', () => {
    const { container } = render(<Slider size="lg" orientation="vertical" disabled />);
    const root = container.querySelector('.fkc-slider')!;
    expect(root.getAttribute('data-fkc-size')).toBe('lg');
    expect(root.getAttribute('data-fkc-orientation')).toBe('vertical');
    expect(root.hasAttribute('data-fkc-disabled')).toBe(true);
    expect(screen.getByRole('slider').getAttribute('aria-orientation')).toBe('vertical');
    expect((screen.getByRole('slider') as HTMLButtonElement).disabled).toBe(true);
  });

  it('applies the caller className and other element attributes', () => {
    const { container } = render(<Slider className="custom" aria-describedby="hint" />);
    const root = container.querySelector('.fkc-slider')!;
    expect(root.className).toContain('custom');
    expect(root.getAttribute('aria-describedby')).toBe('hint');
  });
});

describe('Slider — keyboard (spec section 4.2)', () => {
  it('arrows step in every direction and keep the value', () => {
    render(<Slider label="Volume" defaultValue={40} step={2} />);
    const thumb = screen.getByRole('slider', { name: 'Volume' });
    fireEvent.keyDown(thumb, { key: 'ArrowRight' });
    expect(now()).toEqual(['42']);
    fireEvent.keyDown(thumb, { key: 'ArrowUp' });
    expect(now()).toEqual(['44']);
    fireEvent.keyDown(thumb, { key: 'ArrowLeft' });
    expect(now()).toEqual(['42']);
    fireEvent.keyDown(thumb, { key: 'ArrowDown' });
    expect(now()).toEqual(['40']);
  });

  it('mirrors horizontal arrows under dir=rtl', () => {
    render(
      <div dir="rtl">
        <Slider label="Volume" defaultValue={40} step={2} />
      </div>
    );
    const thumb = screen.getByRole('slider', { name: 'Volume' });
    fireEvent.keyDown(thumb, { key: 'ArrowRight' });
    expect(now()).toEqual(['38']);
    fireEvent.keyDown(thumb, { key: 'ArrowLeft' });
    expect(now()).toEqual(['40']);
  });

  it('PageUp and PageDown move by ten steps', () => {
    render(<Slider label="Volume" defaultValue={40} step={2} />);
    const thumb = screen.getByRole('slider', { name: 'Volume' });
    fireEvent.keyDown(thumb, { key: 'PageUp' });
    expect(now()).toEqual(['60']);
    fireEvent.keyDown(thumb, { key: 'PageDown' });
    expect(now()).toEqual(['40']);
  });

  it('Home and End jump to the bounds and values are clamped and snapped', () => {
    render(<Slider label="Volume" defaultValue={12} min={10} max={45} step={5} />);
    const thumb = screen.getByRole('slider', { name: 'Volume' });
    fireEvent.keyDown(thumb, { key: 'End' });
    expect(now()).toEqual(['45']);
    fireEvent.keyDown(thumb, { key: 'ArrowRight' });
    expect(now()).toEqual(['45']);
    fireEvent.keyDown(thumb, { key: 'Home' });
    expect(now()).toEqual(['10']);
    fireEvent.keyDown(thumb, { key: 'ArrowLeft' });
    expect(now()).toEqual(['10']);
    fireEvent.keyDown(thumb, { key: 'ArrowRight' });
    expect(now()).toEqual(['15']);
  });

  it('range thumbs never cross each other', () => {
    render(<Slider defaultValue={[20, 80]} />);
    const minimum = screen.getByRole('slider', { name: 'Minimum' });
    const maximum = screen.getByRole('slider', { name: 'Maximum' });
    fireEvent.keyDown(maximum, { key: 'Home' });
    expect(now()).toEqual(['20', '20']);
    fireEvent.keyDown(minimum, { key: 'End' });
    expect(now()).toEqual(['20', '20']);
    fireEvent.keyDown(minimum, { key: 'ArrowLeft' });
    expect(now()).toEqual(['19', '20']);
  });

  it('normalises an inverted controlled range', () => {
    render(<Slider value={[80, 20]} />);
    expect(now()).toEqual(['20', '80']);
  });

  it('keeps the fractional minimum when step is an integer', () => {
    render(<Slider min={0.5} max={5.5} step={1} defaultValue={0.5} />);
    const thumb = screen.getByRole('slider');
    fireEvent.keyDown(thumb, { key: 'ArrowRight' });
    expect(now()).toEqual(['1.5']);
  });

  it('keeps marks out of the tab order', () => {
    render(
      <Slider
        label="Volume"
        defaultValue={40}
        marks={[{ value: 20, label: 'Low' }, { value: 80, label: 'High' }]}
      />
    );
    const marks = screen.getAllByRole('button', { name: /Low|High/ });
    expect(marks.every((mark) => mark.getAttribute('tabindex') === '-1')).toBe(true);
  });

  it('calls onChange with the value (number or pair), never the event', () => {
    const onChange = vi.fn();
    const { unmount } = render(
      <Slider label="Volume" defaultValue={40} onChange={onChange} />
    );
    fireEvent.keyDown(screen.getByRole('slider', { name: 'Volume' }), { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith(41);
    unmount();

    render(<Slider defaultValue={[20, 80]} onChange={onChange} />);
    fireEvent.keyDown(screen.getByRole('slider', { name: 'Minimum' }), { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith([21, 80]);
  });

  it('follows a controlled value', () => {
    const onChange = vi.fn();
    render(<Slider label="Volume" value={40} max={45} onChange={onChange} />);
    fireEvent.keyDown(screen.getByRole('slider', { name: 'Volume' }), { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith(41);
    expect(now()).toEqual(['40']);
  });
});

describe('Slider — pointer (spec section 4.3)', () => {
  it('pointerdown moves the thumb, captures, and pointerup ends the drag', () => {
    const { container } = render(<Slider label="Volume" defaultValue={40} />);
    const track = container.querySelector('.fkc-slider__track') as HTMLElement;
    mockRect(track);
    const capture = vi.fn();
    const release = vi.fn();
    Object.defineProperty(track, 'setPointerCapture', { value: capture, configurable: true });
    Object.defineProperty(track, 'releasePointerCapture', { value: release, configurable: true });

    fireEvent.pointerDown(track, { clientX: 150, clientY: 10, pointerId: 1 });
    expect(now()).toEqual(['75']);
    expect(capture).toHaveBeenCalled();

    fireEvent.pointerMove(track, { clientX: 100, clientY: 10, pointerId: 1 });
    expect(now()).toEqual(['50']);

    fireEvent.pointerUp(track, { clientX: 100, clientY: 10, pointerId: 1 });
    expect(release).toHaveBeenCalled();

    fireEvent.pointerMove(track, { clientX: 20, clientY: 10, pointerId: 1 });
    expect(now()).toEqual(['50']);
  });

  it('moves the nearest thumb in a range', () => {
    const { container } = render(<Slider defaultValue={[20, 80]} />);
    const track = container.querySelector('.fkc-slider__track') as HTMLElement;
    mockRect(track, 100, 20);

    fireEvent.pointerDown(track, { clientX: 30, clientY: 10, pointerId: 1 });
    expect(now()).toEqual(['30', '80']);
    fireEvent.pointerUp(track, { clientX: 30, clientY: 10, pointerId: 1 });

    fireEvent.pointerDown(track, { clientX: 70, clientY: 10, pointerId: 1 });
    expect(now()).toEqual(['30', '70']);
  });

  it('reads the vertical axis from the bottom', () => {
    const { container } = render(
      <Slider label="Volume" orientation="vertical" defaultValue={40} />
    );
    const track = container.querySelector('.fkc-slider__track') as HTMLElement;
    mockRect(track, 20, 200);
    fireEvent.pointerDown(track, { clientX: 10, clientY: 50, pointerId: 1 });
    expect(now()).toEqual(['75']);
  });

  it('ignores pointer input when disabled', () => {
    const { container } = render(<Slider label="Volume" defaultValue={40} disabled />);
    const track = container.querySelector('.fkc-slider__track') as HTMLElement;
    mockRect(track);
    fireEvent.pointerDown(track, { clientX: 150, clientY: 10, pointerId: 1 });
    expect(now()).toEqual(['40']);
  });
});

describe('Slider — value display and form value (spec section 4.4)', () => {
  it('the hidden input carries the name and the value', () => {
    const { container } = render(<Slider name="volume" defaultValue={40} />);
    const input = container.querySelector('input[type="hidden"]') as HTMLInputElement;
    expect(input.name).toBe('volume');
    expect(input.value).toBe('40');
  });

  it('a range renders one input per thumb with the same name', () => {
    const { container } = render(<Slider name="price" defaultValue={[20, 80]} />);
    const inputs = Array.from(
      container.querySelectorAll<HTMLInputElement>('input[type="hidden"]')
    );
    expect(inputs.map((input) => input.name)).toEqual(['price', 'price']);
    expect(inputs.map((input) => input.value)).toEqual(['20', '80']);
  });

  it('showValue displays the number with aria-live off', () => {
    const { container } = render(<Slider defaultValue={40} showValue />);
    const value = container.querySelector('.fkc-slider__value')!;
    expect(value.getAttribute('aria-live')).toBe('off');
    expect(value.textContent).toBe('40');
  });

  it('showValue displays both numbers of a range', () => {
    const { container } = render(<Slider defaultValue={[20, 80]} showValue />);
    const value = container.querySelector('.fkc-slider__value')!;
    expect(value.textContent).toContain('20');
    expect(value.textContent).toContain('80');
  });

  it('marks render with their labels', () => {
    const { container } = render(
      <Slider
        defaultValue={50}
        marks={[
          { value: 0, label: 'Low' },
          { value: 100, label: 'High' }
        ]}
      />
    );
    expect(container.querySelectorAll('.fkc-slider__mark')).toHaveLength(2);
    expect(screen.getByText('High').className).toContain('fkc-slider__mark-label');
  });
});

describe('Slider — specific values (SL1)', () => {
  it('clicking a mark sets the value', () => {
    render(
      <Slider
        defaultValue={10}
        marks={[
          { value: 0, label: 'Low' },
          { value: 50, label: 'Half' },
          { value: 100, label: 'High' }
        ]}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Half' }));
    expect(now()).toEqual(['50']);
    fireEvent.click(screen.getByRole('button', { name: 'High' }));
    expect(now()).toEqual(['100']);
  });

  it('accepts bare numeric marks and names them after their value', () => {
    render(<Slider defaultValue={10} marks={[0, 25, 75]} />);
    fireEvent.click(screen.getByRole('button', { name: '25' }));
    expect(now()).toEqual(['25']);
  });

  it('moves the nearest range thumb when a mark is clicked', () => {
    render(<Slider defaultValue={[20, 80]} marks={[0, 100]} />);
    fireEvent.click(screen.getByRole('button', { name: '0' }));
    expect(now()).toEqual(['0', '80']);
    fireEvent.click(screen.getByRole('button', { name: '100' }));
    expect(now()).toEqual(['0', '100']);
  });

  it('snaps keyboard arrows to the allowed values', () => {
    render(
      <Slider
        label="Level"
        defaultValue={20}
        values={[0, 25, 50, 75, 100]}
      />
    );
    const thumb = screen.getByRole('slider', { name: 'Level' });
    fireEvent.keyDown(thumb, { key: 'ArrowRight' });
    expect(now()).toEqual(['25']);
    fireEvent.keyDown(thumb, { key: 'PageUp' });
    expect(now()).toEqual(['100']);
    fireEvent.keyDown(thumb, { key: 'ArrowRight' });
    expect(now()).toEqual(['100']);
    fireEvent.keyDown(thumb, { key: 'ArrowRight' });
    expect(now()).toEqual(['100']);
    fireEvent.keyDown(thumb, { key: 'Home' });
    expect(now()).toEqual(['0']);
    fireEvent.keyDown(thumb, { key: 'End' });
    expect(now()).toEqual(['100']);
  });

  it('snaps pointer input to the nearest allowed value', () => {
    const { container } = render(
      <Slider label="Level" defaultValue={20} values={[0, 25, 50, 75, 100]} />
    );
    const track = container.querySelector('.fkc-slider__track') as HTMLElement;
    mockRect(track);
    fireEvent.pointerDown(track, { clientX: 62, clientY: 10, pointerId: 1 });
    expect(now()).toEqual(['25']);
  });

  it('keeps range thumbs ordered inside the allowed values', () => {
    render(<Slider defaultValue={[25, 75]} values={[0, 25, 50, 75, 100]} />);
    const maximum = screen.getByRole('slider', { name: 'Maximum' });
    fireEvent.keyDown(maximum, { key: 'Home' });
    expect(now()).toEqual(['25', '25']);
    fireEvent.keyDown(screen.getByRole('slider', { name: 'Minimum' }), { key: 'ArrowLeft' });
    expect(now()).toEqual(['0', '25']);
  });
});

describe('Slider — numeric input (SL1)', () => {
  it('shows a field that commits on Enter and syncs from the slider', () => {
    render(<Slider label="Volume" defaultValue={40} input />);
    const field = screen.getByRole('spinbutton', { name: 'Volume' }) as HTMLInputElement;
    expect(field.value).toBe('40');

    fireEvent.change(field, { target: { value: '75' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(now()).toEqual(['75']);
    expect(field.value).toBe('75');

    fireEvent.keyDown(screen.getByRole('slider', { name: 'Volume' }), { key: 'ArrowRight' });
    expect(now()).toEqual(['76']);
    expect(field.value).toBe('76');
  });

  it('clamps typed values and rejects invalid text', () => {
    render(<Slider label="Volume" defaultValue={40} input />);
    const field = screen.getByRole('spinbutton', { name: 'Volume' }) as HTMLInputElement;

    fireEvent.change(field, { target: { value: '150' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(now()).toEqual(['100']);
    expect(field.value).toBe('100');

    fireEvent.change(field, { target: { value: 'not a number' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(now()).toEqual(['100']);
    expect(field.getAttribute('aria-invalid')).toBe('true');

    fireEvent.blur(field);
    expect(field.value).toBe('100');
  });

  it('shows two synced fields for a range', () => {
    render(<Slider defaultValue={[20, 80]} input />);
    const start = screen.getByRole('spinbutton', { name: 'Minimum' }) as HTMLInputElement;
    const end = screen.getByRole('spinbutton', { name: 'Maximum' }) as HTMLInputElement;
    expect([start.value, end.value]).toEqual(['20', '80']);

    fireEvent.change(start, { target: { value: '30' } });
    fireEvent.keyDown(start, { key: 'Enter' });
    fireEvent.change(end, { target: { value: '70' } });
    fireEvent.keyDown(end, { key: 'Enter' });
    expect(now()).toEqual(['30', '70']);
    expect([start.value, end.value]).toEqual(['30', '70']);

    fireEvent.keyDown(screen.getByRole('slider', { name: 'Minimum' }), {
      key: 'ArrowRight'
    });
    expect(start.value).toBe('31');
  });

  it('start and end limit the fields of a range', () => {
    const { unmount } = render(<Slider defaultValue={[20, 80]} input="start" />);
    expect(screen.getAllByRole('spinbutton')).toHaveLength(1);
    expect(screen.getByRole('spinbutton', { name: 'Minimum' })).toBeTruthy();
    unmount();

    render(<Slider defaultValue={[20, 80]} input="end" />);
    expect(screen.getAllByRole('spinbutton')).toHaveLength(1);
    expect(screen.getByRole('spinbutton', { name: 'Maximum' })).toBeTruthy();
  });

  it('snaps a typed value to the allowed list', () => {
    render(<Slider label="Level" defaultValue={50} input values={[0, 25, 50, 75, 100]} />);
    const field = screen.getByRole('spinbutton', { name: 'Level' }) as HTMLInputElement;
    fireEvent.change(field, { target: { value: '37' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(now()).toEqual(['25']);
    expect(field.value).toBe('25');
  });
});

describe('Slider — drag tooltip (SL1)', () => {
  it('shows the current value while dragging when showValue is set', () => {
    const { container } = render(<Slider label="Volume" defaultValue={40} showValue />);
    const track = container.querySelector('.fkc-slider__track') as HTMLElement;
    mockRect(track);

    expect(container.querySelector('.fkc-slider__tooltip')).toBeNull();
    fireEvent.pointerDown(track, { clientX: 150, clientY: 10, pointerId: 1 });
    expect(container.querySelector('.fkc-slider__tooltip')?.textContent).toBe('75');

    fireEvent.pointerMove(track, { clientX: 100, clientY: 10, pointerId: 1 });
    expect(container.querySelector('.fkc-slider__tooltip')?.textContent).toBe('50');

    fireEvent.pointerUp(track, { clientX: 100, clientY: 10, pointerId: 1 });
    expect(container.querySelector('.fkc-slider__tooltip')).toBeNull();
  });

  it('does not render the tooltip without showValue', () => {
    const { container } = render(<Slider label="Volume" defaultValue={40} />);
    const track = container.querySelector('.fkc-slider__track') as HTMLElement;
    mockRect(track);
    fireEvent.pointerDown(track, { clientX: 150, clientY: 10, pointerId: 1 });
    expect(container.querySelector('.fkc-slider__tooltip')).toBeNull();
  });
});

describe('Slider — audit BG4', () => {
  it('names an unlabelled single thumb from the registry texts', () => {
    render(<Slider defaultValue={50} />);
    expect(screen.getByRole('slider', { name: 'Value' })).toBeTruthy();
  });

  it('keeps mark captions outside the aria-hidden tick container', () => {
    const { container } = render(
      <Slider defaultValue={50} marks={[{ value: 100, label: 'High' }]} />
    );
    const marks = container.querySelector('.fkc-slider__marks')!;
    const caption = screen.getByText('High');
    expect(marks.hasAttribute('aria-hidden')).toBe(false);
    expect(caption.closest('[aria-hidden="true"]')).toBeNull();
    expect(marks.querySelector('.fkc-slider__tick')!.getAttribute('aria-hidden')).toBe('true');
  });
});

describe('Slider — audit fixes', () => {
  it('a disabled slider does not submit its value', () => {
    const { container } = render(<Slider label="Volume" name="vol" defaultValue={30} disabled />);
    expect((container.querySelector('input[type="hidden"]') as HTMLInputElement).disabled).toBe(true);
  });

  it('keeps tiny steps in exponent form precise instead of rounding to whole numbers', () => {
    render(<Slider label="Tiny" min={0} max={0.000001} step={1e-7} defaultValue={3e-7} />);
    const thumb = screen.getByRole('slider', { name: 'Tiny' });
    fireEvent.keyDown(thumb, { key: 'ArrowRight' });
    expect(Number(thumb.getAttribute('aria-valuenow'))).toBeCloseTo(4e-7, 9);
  });
});
