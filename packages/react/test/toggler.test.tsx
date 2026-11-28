/**
 * Spec tests — Toggler (spec/components/Toggler.md; contract: src/Toggler/component.json)
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ForgeKCProvider, Toggler } from '../src';

afterEach(cleanup);

const css = readFileSync(
  path.join(__dirname, '..', '..', 'styles', 'src', 'components', 'toggler.css'),
  'utf8'
);

describe('Toggler — render and attributes (behaviour 1)', () => {
  it('button type=button with aria-pressed and the state, variant and size attributes', () => {
    render(<Toggler>Bold</Toggler>);
    const el = screen.getByRole('button', { name: 'Bold' });
    expect(el.tagName).toBe('BUTTON');
    expect(el.getAttribute('type')).toBe('button');
    expect(el.getAttribute('aria-pressed')).toBe('false');
    expect(el.getAttribute('data-fkc-pressed')).toBe('false');
    expect(el.getAttribute('data-fkc-variant')).toBe('outline');
    expect(el.getAttribute('data-fkc-size')).toBe('md');
    expect(el.className).toContain('fkc-toggler');
    expect(screen.getByText('Bold').className).toContain('fkc-toggler__label');
  });

  it('pressed variants and sizes reflect in the attributes', () => {
    const { unmount } = render(
      <Toggler variant="filled" size="lg" defaultPressed>
        Mute
      </Toggler>
    );
    let el = screen.getByRole('button', { name: 'Mute' });
    expect(el.getAttribute('aria-pressed')).toBe('true');
    expect(el.getAttribute('data-fkc-pressed')).toBe('true');
    expect(el.getAttribute('data-fkc-variant')).toBe('filled');
    expect(el.getAttribute('data-fkc-size')).toBe('lg');
    unmount();

    render(
      <Toggler variant="ghost" size="sm">
        Mute
      </Toggler>
    );
    el = screen.getByRole('button', { name: 'Mute' });
    expect(el.getAttribute('aria-pressed')).toBe('false');
    expect(el.getAttribute('data-fkc-variant')).toBe('ghost');
    expect(el.getAttribute('data-fkc-size')).toBe('sm');
  });

  it('uses label as the accessible name when children are only an icon', () => {
    render(
      <Toggler label="Mute">
        <span aria-hidden="true">M</span>
      </Toggler>
    );
    expect(screen.getByRole('button', { name: 'Mute' })).toBeTruthy();
  });

  it('an explicit aria-label wins over label', () => {
    render(
      <Toggler label="Mute" aria-label="Silence notifications">
        <span aria-hidden="true">M</span>
      </Toggler>
    );
    expect(screen.getByRole('button', { name: 'Silence notifications' })).toBeTruthy();
  });

  it('Enter and Space toggle the pressed state', () => {
    render(<Toggler>Bold</Toggler>);
    const el = screen.getByRole('button', { name: 'Bold' });
    fireEvent.keyDown(el, { key: 'Enter' });
    expect(el.getAttribute('aria-pressed')).toBe('true');
    fireEvent.keyDown(el, { key: ' ' });
    expect(el.getAttribute('aria-pressed')).toBe('false');
  });
});

describe('Toggler — pressed state is never colour alone (behaviour 2)', () => {
  it('exposes the state through aria-pressed and adds an inset shape in CSS', () => {
    render(<Toggler defaultPressed>Bold</Toggler>);
    expect(screen.getByRole('button', { name: 'Bold' }).getAttribute('aria-pressed')).toBe('true');
    expect(css).toContain('[data-fkc-pressed="true"]');
    expect(css).toContain('box-shadow: inset');
  });
});

describe('Toggler — controlled, uncontrolled, disabled and target (behaviour 3)', () => {
  it('uncontrolled: click and defaultPressed work without a parent', () => {
    const onPressedChange = vi.fn();
    render(
      <Toggler defaultPressed onPressedChange={onPressedChange}>
        Italic
      </Toggler>
    );
    const el = screen.getByRole('button', { name: 'Italic' });
    expect(el.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(el);
    expect(onPressedChange).toHaveBeenCalledWith(false);
    expect(el.getAttribute('aria-pressed')).toBe('false');
  });

  it('controlled: emits the next value and leaves the DOM to the parent', () => {
    const onPressedChange = vi.fn();
    render(
      <Toggler pressed onPressedChange={onPressedChange}>
        Underline
      </Toggler>
    );
    const el = screen.getByRole('button', { name: 'Underline' });
    fireEvent.click(el);
    expect(onPressedChange).toHaveBeenCalledWith(false);
    expect(el.getAttribute('aria-pressed')).toBe('true');
  });

  it('disabled: native disabled, no toggle from click or keyboard', () => {
    const onPressedChange = vi.fn();
    render(
      <Toggler disabled onPressedChange={onPressedChange}>
        Bold
      </Toggler>
    );
    const el = screen.getByRole('button', { name: 'Bold' }) as HTMLButtonElement;
    expect(el.disabled).toBe(true);
    fireEvent.click(el);
    fireEvent.keyDown(el, { key: 'Enter' });
    expect(onPressedChange).not.toHaveBeenCalled();
  });

  it('respects --fkc-hit-min on the root', () => {
    expect(css).toContain('var(--fkc-hit-min)');
  });
});

describe('Toggler — audit fixes', () => {
  it('a held key does not toggle on every auto-repeat, and a passed aria-label names the button', () => {
    const onPressedChange = vi.fn();
    render(<Toggler aria-label="Bold" onPressedChange={onPressedChange}>B</Toggler>);
    const button = screen.getByRole('button', { name: 'Bold' });
    fireEvent.keyDown(button, { key: 'Enter' });
    fireEvent.keyDown(button, { key: 'Enter', repeat: true });
    fireEvent.keyDown(button, { key: 'Enter', repeat: true });
    expect(onPressedChange).toHaveBeenCalledTimes(1);
  });
});

describe('Toggler — customization contract', () => {
  it('fills variant from components.defaults.Toggler', () => {
    render(
      <ForgeKCProvider config={{ components: { defaults: { Toggler: { variant: 'ghost' } } } }}>
        <Toggler aria-label="Bold">B</Toggler>
      </ForgeKCProvider>
    );
    expect(screen.getByRole('button', { name: 'Bold' }).getAttribute('data-fkc-variant')).toBe('ghost');
  });

  it('puts classNames.label on the label span', () => {
    render(<Toggler aria-label="Bold" classNames={{ label: 'app-label' }}>B</Toggler>);
    expect(screen.getByText('B').className).toBe('fkc-toggler__label app-label');
  });

  it('unstyled removes fkc-toggler classes but keeps aria-pressed', () => {
    render(<Toggler aria-label="Bold" unstyled className="app-toggler">B</Toggler>);
    const button = screen.getByRole('button', { name: 'Bold' });
    expect(button.className).toBe('app-toggler');
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(screen.queryByText('B')!.className).toBe('');
  });

  it('puts style on the root', () => {
    render(<Toggler aria-label="Bold" style={{ marginTop: 4 }}>B</Toggler>);
    expect((screen.getByRole('button', { name: 'Bold' }) as HTMLElement).style.marginTop).toBe('4px');
  });
});
