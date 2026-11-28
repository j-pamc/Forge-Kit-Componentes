/**
 * Spec tests — Rating (spec/components/Rating.md; contract: src/Rating/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ForgeKCProvider, Rating } from '../src';

afterEach(cleanup);

const radio = (name: string) => screen.getByRole('radio', { name }) as HTMLInputElement;

describe('Rating — interactive radio group', () => {
  it('renders a named radiogroup with one radio per star', () => {
    render(<Rating label="Rate this product" defaultValue={3} />);
    const group = screen.getByRole('radiogroup', { name: 'Rate this product' });
    expect(group.className).toContain('fkc-rating');
    expect(group.getAttribute('data-fkc-size')).toBe('md');
    expect(screen.getAllByRole('radio')).toHaveLength(5);
    expect(radio('1 of 5')).toBeTruthy();
    expect(radio('5 of 5')).toBeTruthy();
    expect(radio('3 of 5').checked).toBe(true);
  });

  it('max changes the number of radios', () => {
    render(<Rating label="Rate" max={3} />);
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(radio('3 of 3')).toBeTruthy();
  });

  it('arrows move and select like native radios', () => {
    const onChange = vi.fn();
    render(<Rating label="Rate" defaultValue={2} onChange={onChange} />);
    fireEvent.keyDown(radio('2 of 5'), { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith(3);
    expect(radio('3 of 5').checked).toBe(true);
    fireEvent.keyDown(radio('3 of 5'), { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenLastCalledWith(2);
    expect(radio('2 of 5').checked).toBe(true);
    fireEvent.keyDown(radio('2 of 5'), { key: 'ArrowUp' });
    expect(onChange).toHaveBeenLastCalledWith(1);
    fireEvent.keyDown(radio('1 of 5'), { key: 'ArrowDown' });
    expect(onChange).toHaveBeenLastCalledWith(2);
  });

  it('Home and End select the first and last values', () => {
    render(<Rating label="Rate" defaultValue={3} />);
    fireEvent.keyDown(radio('3 of 5'), { key: 'Home' });
    expect(radio('1 of 5').checked).toBe(true);
    fireEvent.keyDown(radio('1 of 5'), { key: 'End' });
    expect(radio('5 of 5').checked).toBe(true);
  });

  it('clicking the current value clears it to 0', () => {
    const onChange = vi.fn();
    render(<Rating label="Rate" defaultValue={3} onChange={onChange} />);
    fireEvent.click(radio('3 of 5'));
    expect(onChange).toHaveBeenLastCalledWith(0);
    expect(screen.getAllByRole('radio').every((item) => !(item as HTMLInputElement).checked)).toBe(
      true
    );
  });

  it('required keeps the current value when it is clicked', () => {
    const onChange = vi.fn();
    render(<Rating label="Rate" defaultValue={3} required onChange={onChange} />);
    fireEvent.click(radio('3 of 5'));
    expect(radio('3 of 5').checked).toBe(true);
    expect(onChange).not.toHaveBeenCalledWith(0);
  });

  it('clicking another star selects it', () => {
    const onChange = vi.fn();
    render(<Rating label="Rate" defaultValue={1} onChange={onChange} />);
    fireEvent.click(radio('4 of 5'));
    expect(onChange).toHaveBeenLastCalledWith(4);
    expect(radio('4 of 5').checked).toBe(true);
  });
});

describe('Rating — readOnly and disabled', () => {
  it('readOnly renders one image with the value text and no radios', () => {
    render(<Rating label="Rate" defaultValue={3} readOnly />);
    const image = screen.getByRole('img', { name: 'Rate: 3 of 5' });
    expect(image.getAttribute('data-fkc-readonly')).toBe('');
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
    expect(document.querySelectorAll('.fkc-rating__star')).toHaveLength(5);
  });

  it('disabled renders one image with the value text and no radios', () => {
    render(<Rating label="Rate" defaultValue={2} disabled />);
    const image = screen.getByRole('img', { name: 'Rate: 2 of 5' });
    expect(image.getAttribute('data-fkc-disabled')).toBe('');
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
  });
});

describe('Rating — filled and empty stars', () => {
  it('uses a fill difference, not colour alone', () => {
    render(<Rating label="Rate" defaultValue={2} />);
    const stars = Array.from(document.querySelectorAll('.fkc-rating__star')) as HTMLElement[];
    expect(stars).toHaveLength(5);
    expect(stars[0]!.getAttribute('data-fkc-filled')).toBe('true');
    expect(stars[1]!.getAttribute('data-fkc-filled')).toBe('true');
    expect(stars[2]!.getAttribute('data-fkc-filled')).toBeNull();

    expect(stars[0]!.querySelector('svg')!.getAttribute('fill')).toBe('currentColor');
    expect(stars[2]!.querySelector('svg')!.getAttribute('fill')).toBe('none');
  });
});

describe('Rating — audit BG4', () => {
  it('supports half values when allowHalf is set', () => {
    render(<Rating label="Rate" defaultValue={2.5} allowHalf />);
    expect(screen.getAllByRole('radio')).toHaveLength(10);
    expect((screen.getByRole('radio', { name: '2.5 of 5' }) as HTMLInputElement).checked).toBe(true);
    const stars = Array.from(document.querySelectorAll('.fkc-rating__star')) as HTMLElement[];
    expect(stars[2]!.hasAttribute('data-fkc-half')).toBe(true);
  });

  it('renders a custom icon by name or as a node', () => {
    const { unmount } = render(<Rating label="Rate" defaultValue={3} icon="heart" />);
    expect(document.querySelector('.fkc-rating__star .fkc-icon')).toBeTruthy();
    unmount();
    render(
      <Rating label="Rate" defaultValue={3} icon={<span data-testid="custom-glyph" />} />
    );
    expect(screen.getAllByTestId('custom-glyph').length).toBeGreaterThan(0);
  });

  it('keeps the label in read-only mode', () => {
    render(<Rating label="Quality" defaultValue={4} readOnly />);
    expect(screen.getByRole('img', { name: 'Quality: 4 of 5' })).toBeTruthy();
  });
});

describe('Rating — form value', () => {
  it('hidden input carries the name and the current value', () => {
    render(<Rating label="Rate" name="score" defaultValue={2} />);
    const hidden = document.querySelector('input[type="hidden"]') as HTMLInputElement;
    expect(hidden.name).toBe('score');
    expect(hidden.value).toBe('2');
    expect(radio('3 of 5').name).not.toBe('score');

    fireEvent.click(radio('4 of 5'));
    expect(hidden.value).toBe('4');
  });

  it('readOnly keeps the hidden input in sync', () => {
    render(<Rating label="Rate" name="score" defaultValue={4} readOnly />);
    const hidden = document.querySelector('input[type="hidden"]') as HTMLInputElement;
    expect(hidden.value).toBe('4');
  });
});

describe('Rating — texts', () => {
  it('texts.value supports {value} and {max} from the prop', () => {
    render(<Rating label="Rate" defaultValue={3} texts={{ value: 'Rating {value} of {max}' }} />);
    expect(radio('Rating 3 of 5')).toBeTruthy();
  });

  it('uses the provider text when the prop is absent', () => {
    render(
      <ForgeKCProvider texts={{ 'rating.value': 'Star {value} of {max}' }}>
        <Rating label="Rate" defaultValue={2} />
      </ForgeKCProvider>
    );
    expect(radio('Star 2 of 5')).toBeTruthy();
  });
});

describe('Rating — audit fixes', () => {
  it('ArrowRight goes to the previous star in right-to-left', () => {
    render(
      <div dir="rtl">
        <Rating label="Rate" defaultValue={3} />
      </div>
    );
    fireEvent.keyDown(radio('3 of 5'), { key: 'ArrowRight' });
    expect(radio('2 of 5').checked).toBe(true);
  });
});

describe('Rating — customization contract', () => {
  it('fills size from components.defaults.Rating', () => {
    const { container } = render(
      <ForgeKCProvider config={{ components: { defaults: { Rating: { size: 'lg' } } } }}>
        <Rating label="Score" />
      </ForgeKCProvider>
    );
    expect((container.querySelector('.fkc-rating') as HTMLElement).getAttribute('data-fkc-size')).toBe('lg');
  });

  it('puts classNames.star on every star', () => {
    const { container } = render(<Rating label="Score" classNames={{ star: 'app-star' }} />);
    expect(container.querySelector('.fkc-rating__star')!.className).toBe('fkc-rating__star app-star');
  });

  it('unstyled removes the fkc-rating classes but keeps data-* and ARIA', () => {
    const { container } = render(<Rating label="Score" unstyled className="app-rating" />);
    const root = container.querySelector('[data-fkc-size]') as HTMLElement;
    expect(root.className).toBe('app-rating');
    expect(root.getAttribute('role')).toBe('radiogroup');
    expect(container.querySelector('.fkc-rating__star')).toBeNull();
  });

  it('puts style on the root', () => {
    const { container } = render(<Rating label="Score" style={{ marginTop: 4 }} />);
    expect((container.querySelector('.fkc-rating') as HTMLElement).style.marginTop).toBe('4px');
  });
});
