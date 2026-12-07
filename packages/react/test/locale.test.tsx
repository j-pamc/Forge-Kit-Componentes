import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { ForgeKCProvider, Progress, Select, Pagination, Badge, Icon } from '../src';

afterEach(cleanup);

describe('ForgeKCProvider locale (T3.7)', () => {
  it('without locale the English defaults apply', () => {
    render(<Progress shape="spinner" />);
    expect(screen.getByRole('status').getAttribute('aria-label')).toBe('Loading…');
  });

  it('pt-AO, fr and es switch the built-in texts', () => {
    const { rerender } = render(
      <ForgeKCProvider locale="pt-AO">
        <Progress shape="spinner" />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('status').getAttribute('aria-label')).toBe('A carregar…');
    rerender(
      <ForgeKCProvider locale="fr">
        <Progress shape="spinner" />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('status').getAttribute('aria-label')).toBe('Chargement…');
    rerender(
      <ForgeKCProvider locale="es-MX">
        <Progress shape="spinner" />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('status').getAttribute('aria-label')).toBe('Cargando…');
  });

  it('texts override the pack and an unknown locale falls back to English', () => {
    const { rerender } = render(
      <ForgeKCProvider locale="fr" texts={{ 'spinner.label': 'Patientez' }}>
        <Progress shape="spinner" />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('status').getAttribute('aria-label')).toBe('Patientez');
    rerender(
      <ForgeKCProvider locale="de">
        <Progress shape="spinner" />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('status').getAttribute('aria-label')).toBe('Loading…');
  });

  it('components with several texts read the pack (Pagination landmark, Badge remove)', () => {
    render(
      <ForgeKCProvider locale="pt-AO">
        <Pagination total={30} pageSize={10} page={1} onChange={() => {}} />
        <Badge removable onRemove={() => {}}>Novo</Badge>
        <Select editable label="Pesquisa" options={[]} />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('navigation', { name: 'Paginação' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Remover/ })).toBeTruthy();
  });
});

describe('ForgeKCProvider manageTheme', () => {
  it('manageTheme={false} leaves data-mode and the cookie to the app', () => {
    document.documentElement.setAttribute('data-mode', 'dark');
    render(
      <ForgeKCProvider mode="light" manageTheme={false}>
        <Progress shape="spinner" />
      </ForgeKCProvider>
    );
    expect(document.documentElement.getAttribute('data-mode')).toBe('dark');
    cleanup();
    render(
      <ForgeKCProvider mode="light">
        <Progress shape="spinner" />
      </ForgeKCProvider>
    );
    expect(document.documentElement.getAttribute('data-mode')).toBe('light');
    document.documentElement.removeAttribute('data-mode');
  });
});

describe('ForgeKCProvider icons', () => {
  it('renders a registered icon and prefers it over the core set', () => {
    const { container } = render(
      <ForgeKCProvider icons={{ rocket: { d: 'M1 1h22v22H1z' }, check: { d: 'M2 2l20 20' } }}>
        <Icon name="rocket" label="Launch" />
        <Icon name="check" />
      </ForgeKCProvider>
    );
    const paths = container.querySelectorAll('svg path');
    expect(paths[0]!.getAttribute('d')).toBe('M1 1h22v22H1z');
    expect(paths[1]!.getAttribute('d')).toBe('M2 2l20 20');
    expect(container.querySelector('svg[role="img"]')!.getAttribute('aria-label')).toBe('Launch');
  });

  it('still resolves the core set without a provider', () => {
    const { container } = render(<Icon name="check" />);
    expect(container.querySelector('svg path')).toBeTruthy();
  });
});
