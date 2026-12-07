/**
 * Spec tests — Hierarchy (spec/components/Hierarchy.md)
 *
 * The unified viewer replaces OrgChart and MindMap: the layout is a prop, the node model is shared.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { Hierarchy, type HierarchyNode } from '../src/entries/diagrams';
import { MindMap, OrgChart } from './diagram-shims';
import { ForgeKCProvider } from '../src';

afterEach(cleanup);

const tree: HierarchyNode = {
  id: 'ceo',
  label: 'CEO',
  description: 'Leads the company',
  children: [
    { id: 'cto', label: 'CTO', children: [{ id: 'dev', label: 'Engineering' }] },
    { id: 'cfo', label: 'CFO' }
  ]
};

const mind: HierarchyNode = {
  id: 'idea',
  label: 'Launch',
  children: [
    { id: 'a', label: 'Product', children: [{ id: 'a1', label: 'Scope' }, { id: 'a2', label: 'Design' }] },
    { id: 'b', label: 'Market' },
    { id: 'c', label: 'People' },
    { id: 'd', label: 'Budget' }
  ]
};

const node = (id: string) => document.querySelector<SVGGElement>(`.fkc-diagram__node[data-fkc-node="${id}"]`);
const count = (container: HTMLElement) => container.querySelectorAll('.fkc-diagram__node').length;

describe('Hierarchy — two layouts, one model (rule 1)', () => {
  it('org renders the same nodes as OrgChart', () => {
    const old = render(<OrgChart label="Company" root={tree} />);
    const expected = count(old.container);
    old.unmount();

    const { container } = render(<Hierarchy label="Company" value={tree} />);
    expect(count(container)).toBe(expected);
    expect(container.querySelector('.fkc-hierarchy.fkc-org-chart')).not.toBeNull();
    expect(container.querySelector('.fkc-hierarchy')!.getAttribute('data-fkc-layout')).toBe('org');
  });

  it('mind renders the same nodes as MindMap', () => {
    const old = render(<MindMap label="Launch plan" root={mind} />);
    const expected = count(old.container);
    old.unmount();

    const { container } = render(<Hierarchy label="Launch plan" value={mind} layout="mind" />);
    expect(count(container)).toBe(expected);
    expect(container.querySelector('.fkc-hierarchy.fkc-mind-map')).not.toBeNull();
    expect(container.querySelector('.fkc-hierarchy')!.getAttribute('data-fkc-layout')).toBe('mind');
  });

  it('shows the role as the description when the description is absent', () => {
    render(<Hierarchy label="Company" value={{ id: 'ceo', label: 'CEO', role: 'Chief Executive' }} />);
    expect(screen.getByRole('img', { name: 'CEO. Chief Executive' })).toBeTruthy();
  });

  it('org draws 200 x 64 cards with initials and rounded elbow connectors', () => {
    const { container } = render(
      <Hierarchy
        label="Company"
        value={{
          id: 'ada',
          label: 'Ada Lovelace',
          role: 'CEO',
          children: [
            { id: 'alan', label: 'Alan Turing' },
            { id: 'grace', label: 'Grace Hopper' }
          ]
        }}
      />
    );
    const card = node('ada')!;
    const box = card.querySelector('.fkc-diagram__box')!;
    expect(box.getAttribute('width')).toBe('200');
    expect(box.getAttribute('height')).toBe('64');
    expect(card.querySelector('.fkc-diagram__initials')!.textContent).toBe('AL');
    expect(card.getAttribute('data-fkc-root')).toBe('');
    expect(container.querySelector('path.fkc-diagram__edge')!.getAttribute('d')).toContain('Q');
  });

  it('mind gives first-level branches their own colours and curves the edges', () => {
    const { container } = render(<Hierarchy label="Launch plan" value={mind} layout="mind" />);
    const branches = ['a', 'b', 'c', 'd'].map((id) => node(id)!);
    expect(new Set(branches.map((branch) => branch.getAttribute('data-fkc-branch'))).size).toBe(4);
    const styles = branches.map((branch) => branch.getAttribute('style') ?? '');
    expect(styles.every((style) => /--fkc-branch-color: var\(--fkc-chart-[1-8]\)/.test(style))).toBe(true);
    expect(new Set(styles).size).toBe(4);

    const edges = [...container.querySelectorAll<SVGPathElement>('path.fkc-diagram__edge')];
    expect(edges.length).toBeGreaterThan(0);
    expect(edges.every((edge) => (edge.getAttribute('d') ?? '').includes('C'))).toBe(true);
    expect(new Set(edges.map((edge) => edge.getAttribute('stroke'))).size).toBe(4);
    expect(node('idea')!.getAttribute('data-fkc-shape')).toBe('pill');
  });
});

describe('Hierarchy — collapsing (rule 2)', () => {
  it('org collapse hides the branch and shows the hidden count', () => {
    const { container } = render(<Hierarchy label="Company" value={tree} collapsible />);
    expect(count(container)).toBe(4);

    fireEvent.click(screen.getByRole('button', { name: 'Collapse CTO' }));
    expect(node('dev')).toBeNull();
    expect(screen.getByRole('img', { name: 'CTO. 1 hidden' })).toBeTruthy();
  });

  it('mind collapse hides the branch and shows the hidden count', () => {
    const { container } = render(<Hierarchy label="Launch plan" value={mind} layout="mind" />);
    expect(count(container)).toBe(7);

    fireEvent.click(screen.getByRole('button', { name: 'Collapse Product' }));
    expect(node('a1')).toBeNull();
    expect(screen.getByRole('img', { name: 'Product. 2 hidden' })).toBeTruthy();
    expect(node('a')!.querySelector('.fkc-diagram__badge')!.textContent).toBe('+2');
  });

  it('defaultCollapsed starts branches collapsed', () => {
    render(<Hierarchy label="Launch plan" value={mind} layout="mind" defaultCollapsed={['a']} />);
    expect(node('a1')).toBeNull();
    expect(screen.getByRole('img', { name: 'Product. 2 hidden' })).toBeTruthy();
  });
});

describe('Hierarchy — Diagram values and props (rule 3)', () => {
  it('accepts defaultValue and passes selection through', () => {
    const onSelect = vi.fn();
    render(<Hierarchy label="Launch plan" defaultValue={mind} layout="mind" selected="b" onSelect={onSelect} />);
    expect(node('b')!.getAttribute('data-fkc-selected')).toBe('');
    fireEvent.click(screen.getByRole('button', { name: 'Market' }));
    expect(onSelect).toHaveBeenCalledWith('b');
  });

  it('takes the accessible name from the prop and falls back to the layout registry entry', () => {
    const { rerender } = render(<Hierarchy value={tree} />);
    expect(screen.getByRole('group', { name: 'Organisation chart' })).toBeTruthy();
    rerender(<Hierarchy value={tree} layout="mind" />);
    expect(screen.getByRole('group', { name: 'Mind map' })).toBeTruthy();
  });

  it('maps orientation only for the org layout', () => {
    const { container, rerender } = render(<Hierarchy label="Company" value={tree} />);
    expect(container.querySelector('.fkc-hierarchy')!.getAttribute('data-fkc-orientation')).toBe('vertical');
    rerender(<Hierarchy label="Company" value={tree} orientation="horizontal" />);
    expect(container.querySelector('.fkc-hierarchy')!.getAttribute('data-fkc-orientation')).toBe('horizontal');
    rerender(<Hierarchy label="Launch plan" value={mind} layout="mind" />);
    expect(container.querySelector('.fkc-hierarchy')!.getAttribute('data-fkc-orientation')).toBeNull();
  });
});

describe('Hierarchy — customization contract', () => {
  it('a provider default fills an undefined prop', () => {
    render(
      <ForgeKCProvider config={{ components: { defaults: { Hierarchy: { label: 'From config' } } } }}>
        <Hierarchy value={tree} />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('group', { name: 'From config' })).toBeTruthy();
  });

  it('classNames.root and style land on the root', () => {
    const { container } = render(
      <Hierarchy value={tree} classNames={{ root: 'my-hierarchy' }} style={{ marginTop: 4 }} />
    );
    const root = container.querySelector('.my-hierarchy') as HTMLElement;
    expect(root.className).toContain('fkc-hierarchy');
    expect(root.style.marginTop).toBe('4px');
  });

  it('unstyled drops the base classes but keeps data-* and ARIA', () => {
    const { container } = render(<Hierarchy value={tree} unstyled className="app-tree" />);
    const root = container.querySelector('.app-tree') as HTMLElement;
    expect(root.className.split(' ')).not.toContain('fkc-hierarchy');
    expect(root.className.split(' ')).not.toContain('fkc-org-chart');
    expect(root.className).toContain('app-tree');
    expect(root.hasAttribute('data-fkc-orientation')).toBe(true);
    expect(container.querySelector('[role="group"]')).toBeTruthy();
  });
});
