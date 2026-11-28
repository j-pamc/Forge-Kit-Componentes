/**
 * Spec tests — ButtonGroup (spec/components/ButtonGroup.md; contract: src/ButtonGroup/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ButtonGroup, Button, ForgeKCProvider } from '../src';

afterEach(cleanup);

describe('ButtonGroup — render and attributes', () => {
  it('div with role group, class fkc-button-group and the default data attributes', () => {
    render(
      <ButtonGroup label="Text alignment">
        <Button>Left</Button>
      </ButtonGroup>
    );
    const el = screen.getByRole('group', { name: 'Text alignment' });
    expect(el.tagName).toBe('DIV');
    expect(el.className).toContain('fkc-button-group');
    expect(el.getAttribute('data-fkc-orientation')).toBe('horizontal');
    expect(el.getAttribute('data-fkc-size')).toBe('md');
    expect(el.getAttribute('data-fkc-attached')).toBe('true');
  });

  it('orientation, size and attached reflect in the attributes', () => {
    const { rerender } = render(
      <ButtonGroup label="Actions" orientation="vertical" size="sm" attached={false}>
        <Button>One</Button>
      </ButtonGroup>
    );
    let el = screen.getByRole('group', { name: 'Actions' });
    expect(el.getAttribute('data-fkc-orientation')).toBe('vertical');
    expect(el.getAttribute('data-fkc-size')).toBe('sm');
    expect(el.getAttribute('data-fkc-attached')).toBe('false');

    rerender(
      <ButtonGroup label="Actions" orientation="horizontal" size="lg">
        <Button>One</Button>
      </ButtonGroup>
    );
    el = screen.getByRole('group', { name: 'Actions' });
    expect(el.getAttribute('data-fkc-orientation')).toBe('horizontal');
    expect(el.getAttribute('data-fkc-size')).toBe('lg');
    expect(el.getAttribute('data-fkc-attached')).toBe('true');
  });

  it('appends className to the root class', () => {
    render(
      <ButtonGroup label="Actions" className="custom">
        <Button>One</Button>
      </ButtonGroup>
    );
    const el = screen.getByRole('group', { name: 'Actions' });
    expect(el.className).toBe('fkc-button-group custom');
  });
});

describe('ButtonGroup — attached geometry (behaviour 2)', () => {
  it('collapses inner radii and overlaps inner borders by one stroke token', () => {
    const css = readFileSync(
      path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'button-group.css'),
      'utf8'
    );
    expect(css).toContain('@layer fkc.components');
    expect(css).toContain('--_overlap: calc(-1 * var(--fkc-stroke-1))');
    expect(css).toContain('margin-inline-start: var(--fkc-button-group-overlap, var(--_overlap))');
    expect(css).toContain('margin-block-start: var(--fkc-button-group-overlap, var(--_overlap))');
    expect(css).toContain('border-start-start-radius: 0');
    expect(css).toContain('border-end-end-radius: 0');
    expect(css).toContain('[data-fkc-attached="true"]');
  });
});

describe('ButtonGroup — inherited attributes (behaviour 1)', () => {
  it('keeps a caller aria-label instead of overwriting it with an empty label', () => {
    render(
      <ButtonGroup aria-label="Custom name">
        <Button>One</Button>
      </ButtonGroup>
    );
    expect(screen.getByRole('group', { name: 'Custom name' })).toBeTruthy();
  });

  it('an explicit empty aria-label does not suppress the label prop', () => {
    render(
      <ButtonGroup label="Text alignment" aria-label="">
        <Button>One</Button>
      </ButtonGroup>
    );
    const group = screen.getByRole('group', { name: 'Text alignment' });
    expect(group.getAttribute('aria-label')).toBe('Text alignment');
  });

  it('keeps a caller aria-labelledby so the group can be named by another element', () => {
    render(
      <>
        <span id="group-title">View options</span>
        <ButtonGroup aria-labelledby="group-title">
          <Button>One</Button>
        </ButtonGroup>
      </>
    );
    expect(screen.getByRole('group', { name: 'View options' })).toBeTruthy();
  });

  it('keeps a caller role so toolbar and radiogroup uses are possible', () => {
    render(
      <ButtonGroup role="toolbar" label="Formatting">
        <Button>One</Button>
      </ButtonGroup>
    );
    expect(screen.getByRole('toolbar', { name: 'Formatting' })).toBeTruthy();
    expect(screen.queryByRole('group')).toBeNull();
  });
});

describe('ButtonGroup — no extra keyboard behaviour (behaviour 6)', () => {
  it('keeps every child button in the normal tab order and adds no arrow-key focus', () => {
    render(
      <ButtonGroup label="Actions">
        <Button>One</Button>
        <Button>Two</Button>
      </ButtonGroup>
    );
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(2);
    for (const button of buttons) {
      expect(button.tagName).toBe('BUTTON');
      expect(button.hasAttribute('tabindex')).toBe(false);
      expect(button.tabIndex).toBe(0);
    }
    buttons[0]!.focus();
    fireEvent.keyDown(buttons[0]!, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(buttons[0]);
  });
});

describe('ButtonGroup — accessible name (behaviour 7)', () => {
  it('without a label there is no aria-label and a dev console error is logged', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ButtonGroup>
        <Button>One</Button>
      </ButtonGroup>
    );
    const el = screen.getByRole('group');
    expect(el.hasAttribute('aria-label')).toBe(false);
    const log = spy.mock.calls.flat().join(' ');
    expect(log).toContain('[ForgeKC]');
    expect(log).toContain('no label');
  });

  it('with a label the group is named and no error is logged', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ButtonGroup label="Text alignment">
        <Button>Left</Button>
      </ButtonGroup>
    );
    expect(screen.getByRole('group', { name: 'Text alignment' })).toBeTruthy();
    expect(spy).not.toHaveBeenCalled();
  });

  it('warns once per mount, not on every render', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { rerender } = render(
      <ButtonGroup>
        <Button>One</Button>
      </ButtonGroup>
    );
    rerender(
      <ButtonGroup>
        <Button>Two</Button>
      </ButtonGroup>
    );
    const warnings = spy.mock.calls.flat().filter((entry) => String(entry).includes('[ForgeKC]'));
    expect(warnings).toHaveLength(1);
  });
});

describe('ButtonGroup — narrow hosts and merged-stroke layering (CSS)', () => {
  const css = readFileSync(
    path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'button-group.css'),
    'utf8'
  );

  it('lets a detached group wrap and an attached row scroll instead of overflowing', () => {
    expect(css).toContain('min-inline-size: 0');
    expect(css).toContain('flex-wrap: wrap');
    expect(css).toContain('overflow-inline: auto');
    expect(css).toMatch(/\[data-fkc-attached="true"\]\[data-fkc-orientation="horizontal"\]\s*\{[^}]*overflow-inline: auto/);
  });

  it('keeps the focused member above the overlapped neighbour', () => {
    expect(css).toContain(':focus-visible');
    expect(css).toContain(':focus-within');
    expect(css).toMatch(/:focus-visible\s*\{[^}]*z-index:\s*1/);
    expect(css).toMatch(/:focus-within\s*\{[^}]*z-index:\s*1/);
  });

  it('merges strokes only on button children, never on separators or plain wrappers', () => {
    expect(css).not.toMatch(/>\s*\*/);
    expect(css).toMatch(/>\s*:where\(button, \.fkc-button/);
  });

  it('keeps the merged stroke visible in forced-colors mode', () => {
    expect(css).toContain('@media (forced-colors: active)');
    expect(css).toMatch(/forced-colors: active[\s\S]*ButtonText/);
  });
});

describe('ButtonGroup — customization contract', () => {
  it('fills orientation from components.defaults.ButtonGroup', () => {
    const { container } = render(
      <ForgeKCProvider config={{ components: { defaults: { ButtonGroup: { orientation: 'vertical' } } } }}>
        <ButtonGroup label="Actions"><Button>One</Button></ButtonGroup>
      </ForgeKCProvider>
    );
    expect((container.querySelector('.fkc-button-group') as HTMLElement).getAttribute('data-fkc-orientation')).toBe('vertical');
  });

  it('puts classNames.root on the root', () => {
    const { container } = render(
      <ButtonGroup label="Actions" classNames={{ root: 'app-group' }}><Button>One</Button></ButtonGroup>
    );
    expect((container.querySelector('.fkc-button-group') as HTMLElement).className).toBe('fkc-button-group app-group');
  });

  it('unstyled removes the base class but keeps data attributes and the consumer class', () => {
    const { container } = render(
      <ButtonGroup label="Actions" unstyled className="app-group"><Button>One</Button></ButtonGroup>
    );
    const root = container.querySelector('[data-fkc-orientation]') as HTMLElement;
    expect(root.className).toBe('app-group');
    expect(root.getAttribute('data-fkc-size')).toBe('md');
  });

  it('puts style on the root', () => {
    const { container } = render(
      <ButtonGroup label="Actions" style={{ marginTop: 4 }}><Button>One</Button></ButtonGroup>
    );
    expect((container.querySelector('.fkc-button-group') as HTMLElement).style.marginTop).toBe('4px');
  });
});
