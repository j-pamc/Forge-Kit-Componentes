/**
 * Spec tests — Chip (spec/components/Chip.md; contract: src/Chip/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ForgeKCProvider, Chip } from '../src';

afterEach(cleanup);

const css = readFileSync(
  path.join(__dirname, '..', '..', 'styles', 'src', 'components', 'chip.css'),
  'utf8'
);

const ruleFor = (selector: string) => {
  const start = css.indexOf(`\n  ${selector}`);
  return css.slice(start, css.indexOf('}', start) + 1);
};

const rootOf = (label: string) => screen.getByText(label).closest('.fkc-chip') as HTMLElement;

describe('Chip — selection (spec sections 4.1 and 4.5)', () => {
  it('selectable chip renders a button with aria-pressed and toggles with Enter and Space', () => {
    const onSelectedChange = vi.fn();
    render(<Chip label="Design" defaultSelected={false} onSelectedChange={onSelectedChange} />);

    const chip = screen.getByRole('button', { name: 'Design' });
    expect(chip.tagName).toBe('BUTTON');
    expect(chip.getAttribute('type')).toBe('button');
    expect(chip.getAttribute('aria-pressed')).toBe('false');

    fireEvent.keyDown(chip, { key: 'Enter' });
    expect(onSelectedChange).toHaveBeenLastCalledWith(true);
    expect(chip.getAttribute('aria-pressed')).toBe('true');

    fireEvent.keyDown(chip, { key: ' ' });
    expect(onSelectedChange).toHaveBeenLastCalledWith(false);
    expect(chip.getAttribute('aria-pressed')).toBe('false');
  });

  it('controlled selected reflects the prop while the callback reports the next state', () => {
    const onSelectedChange = vi.fn();
    const { rerender } = render(
      <Chip label="Design" selected={false} onSelectedChange={onSelectedChange} />
    );
    const chip = screen.getByRole('button', { name: 'Design' });
    fireEvent.click(chip);
    expect(onSelectedChange).toHaveBeenCalledWith(true);
    expect(chip.getAttribute('aria-pressed')).toBe('false');

    rerender(<Chip label="Design" selected onSelectedChange={onSelectedChange} />);
    expect(chip.getAttribute('aria-pressed')).toBe('true');
  });

  it('non-selectable chip renders a span', () => {
    render(<Chip label="Tag" />);
    const chip = rootOf('Tag');
    expect(chip.tagName).toBe('SPAN');
    expect(chip.hasAttribute('aria-pressed')).toBe(false);
  });

  it('keeps the last controlled selection when the chip becomes uncontrolled', () => {
    const onSelectedChange = vi.fn();
    const { rerender } = render(
      <Chip label="Design" selected onSelectedChange={onSelectedChange} />
    );
    expect(screen.getByRole('button', { name: 'Design' }).getAttribute('aria-pressed')).toBe(
      'true'
    );

    rerender(<Chip label="Design" onSelectedChange={onSelectedChange} />);
    expect(screen.getByRole('button', { name: 'Design' }).getAttribute('aria-pressed')).toBe(
      'true'
    );
  });

  it('turns a static chip into a toggle when selection props arrive after mount', () => {
    const { rerender } = render(<Chip label="Tag" />);
    expect(rootOf('Tag').tagName).toBe('SPAN');
    expect(screen.queryByRole('button')).toBeNull();

    rerender(<Chip label="Tag" defaultSelected />);
    const button = screen.getByRole('button', { name: 'Tag' });
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(document.querySelector('.fkc-chip__toggle')).toBeTruthy();
  });
});

describe('Chip — markup (spec section 4.2)', () => {
  it('renders the remove control as a sibling of the toggle, never inside it', () => {
    render(<Chip label="Design" defaultSelected onRemove={() => {}} />);

    const toggle = screen.getByRole('button', { name: 'Design' });
    const remove = screen.getByRole('button', { name: 'Remove Design' });

    expect(toggle.contains(remove)).toBe(false);
    expect(remove.parentElement).toBe(toggle.parentElement);
    expect(document.querySelector('button button')).toBeNull();
  });

  it('keeps clicking the remove control from toggling the chip', () => {
    const onSelectedChange = vi.fn();
    const onRemove = vi.fn();
    render(
      <Chip
        label="Design"
        defaultSelected={false}
        onSelectedChange={onSelectedChange}
        onRemove={onRemove}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Remove Design' }));
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onSelectedChange).not.toHaveBeenCalled();
  });
});

describe('Chip — removal (spec section 4.2)', () => {
  it('renders a separate remove button named Remove <label> in the tab order', () => {
    const onRemove = vi.fn();
    render(<Chip label="Design" onRemove={onRemove} />);

    const remove = screen.getByRole('button', { name: 'Remove Design' });
    expect(remove.className).toContain('fkc-chip__remove');
    expect(remove.getAttribute('type')).toBe('button');
    expect(remove.tabIndex).toBe(0);

    fireEvent.click(remove);
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it('Backspace and Delete on the chip call onRemove', () => {
    const onRemove = vi.fn();
    render(<Chip label="Design" onRemove={onRemove} />);
    const chip = rootOf('Design');

    fireEvent.keyDown(chip, { key: 'Backspace' });
    fireEvent.keyDown(chip, { key: 'Delete' });
    expect(onRemove).toHaveBeenCalledTimes(2);
  });

  it('uses the remove text from props and from the provider context', () => {
    const { unmount } = render(
      <Chip label="Design" onRemove={() => {}} texts={{ remove: 'Dismiss' }} />
    );
    expect(screen.getByRole('button', { name: 'Dismiss Design' })).toBeTruthy();
    unmount();

    render(
      <ForgeKCProvider texts={{ 'chip.remove': 'Retirer' }}>
        <Chip label="Design" onRemove={() => {}} />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('button', { name: 'Retirer Design' })).toBeTruthy();
  });
});

describe('Chip — attributes and non-colour selection (spec section 4.3)', () => {
  it('sets data-fkc-selected, data-fkc-variant and data-fkc-size on the root', () => {
    render(<Chip label="Design" variant="filled" size="sm" defaultSelected />);
    const chip = rootOf('Design');
    expect(chip.getAttribute('data-fkc-selected')).toBe('true');
    expect(chip.getAttribute('data-fkc-variant')).toBe('filled');
    expect(chip.getAttribute('data-fkc-size')).toBe('sm');
  });

  it('adds an aria-hidden check mark and the selected weight instead of colour alone', () => {
    render(<Chip label="Design" defaultSelected />);
    const check = document.querySelector('.fkc-chip__check') as HTMLElement;
    expect(check).toBeTruthy();
    expect(check.getAttribute('aria-hidden')).toBe('true');
    expect(check.querySelector('svg.fkc-icon')).toBeTruthy();
  });

  it('unselected chip has data-fkc-selected false and no check mark', () => {
    render(<Chip label="Design" defaultSelected={false} />);
    const chip = rootOf('Design');
    expect(chip.getAttribute('data-fkc-selected')).toBe('false');
    expect(document.querySelector('.fkc-chip__check')).toBeNull();
  });
});

describe('Chip — disabled (spec section 4.4)', () => {
  it('disables both buttons and sets aria-disabled', () => {
    const onSelectedChange = vi.fn();
    const onRemove = vi.fn();
    render(
      <Chip
        label="Design"
        defaultSelected
        disabled
        onSelectedChange={onSelectedChange}
        onRemove={onRemove}
      />
    );

    const chip = screen.getByRole('button', { name: 'Design' }) as HTMLButtonElement;
    const remove = screen.getByRole('button', { name: 'Remove Design' }) as HTMLButtonElement;
    expect(chip.disabled).toBe(true);
    expect(chip.getAttribute('aria-disabled')).toBe('true');
    expect(remove.disabled).toBe(true);
    expect(remove.getAttribute('aria-disabled')).toBe('true');

    fireEvent.click(chip);
    fireEvent.keyDown(chip, { key: 'Enter' });
    fireEvent.keyDown(chip, { key: 'Backspace' });
    fireEvent.click(remove);
    expect(onSelectedChange).not.toHaveBeenCalled();
    expect(onRemove).not.toHaveBeenCalled();
  });

  it('marks a static chip disabled with data-fkc-disabled and exposes no unsupported aria-disabled', () => {
    render(<Chip label="Tag" disabled />);
    const chip = rootOf('Tag');
    expect(chip.tagName).toBe('SPAN');
    expect(chip.getAttribute('data-fkc-disabled')).toBe('true');
    expect(chip.hasAttribute('aria-disabled')).toBe(false);
  });

  it('keeps aria-disabled on the toggle and the remove button', () => {
    render(<Chip label="Design" defaultSelected disabled onRemove={() => {}} />);
    expect(
      screen.getByRole('button', { name: 'Design' }).getAttribute('aria-disabled')
    ).toBe('true');
    expect(
      screen.getByRole('button', { name: 'Remove Design' }).getAttribute('aria-disabled')
    ).toBe('true');
  });
});

describe('Chip — long label (spec section 4.6)', () => {
  it('exposes the full label as a title when the visible text is truncated', () => {
    const label = 'A very long chip label that does not fit in a narrow container';
    render(<Chip label={label} />);
    const text = document.querySelector('.fkc-chip__label') as HTMLElement;
    expect(text.getAttribute('title')).toBe(label);
  });
});

describe('Chip — CSS contracts (spec sections 4.7 to 4.9)', () => {
  it('sizes the remove target from the hit and chip tokens', () => {
    const rule = ruleFor('.fkc-chip__remove {');
    expect(rule).toContain('inline-size: var(--fkc-hit-min)');
    expect(rule).toContain('block-size: var(--fkc-chip-min-h)');
    expect(rule).not.toContain('margin-inline-end');
  });

  it('sizes the icon and check slots by content with a token minimum', () => {
    const rule = ruleFor('.fkc-chip__icon,');
    expect(rule).toContain('min-inline-size: var(--fkc-size-16)');
    expect(rule).toContain('min-block-size: var(--fkc-size-16)');
    expect(rule).not.toMatch(/\n\s+inline-size:/);
    expect(rule).not.toMatch(/\n\s+block-size:/);
  });

  it('draws the focus ring for the toggle and the remove control', () => {
    expect(ruleFor('.fkc-chip__toggle:focus-visible')).toContain(
      'box-shadow: var(--fkc-focus-ring)'
    );
    expect(ruleFor('.fkc-chip__remove:focus-visible')).toContain(
      'box-shadow: var(--fkc-focus-ring)'
    );
  });

  it('keeps the focus ring and the chip edge visible in forced-colors mode', () => {
    const forced = css.slice(css.indexOf('@media (forced-colors: active)'));
    expect(forced).toContain('.fkc-chip__toggle:focus-visible');
    expect(forced).toContain('.fkc-chip__remove:focus-visible');
    expect(forced).toContain('outline: var(--fkc-stroke-2) solid Highlight');
    expect(forced).toContain('border-color: ButtonText');
  });

  it('transitions background and colour changes', () => {
    expect(css).toMatch(/transition:[\s\S]*background-color var\(--fkc-duration-fast\)/);
    expect(css).toMatch(/transition:[\s\S]*color var\(--fkc-duration-fast\)/);
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
  });
});

describe('Chip — customization contract', () => {
  it('applies variant and size from the provider defaults, and a prop overrides them', () => {
    const config = {
      components: { defaults: { Chip: { variant: 'filled', size: 'sm' } } }
    };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <Chip label="Design" />
      </ForgeKCProvider>
    );
    let el = rootOf('Design');
    expect(el.getAttribute('data-fkc-variant')).toBe('filled');
    expect(el.getAttribute('data-fkc-size')).toBe('sm');
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <Chip label="Design" variant="outlined" size="md" />
      </ForgeKCProvider>
    );
    el = rootOf('Design');
    expect(el.getAttribute('data-fkc-variant')).toBe('outlined');
    expect(el.getAttribute('data-fkc-size')).toBe('md');
  });

  it('puts classNames.label on the label part', () => {
    render(<Chip label="Design" classNames={{ label: 'label-class' }} />);
    expect(document.querySelector('.fkc-chip__label')!.className).toBe(
      'fkc-chip__label label-class'
    );
  });

  it('unstyled removes the fkc-chip classes but keeps data attributes and consumer classes', () => {
    render(
      <Chip label="Design" unstyled className="app-chip" />
    );
    const el = document.querySelector('[data-fkc-selected]') as HTMLElement;
    expect(el.className).toBe('app-chip');
    expect(el.getAttribute('data-fkc-selected')).toBe('false');
    expect(el.getAttribute('data-fkc-variant')).toBe('outlined');
    expect(el.getAttribute('data-fkc-size')).toBe('md');
    expect(document.querySelector('.fkc-chip')).toBeNull();
    expect(document.querySelector('.fkc-chip__label')).toBeNull();
  });

  it('puts style on the root', () => {
    render(<Chip label="Design" style={{ marginTop: 4 }} />);
    expect(rootOf('Design').style.marginTop).toBe('4px');
  });

  it('feeds color and background into the component tokens', () => {
    render(<Chip label="Design" color="--brand-ink" background="#0b5fff" />);
    const el = rootOf('Design');
    expect(el.style.getPropertyValue('--fkc-chip-fg')).toBe('var(--brand-ink)');
    expect(el.style.getPropertyValue('--fkc-chip-bg')).toBe('#0b5fff');
  });
});

describe('Chip — shared CloseButton', () => {
  it('renders the internal remove control at sm and removes by click and keyboard', () => {
    const onRemove = vi.fn();
    render(<Chip label="Design" onRemove={onRemove} />);
    const remove = screen.getByRole('button', { name: 'Remove Design' }) as HTMLButtonElement;
    expect(remove.className).toContain('fkc-close-button');
    expect(remove.className).toContain('fkc-chip__remove');
    expect(remove.getAttribute('data-fkc-size')).toBe('sm');

    fireEvent.click(remove);
    expect(onRemove).toHaveBeenCalledTimes(1);

    onRemove.mockClear();
    fireEvent.keyDown(rootOf('Design'), { key: 'Backspace' });
    expect(onRemove).toHaveBeenCalledTimes(1);
  });
});
