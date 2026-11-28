/** Spec tests — FieldGroup customization contract. */
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup, screen } from '@testing-library/react';
import { ForgeKCProvider, FieldGroup } from '../src';

afterEach(cleanup);

describe('FieldGroup — customization contract', () => {
  it('fills error from components.defaults.FieldGroup', () => {
    render(
      <ForgeKCProvider config={{ components: { defaults: { FieldGroup: { error: 'Default error' } } } }}>
        <FieldGroup label="Addresses"><input /></FieldGroup>
      </ForgeKCProvider>
    );
    expect(screen.getByText('Default error')).toBeTruthy();
    expect(screen.getByRole('group').getAttribute('aria-invalid')).toBe('true');
  });

  it('puts classNames.legend on the legend', () => {
    render(<FieldGroup label="Addresses" classNames={{ legend: 'app-legend' }}><input /></FieldGroup>);
    expect(screen.getByText('Addresses').className).toBe('fkc-field-group__legend app-legend');
  });

  it('unstyled removes the fkc-field-group classes but keeps data-* and consumer classes', () => {
    const { container } = render(
      <FieldGroup label="Addresses" error="Bad" unstyled className="app-field"><input /></FieldGroup>
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toBe('app-field');
    expect(root.getAttribute('data-fkc-invalid')).toBe('');
    expect(container.querySelector('.fkc-field-group__error')).toBeNull();
  });

  it('puts style on the root', () => {
    const { container } = render(<FieldGroup label="Addresses" style={{ marginTop: 4 }}><input /></FieldGroup>);
    expect((container.firstElementChild as HTMLElement).style.marginTop).toBe('4px');
  });
});
