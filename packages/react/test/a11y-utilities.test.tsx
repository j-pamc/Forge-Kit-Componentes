/**
 * Spec tests — A40 accessibility utilities (VisuallyHidden, LiveRegion, SkipLink).
 */
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ForgeKCProvider, LiveRegion, SkipLink, VisuallyHidden } from '../src';

afterEach(cleanup);

describe('VisuallyHidden', () => {
  it('renders its children in a visually hidden span', () => {
    render(<VisuallyHidden>Only screen readers</VisuallyHidden>);
    const node = screen.getByText('Only screen readers');
    expect(node.className).toContain('fkc-visually-hidden');
    expect(node.tagName).toBe('SPAN');
  });

  it('supports a different element', () => {
    render(
      <VisuallyHidden as="div" data-testid="vh">
        Hidden text
      </VisuallyHidden>
    );
    expect(screen.getByTestId('vh').tagName).toBe('DIV');
  });
});

describe('LiveRegion', () => {
  it('is a polite status region by default and announces its message', () => {
    render(<LiveRegion message="Saved" />);
    const region = screen.getByRole('status');
    expect(region.getAttribute('aria-live')).toBe('polite');
    expect(region.getAttribute('aria-atomic')).toBe('true');
    expect(region.textContent).toBe('Saved');
  });

  it('uses role=alert for assertive announcements', () => {
    render(<LiveRegion politeness="assertive" message="Connection lost" />);
    const region = screen.getByRole('alert');
    expect(region.getAttribute('aria-live')).toBe('assertive');
    expect(region.textContent).toBe('Connection lost');
  });

  it('marks busy work and accepts children', () => {
    render(
      <LiveRegion busy>
        <span>Loading</span>
      </LiveRegion>
    );
    const region = screen.getByRole('status');
    expect(region.getAttribute('aria-busy')).toBe('true');
    expect(region.textContent).toBe('Loading');
  });

  it('is visually hidden by default and can be shown', () => {
    const { rerender } = render(<LiveRegion message="Hidden" />);
    expect(screen.getByRole('status').className).toContain('fkc-live-region');
    expect(screen.getByRole('status').hasAttribute('data-fkc-visible')).toBe(false);
    rerender(<LiveRegion message="Shown" visible />);
    expect(screen.getByRole('status').getAttribute('data-fkc-visible')).toBe('');
  });
});

describe('SkipLink', () => {
  it('renders a named anchor to the main landmark', () => {
    render(<SkipLink href="#main" />);
    const link = screen.getByRole('link', { name: 'Skip to content' });
    expect(link.getAttribute('href')).toBe('#main');
    expect(link.className).toContain('fkc-skip-link');
  });

  it('takes a custom label and href', () => {
    render(<SkipLink href="#content" label="Skip to the content" />);
    expect(screen.getByRole('link', { name: 'Skip to the content' }).getAttribute('href')).toBe(
      '#content'
    );
  });

  it('reads the label from the provider texts', () => {
    render(
      <ForgeKCProvider texts={{ 'appShell.skipToContent': 'Ir para o conteúdo' }}>
        <SkipLink href="#main" />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('link', { name: 'Ir para o conteúdo' })).toBeTruthy();
  });
});

describe('LiveRegion — audit fixes', () => {
  it('a visible region wraps long unbroken messages inside a narrow container', () => {
    const css = readFileSync(path.resolve(process.cwd(), '..', 'styles', 'src', 'base.css'), 'utf8');
    expect(css).toMatch(/\.fkc-live-region\[data-fkc-visible\] \{[^}]*overflow-wrap: anywhere/);
  });
});

describe('SkipLink — audit fixes', () => {
  it('an empty label falls back to the default text instead of an unnamed link', () => {
    render(<SkipLink label="" />);
    expect(screen.getByRole('link', { name: 'Skip to content' })).toBeTruthy();
  });
});

describe('VisuallyHidden — audit fixes', () => {
  it('the clipped box does not swallow clicks (pointer-events: none)', () => {
    const css = readFileSync(path.resolve(process.cwd(), '..', 'styles', 'src', 'base.css'), 'utf8');
    const rule = css.slice(css.indexOf('.fkc-visually-hidden {'));
    expect(rule.slice(0, rule.indexOf('}'))).toContain('pointer-events: none');
  });
});
