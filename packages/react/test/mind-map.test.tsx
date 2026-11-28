/**
 * Spec tests — MindMap (spec/components/MindMap.md; contract: src/MindMap/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { MindMap, type MindNode } from '../src/entries/diagrams';

afterEach(cleanup);

const root: MindNode = {
  id: 'idea',
  label: 'Launch',
  children: [
    { id: 'a', label: 'Product', children: [{ id: 'a1', label: 'Scope' }, { id: 'a2', label: 'Design' }] },
    { id: 'b', label: 'Market' },
    { id: 'c', label: 'People' },
    { id: 'd', label: 'Budget' }
  ]
};

const node = (id: string) => document.querySelector<SVGGElement>(`.fkc-diagram__node[data-fkc-node="${id}"]`)!;
const pos = (id: string) => {
  const m = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(node(id).getAttribute('transform')!)!;
  return { x: Number(m[1]), y: Number(m[2]) };
};

describe('MindMap — layout (rule 1)', () => {
  it('puts the root in the middle with the first half of the branches on the right and the rest on the left', () => {
    render(<MindMap root={root} />);
    expect(pos('idea').x).toBe(0);
    expect(pos('a').x).toBeGreaterThan(pos('idea').x);
    expect(pos('b').x).toBeGreaterThan(pos('idea').x);
    expect(pos('c').x).toBeLessThan(pos('idea').x);
    expect(pos('d').x).toBeLessThan(pos('idea').x);
  });

  it('grandchildren keep growing away from the root on their side', () => {
    render(<MindMap root={root} />);
    expect(pos('a1').x).toBeGreaterThan(pos('a').x);
    expect(pos('a1').y).not.toBe(pos('a2').y);
  });

  it('draws one line per branch with no arrowheads, and the name falls back to the registry', () => {
    const { container } = render(<MindMap root={root} />);
    expect(container.querySelectorAll('path.fkc-diagram__edge')).toHaveLength(6);
    expect(container.querySelector('path.fkc-diagram__edge')!.getAttribute('marker-end')).toBeNull();
    expect(screen.getByRole('group', { name: 'Mind map' })).toBeTruthy();
    expect(container.querySelector('.fkc-mind-map')).not.toBeNull();
  });

  it('a single branch grows right and the left side stays empty', () => {
    render(<MindMap root={{ id: 'r', label: 'R', children: [{ id: 'x', label: 'X' }] }} />);
    expect(pos('x').x).toBeGreaterThan(0);
  });
});

describe('MindMap — collapsing (rules 2 and 4)', () => {
  it('every branch with children has a toggle, the root has none, and leaves have none', () => {
    render(<MindMap root={root} />);
    expect(screen.getByRole('button', { name: 'Collapse Product' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Collapse Launch/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Collapse Market/ })).toBeNull();
  });

  it('collapsing hides the branch, relays out and shows the hidden count in the badge', () => {
    render(<MindMap root={root} />);
    fireEvent.click(screen.getByRole('button', { name: 'Collapse Product' }));
    expect(document.querySelector('[data-fkc-node="a1"]')).toBeNull();
    expect(screen.getByRole('img', { name: 'Product. 2 hidden' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Expand Product' }));
    expect(document.querySelector('[data-fkc-node="a1"]')).not.toBeNull();
  });

  it('defaultCollapsed starts branches collapsed, and collapsible={false} shows everything with no toggles', () => {
    const { rerender } = render(<MindMap root={root} defaultCollapsed={['a']} />);
    expect(document.querySelector('[data-fkc-node="a1"]')).toBeNull();
    rerender(<MindMap root={root} defaultCollapsed={['a']} collapsible={false} />);
    expect(document.querySelector('[data-fkc-node="a1"]')).not.toBeNull();
    expect(screen.queryByRole('button', { name: /Collapse|Expand/ })).toBeNull();
  });
});

describe('MindMap — Diagram behaviour (rules 3 and 5)', () => {
  it('lists the children of each idea in the hidden alternative', () => {
    const { container } = render(<MindMap root={root} />);
    const items = [...container.querySelectorAll('.fkc-visually-hidden li')].map((li) => li.textContent);
    expect(items[0]).toContain('leads to Product, Market, People, Budget');
  });

  it('onSelect makes the ideas buttons', () => {
    const onSelect = vi.fn();
    render(<MindMap root={root} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole('button', { name: 'Market' }));
    expect(onSelect).toHaveBeenCalledWith('b');
  });
});
