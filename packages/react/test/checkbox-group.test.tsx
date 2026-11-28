/**
 * Customization contract — CheckboxGroup.
 * The original spec tests live in checkbox.test.tsx; this file covers the
 * contract added in K6 (defaults, parts, unstyled, root styles and tokens).
 */
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { ForgeKCProvider, CheckboxGroup } from '../src';

afterEach(cleanup);

const options = [
  { value: 'a', label: 'A' },
  { value: 'b', label: 'B' }
];

describe('CheckboxGroup — customization contract', () => {
  const defaults = {
    components: { defaults: { CheckboxGroup: { size: 'lg', orientation: 'horizontal' } } }
  };

  it('fills undefined props from components.defaults.CheckboxGroup; props win', () => {
    const { container } = render(
      <ForgeKCProvider config={defaults}>
        <CheckboxGroup label="P" options={options} />
      </ForgeKCProvider>
    );
    let group = container.querySelector('fieldset')!;
    expect(group.getAttribute('data-fkc-size')).toBe('lg');
    expect(group.getAttribute('data-fkc-orientation')).toBe('horizontal');

    render(
      <ForgeKCProvider config={defaults}>
        <CheckboxGroup label="P" options={options} size="sm" />
      </ForgeKCProvider>
    );
    group = document.querySelectorAll('fieldset')[1]!;
    expect(group.getAttribute('data-fkc-size')).toBe('sm');
    expect(group.getAttribute('data-fkc-orientation')).toBe('horizontal');
  });

  it('puts classNames and styles on their part, not on the root', () => {
    const { container } = render(
      <CheckboxGroup
        label="P"
        options={options}
        classNames={{ legend: 'legend-class' }}
        styles={{ legend: { color: 'navy' } }}
      />
    );
    const group = container.querySelector('fieldset')!;
    const legend = container.querySelector('legend') as HTMLElement;
    expect(legend.className).toBe('fkc-checkbox-group__legend legend-class');
    expect(legend.style.color).toBe('navy');
    expect(group.className).not.toContain('legend-class');
  });

  it('unstyled drops fkc-* classes but keeps data and ARIA', () => {
    const { container } = render(
      <CheckboxGroup label="P" options={options} error="Bad" unstyled className="app" />
    );
    const group = container.querySelector('fieldset')!;
    expect(group.className).toBe('app');
    expect(group.getAttribute('aria-invalid')).toBe('true');
    expect(group.dataset['fkcSize']).toBe('md');
    expect(container.querySelector('.fkc-checkbox-group__legend')).toBeNull();
  });

  it('style lands on the root and color/background feed the component tokens', () => {
    const { container } = render(
      <CheckboxGroup
        label="P"
        options={options}
        style={{ marginTop: 6 }}
        color="--brand-ink"
        background="#fff"
      />
    );
    const group = container.querySelector('fieldset') as HTMLElement;
    expect(group.style.marginTop).toBe('6px');
    expect(group.style.getPropertyValue('--fkc-checkbox-group-fg')).toBe('var(--brand-ink)');
    expect(group.style.getPropertyValue('--fkc-checkbox-group-bg')).toBe('#fff');
  });

  it('accepts a ReactNode legend and ReactNode option labels', () => {
    const { container } = render(
      <CheckboxGroup
        label={
          <span>
            Custom <strong>legend</strong>
          </span>
        }
        options={[{ value: 'a', label: <em>Option A</em> }, { value: 'b', label: 'Option B' }]}
      />
    );
    const legend = container.querySelector('legend')!;
    expect(legend.querySelector('strong')?.textContent).toBe('legend');
    const first = container.querySelector('input[type="checkbox"]')!.closest('label')!;
    expect(first.querySelector('em')?.textContent).toBe('Option A');
  });
});
