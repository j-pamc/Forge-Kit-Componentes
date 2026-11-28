/**
 * Spec tests — Accordion (spec/components/Accordion.md)
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { render, cleanup, fireEvent, screen } from '@testing-library/react';
import { Accordion, ForgeKCProvider, type AccordionItem } from '../src';

afterEach(cleanup);

const items: AccordionItem[] = [
  { id: 'shipping', title: 'Shipping', content: <p>Shipping details</p> },
  { id: 'billing', title: 'Billing', content: <p>Billing details</p> },
  { id: 'terms', title: 'Terms', disabled: true, content: <p>Terms</p> }
];

const trigger = (name: string) => screen.getByRole('button', { name: new RegExp(name) });

const css = () =>
  readFileSync(
    path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'accordion.css'),
    'utf8'
  );

const rule = (selector: string) => {
  const source = css();
  const start = source.indexOf(`${selector} {`);
  expect(start).toBeGreaterThanOrEqual(0);
  return source.slice(start, source.indexOf('}', start));
};

const expandedTriggers = () =>
  screen.getAllByRole('button').filter((button) => button.getAttribute('aria-expanded') === 'true');

describe('Accordion (spec sections 2-4)', () => {
  it('header is a button inside a heading with the requested level', () => {
    render(<Accordion items={items} defaultValue="shipping" headingLevel={2} />);
    const button = trigger('Shipping');
    const heading = button.closest('h2')!;
    expect(heading).toBeTruthy();
    expect(heading.querySelector('.fkc-accordion__trigger')).toBe(button);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(button.getAttribute('aria-controls')).toBeTruthy();
    const panel = document.getElementById(button.getAttribute('aria-controls')!)!;
    expect(panel.textContent).toContain('Shipping details');
    expect(screen.getByRole('button', { name: /Billing/ }).getAttribute('aria-expanded')).toBe('false');
  });

  it('single type opens one at a time; collapsible allows closing it', () => {
    render(<Accordion items={items} defaultValue="shipping" />);
    fireEvent.click(trigger('Billing'));
    expect(trigger('Shipping').getAttribute('aria-expanded')).toBe('false');
    expect(trigger('Billing').getAttribute('aria-expanded')).toBe('true');
    // not collapsible: clicking the open one keeps it open
    fireEvent.click(trigger('Billing'));
    expect(trigger('Billing').getAttribute('aria-expanded')).toBe('true');
    cleanup();

    render(<Accordion items={items} defaultValue="shipping" collapsible />);
    fireEvent.click(trigger('Shipping'));
    expect(trigger('Shipping').getAttribute('aria-expanded')).toBe('false');
  });

  it('multiple keeps several open (defaultValue accepts an array)', () => {
    render(<Accordion items={items} type="multiple" defaultValue={['shipping', 'billing']} />);
    expect(trigger('Shipping').getAttribute('aria-expanded')).toBe('true');
    expect(trigger('Billing').getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(trigger('Shipping'));
    expect(trigger('Shipping').getAttribute('aria-expanded')).toBe('false');
    expect(trigger('Billing').getAttribute('aria-expanded')).toBe('true');
  });

  it('open items carry data-fkc-open; closed panels are hidden', () => {
    const { container } = render(<Accordion items={items} defaultValue="shipping" />);
    const openItem = trigger('Shipping').closest('.fkc-accordion__item')!;
    expect(openItem.hasAttribute('data-fkc-open')).toBe(true);
    const closedItem = trigger('Billing').closest('.fkc-accordion__item')!;
    expect(closedItem.hasAttribute('data-fkc-open')).toBe(false);
    const closedPanel = document.getElementById(
      trigger('Billing').getAttribute('aria-controls')!
    )!;
    expect(closedPanel.hasAttribute('hidden')).toBe(true);
  });

  it('disabled items never open', () => {
    render(<Accordion items={items} />);
    const terms = trigger('Terms');
    expect((terms as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(terms);
    expect(terms.getAttribute('aria-expanded')).toBe('false');
  });

  it('controlled value and onChange report the open ids', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <Accordion items={items} value={['billing']} onChange={onChange} />
    );
    expect(trigger('Billing').getAttribute('aria-expanded')).toBe('true');
    expect(trigger('Shipping').getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(trigger('Shipping'));
    expect(onChange).toHaveBeenCalledWith(['shipping']); // single: replaces the open one
    rerender(<Accordion items={items} value={['shipping', 'billing']} onChange={onChange} />);
    expect(trigger('Shipping').getAttribute('aria-expanded')).toBe('true');
  });

  it('exposes the label as the accessible name of the group', () => {
    render(<Accordion items={items} label="Shipping options" />);
    const group = screen.getByRole('group', { name: 'Shipping options' });
    expect(group.className).toContain('fkc-accordion');
  });

  it('names each panel with its trigger', () => {
    render(<Accordion items={items} defaultValue="shipping" />);
    const button = trigger('Shipping');
    const panel = document.getElementById(button.getAttribute('aria-controls')!)!;
    expect(button.id).toBeTruthy();
    expect(panel.getAttribute('role')).toBe('region');
    expect(panel.getAttribute('aria-labelledby')).toBe(button.id);
  });

  it('reconciles removed ids and reports the new open list', () => {
    const onChange = vi.fn();
    const withoutBilling = items.filter((item) => item.id !== 'billing');
    const { rerender } = render(
      <Accordion
        items={items}
        type="multiple"
        value={['shipping', 'billing']}
        onChange={onChange}
      />
    );
    rerender(
      <Accordion
        items={withoutBilling}
        type="multiple"
        value={['shipping', 'billing']}
        onChange={onChange}
      />
    );
    expect(trigger('Shipping').getAttribute('aria-expanded')).toBe('true');
    expect(onChange).toHaveBeenCalledWith(['shipping']);
  });

  it('cleans removed ids from uncontrolled state so a returned item stays closed', () => {
    const withoutBilling = items.filter((item) => item.id !== 'billing');
    const { rerender } = render(
      <Accordion items={items} type="multiple" defaultValue={['shipping', 'billing']} />
    );
    rerender(
      <Accordion items={withoutBilling} type="multiple" defaultValue={['shipping', 'billing']} />
    );
    expect(trigger('Shipping').getAttribute('aria-expanded')).toBe('true');
    rerender(
      <Accordion items={items} type="multiple" defaultValue={['shipping', 'billing']} />
    );
    expect(trigger('Billing').getAttribute('aria-expanded')).toBe('false');
  });

  it('builds unique valid ids from duplicated or spaced item ids', () => {
    const oddItems: AccordionItem[] = [
      { id: 'first item', title: 'First', content: <p>First</p> },
      { id: 'first item', title: 'Second', content: <p>Second</p> }
    ];
    render(<Accordion items={oddItems} />);
    const first = trigger('First');
    const second = trigger('Second');
    const firstPanelId = first.getAttribute('aria-controls')!;
    const secondPanelId = second.getAttribute('aria-controls')!;
    expect(firstPanelId).not.toBe(secondPanelId);
    for (const id of [first.id, second.id, firstPanelId, secondPanelId]) {
      expect(id).not.toMatch(/\s/);
      expect(document.getElementById(id)).toBeTruthy();
    }
  });

  it('single mode renders at most one open panel for a controlled value with several ids', () => {
    render(<Accordion items={items} value={['shipping', 'billing']} onChange={() => {}} />);
    expect(expandedTriggers()).toHaveLength(1);
  });
});

describe('Accordion — visual and high contrast (spec section 5)', () => {
  it('uses the stroke token for the item border instead of a literal size', () => {
    const item = rule('.fkc-accordion__item');
    expect(item).toContain('border: var(--fkc-stroke-1) solid var(--fkc-color-border);');
    expect(item).not.toContain('1px');
  });

  it('does not clip the trigger focus ring on the first and last rows', () => {
    expect(rule('.fkc-accordion__item')).not.toContain('overflow: hidden');
    const triggerRule = rule('.fkc-accordion__trigger');
    expect(triggerRule).toContain('border-start-start-radius: var(--fkc-accordion-radius);');
    expect(triggerRule).toContain('border-start-end-radius: var(--fkc-accordion-radius);');
  });

  it('wraps long unbroken titles instead of clipping them', () => {
    expect(rule('.fkc-accordion__title')).toContain('overflow-wrap: anywhere;');
  });

  it('keeps the open affordance in forced colors', () => {
    const source = css();
    const forced = source.slice(source.indexOf('@media (forced-colors: active)'));
    expect(forced).toContain('.fkc-accordion__item[data-fkc-open] .fkc-accordion__icon');
    expect(forced).toContain('color: Highlight;');
  });

  it('removes the rotation transition when motion is reduced', () => {
    const source = css();
    const reduced = source.slice(source.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(reduced).toContain('.fkc-accordion__icon');
    expect(reduced).toContain('transition: none;');
  });

  it('animates panel height with interpolate-size and a grid fallback (T1290)', () => {
    const source = css();
    expect(rule('.fkc-accordion__panel')).toContain('interpolate-size: allow-keywords');
    expect(rule('.fkc-accordion__panel[hidden]')).toContain('block-size: 0');
    expect(source).toContain('@supports not (interpolate-size: allow-keywords)');
    expect(source).toContain('grid-template-rows: 0fr');
    expect(source).toContain('.fkc-accordion__item[data-fkc-open] .fkc-accordion__icon');
    expect(rule('.fkc-accordion__icon')).toContain('transition: rotate');
  });
});

describe('Accordion — customization contract', () => {
  it('applies props from components.defaults.Accordion and lets an explicit prop win', () => {
    const config = {
      components: { defaults: { Accordion: { type: 'multiple', headingLevel: 2 } } }
    };
    const { unmount } = render(
      <ForgeKCProvider config={config}>
        <Accordion items={items} />
      </ForgeKCProvider>
    );
    const root = document.querySelector('.fkc-accordion') as HTMLElement;
    expect(root.getAttribute('data-fkc-type')).toBe('multiple');
    expect(trigger('Shipping').closest('h2')).toBeTruthy();
    unmount();

    render(
      <ForgeKCProvider config={config}>
        <Accordion items={items} type="single" headingLevel={4} />
      </ForgeKCProvider>
    );
    const explicit = document.querySelector('.fkc-accordion') as HTMLElement;
    expect(explicit.getAttribute('data-fkc-type')).toBe('single');
    expect(trigger('Shipping').closest('h4')).toBeTruthy();
  });

  it('puts classNames.root on the root and classNames.<part> on the part', () => {
    render(
      <Accordion
        items={items}
        className="root-class"
        classNames={{ root: 'named-root', trigger: 'trigger-class', panel: 'panel-class' }}
      />
    );
    const root = document.querySelector('.fkc-accordion') as HTMLElement;
    expect(root.className).toBe('fkc-accordion named-root root-class');
    expect(trigger('Shipping').className).toBe('fkc-accordion__trigger trigger-class');
    const panel = document.getElementById(trigger('Shipping').getAttribute('aria-controls')!)!;
    expect(panel.className).toBe('fkc-accordion__panel panel-class');
  });

  it('unstyled removes the fkc-* classes but keeps data-* and ARIA', () => {
    render(<Accordion items={items} unstyled className="app-accordion" />);
    const root = document.querySelector('div.app-accordion') as HTMLElement;
    expect(root.className).toBe('app-accordion');
    expect(root.getAttribute('role')).toBe('group');
    expect(root.hasAttribute('data-fkc-type')).toBe(true);
    expect(trigger('Shipping').className).toBe('');
    expect(trigger('Shipping').getAttribute('aria-expanded')).toBe('false');
    expect(document.querySelector('.fkc-accordion__item')).toBeNull();
  });

  it('puts style on the root and styles.<part> on the part', () => {
    render(
      <Accordion
        items={items}
        data-testid="accordion-root"
        style={{ width: '12rem' }}
        styles={{ trigger: { color: 'red' } }}
      />
    );
    const root = screen.getByTestId('accordion-root') as HTMLElement;
    expect(root.tagName).toBe('DIV');
    expect(root.style.width).toBe('12rem');
    expect(trigger('Shipping').style.color).toBe('red');
  });

  it('feeds color and background into the component tokens', () => {
    render(<Accordion items={items} color="#111111" background="--brand-bg" />);
    const root = document.querySelector('.fkc-accordion') as HTMLElement;
    expect(root.style.getPropertyValue('--fkc-accordion-fg')).toBe('#111111');
    expect(root.style.getPropertyValue('--fkc-accordion-bg')).toBe('var(--brand-bg)');
  });
});
