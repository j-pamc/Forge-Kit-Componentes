/**
 * Spec tests — OrgChart on Diagram (spec/components/OrgChart.md; contract: src/OrgChart/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ForgeKCProvider } from '../src';
import { OrgChart, type OrgNode } from '../src/entries/diagrams';
import { DiagramExporter } from '../src/Diagram/export';

afterEach(cleanup);

const tree: OrgNode = {
  id: 'ceo',
  label: 'CEO',
  description: 'Leads the company',
  children: [
    { id: 'cto', label: 'CTO', children: [{ id: 'dev', label: 'Engineering' }] },
    { id: 'cfo', label: 'CFO' }
  ]
};

const node = (id: string) => document.querySelector<SVGGElement>(`.fkc-diagram__node[data-fkc-node="${id}"]`);
const y = (id: string) => Number(/translate\([-\d.]+ ([-\d.]+)\)/.exec(node(id)!.getAttribute('transform')!)![1]);
const x = (id: string) => Number(/translate\(([-\d.]+) /.exec(node(id)!.getAttribute('transform')!)![1]);

describe('OrgChart — nested list alternative (rule 1)', () => {
  it('keeps the hierarchy as nested ul/li in the hidden alternative, without role=tree', () => {
    const { container } = render(<OrgChart label="Company" root={tree} />);
    const hidden = container.querySelector('.fkc-visually-hidden ul')!.parentElement!;
    expect(hidden.querySelector('[role="tree"]')).toBeNull();
    const outer = hidden.querySelector('ul > li')!;
    expect(outer.firstChild?.textContent).toContain('CEO');
    expect(outer.textContent).toContain('Leads the company');
    const inner = outer.querySelector(':scope > ul')!;
    expect(within(inner as HTMLElement).getAllByRole('listitem').length).toBe(3);
    expect(inner.querySelector(':scope > li > ul > li')?.textContent).toContain('Engineering');
  });

  it('draws every node as a card with its label and description in the name', () => {
    render(<OrgChart label="Company" root={tree} />);
    expect(screen.getByRole('img', { name: 'CEO. Leads the company' })).toBeTruthy();
    expect(node('dev')).not.toBeNull();
  });

  it('takes the accessible name from the label prop and falls back to the registry', () => {
    const { rerender } = render(<OrgChart label="Company" root={tree} />);
    expect(screen.getByRole('group', { name: 'Company' })).toBeTruthy();
    rerender(<OrgChart root={tree} />);
    expect(screen.getByRole('group', { name: 'Organisation chart' })).toBeTruthy();
  });

  it('is exported from the diagrams entry only', async () => {
    const main = (await import('../src')) as Record<string, unknown>;
    expect(main.OrgChart).toBeUndefined();
  });
});

describe('OrgChart — selection and collapsible branches (rule 2)', () => {
  it('turns each card into a button when onSelect is set, and Enter and Space activate', () => {
    const onSelect = vi.fn();
    render(<OrgChart label="Company" root={tree} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole('button', { name: 'CTO' }));
    expect(onSelect).toHaveBeenCalledWith('cto');
    node('cfo')!.focus();
    fireEvent.keyDown(node('cfo')!, { key: 'Enter' });
    fireEvent.keyDown(node('cfo')!, { key: ' ' });
    expect(onSelect).toHaveBeenCalledTimes(3);
  });

  it('collapsible shows a toggle with aria-expanded; collapsing removes the branch and relays out', () => {
    render(<OrgChart label="Company" root={tree} collapsible />);
    expect(screen.queryByRole('button', { name: 'Collapse CFO' })).toBeNull(); // a leaf has no toggle
    const toggle = screen.getByRole('button', { name: 'Collapse CTO' });
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(node('dev')).not.toBeNull();
    fireEvent.click(toggle);
    expect(node('dev')).toBeNull();
    expect(screen.getByRole('button', { name: 'Expand CTO' }).getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(screen.getByRole('button', { name: 'Expand CTO' }));
    expect(node('dev')).not.toBeNull();
  });

  it('the hidden list follows the collapsed state', () => {
    const { container } = render(<OrgChart label="Company" root={tree} collapsible />);
    fireEvent.click(screen.getByRole('button', { name: 'Collapse CTO' }));
    expect(container.querySelector('.fkc-visually-hidden ul')!.textContent).not.toContain('Engineering');
  });

  it('shows every branch again when collapsible is switched off', () => {
    const { rerender } = render(<OrgChart root={tree} collapsible label="Org" />);
    fireEvent.click(screen.getByRole('button', { name: 'Collapse CTO' }));
    expect(node('dev')).toBeNull();
    rerender(<OrgChart root={tree} collapsible={false} label="Org" />);
    expect(node('dev')).not.toBeNull();
    expect(screen.queryByRole('button', { name: /collapse|expand/i })).toBeNull();
  });

  it('the Expand and Collapse names come from the orgChart texts of the provider', () => {
    render(
      <ForgeKCProvider texts={{ 'orgChart.collapse': 'Fechar {label}' }}>
        <OrgChart label="Company" root={tree} collapsible />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('button', { name: 'Fechar CTO' })).toBeTruthy();
  });
});

describe('OrgChart — orientation (rule 3)', () => {
  it('sets data-fkc-orientation, vertical by default, and lays the levels accordingly', () => {
    const { container, rerender } = render(<OrgChart label="Company" root={tree} />);
    expect(container.querySelector('.fkc-org-chart')!.getAttribute('data-fkc-orientation')).toBe('vertical');
    expect(y('cto')).toBeGreaterThan(y('ceo'));
    expect(y('cto')).toBe(y('cfo'));
    rerender(<OrgChart label="Company" root={tree} orientation="horizontal" />);
    expect(container.querySelector('.fkc-org-chart')!.getAttribute('data-fkc-orientation')).toBe('horizontal');
    expect(x('cto')).toBeGreaterThan(x('ceo'));
  });

  it('new props: minimap and export', () => {
    const { container } = render(<OrgChart label="Company" root={tree} minimap export={['json']} exportable={DiagramExporter} />);
    expect(container.querySelector('.fkc-diagram__minimap')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Export JSON' })).toBeTruthy();
  });
});

describe('OrgChart — large hierarchy (rule 7)', () => {
  it('renders 200 nodes', () => {
    const big: OrgNode = {
      id: 'root',
      label: 'Root',
      children: Array.from({ length: 10 }, (_, a) => ({
        id: `a${a}`,
        label: `A${a}`,
        children: Array.from({ length: 19 }, (_, b) => ({ id: `a${a}b${b}`, label: `B${a}-${b}` }))
      }))
    };
    const { container } = render(<OrgChart label="Big" root={big} />);
    expect(container.querySelectorAll('.fkc-diagram__node')).toHaveLength(201);
  });
});

describe('OrgChart — styles', () => {
  it('has a stylesheet in the components layer with no literal colours', () => {
    const css = readFileSync(path.join(__dirname, '..', '..', 'styles', 'src', 'components', 'org-chart.css'), 'utf8');
    expect(css).toContain('@layer fkc.components');
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/);
  });
});
