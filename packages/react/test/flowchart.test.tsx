/**
 * Spec tests — Flowchart (spec/components/Flowchart.md; contract: src/Flowchart/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ForgeKCProvider } from '../src';
import { Flowchart, type FlowModel } from '../src/entries/diagrams';
import { DiagramExporter } from '../src/Diagram/export';

afterEach(cleanup);

const model: FlowModel = {
  version: 1,
  notation: 'flowchart',
  name: 'Expense approval',
  nodes: [
    { id: 'start', kind: 'start', label: 'Receipt received' },
    { id: 'check', kind: 'process', label: 'Check the receipt' },
    { id: 'ok', kind: 'decision', label: 'Valid?' },
    { id: 'pay', kind: 'io', label: 'Send the payment' },
    { id: 'sub', kind: 'subprocess', label: 'Audit' },
    { id: 'link', kind: 'connector', label: 'A' },
    { id: 'end', kind: 'end', label: 'Done' }
  ],
  edges: [
    { id: 'e1', from: 'start', to: 'check' },
    { id: 'e2', from: 'check', to: 'ok' },
    { id: 'e3', from: 'ok', to: 'pay', label: 'yes' },
    { id: 'e4', from: 'ok', to: 'sub', condition: 'valid == false' },
    { id: 'e5', from: 'pay', to: 'end' },
    { id: 'e6', from: 'sub', to: 'link' },
    { id: 'e7', from: 'link', to: 'end' }
  ]
};

const node = (id: string) => document.querySelector<SVGGElement>(`.fkc-diagram__node[data-fkc-node="${id}"]`)!;

describe('Flowchart — shapes and names (rule 1, 2)', () => {
  it('names the diagram from the model and draws one node per item', () => {
    render(<Flowchart model={model} />);
    expect(screen.getByRole('group', { name: 'Expense approval' })).toBeTruthy();
    expect(document.querySelectorAll('.fkc-diagram__node')).toHaveLength(7);
    expect(document.querySelector('.fkc-flowchart')).not.toBeNull();
  });

  it('gives each kind its shape and outline', () => {
    render(<Flowchart model={model} />);
    expect(node('start').getAttribute('data-fkc-shape')).toBe('pill');
    expect(node('end').getAttribute('data-fkc-shape')).toBe('pill');
    expect(node('end').getAttribute('data-fkc-outline')).toBe('thick');
    expect(node('check').hasAttribute('data-fkc-shape')).toBe(false);
    expect(node('ok').getAttribute('data-fkc-shape')).toBe('diamond');
    expect(node('pay').getAttribute('data-fkc-shape')).toBe('parallelogram');
    expect(node('sub').getAttribute('data-fkc-shape')).toBe('subprocess');
    expect(node('link').getAttribute('data-fkc-shape')).toBe('ellipse');
    expect(node('ok').querySelector('polygon')).not.toBeNull();
    expect(node('sub').querySelector('.fkc-diagram__bars')).not.toBeNull();
  });

  it('centres the label of every step, like the other shapes', () => {
    render(<Flowchart model={model} />);
    for (const id of ['start', 'check', 'ok', 'pay', 'sub', 'link', 'end']) {
      const label = node(id).querySelector('.fkc-diagram__label');
      expect(label?.getAttribute('text-anchor'), id).toBe('middle');
    }
  });

  it('keeps a decision label inside its diamond and draws no gateway marker', () => {
    render(<Flowchart model={model} />);
    const label = node('ok').querySelector('.fkc-diagram__label')!;
    expect(Number(label.getAttribute('y'))).toBeGreaterThanOrEqual(0);
    expect(Number(label.getAttribute('y'))).toBeLessThan(56);
    expect(node('ok').querySelector('.fkc-diagram__marker')).toBeNull();
  });

  it('puts className, style and the rest of the props on the root, not on the inner figure', () => {
    const { container } = render(
      <Flowchart model={model} className="mine" style={{ height: '500px' }} data-testid="flow" id="flow" />
    );
    const root = container.querySelector<HTMLElement>('.fkc-flowchart')!;
    const figure = root.querySelector('figure')!;
    expect(root.classList.contains('mine')).toBe(true);
    expect(root.style.height).toBe('500px');
    expect(root.getAttribute('data-testid')).toBe('flow');
    expect(root.getAttribute('id')).toBe('flow');
    expect(figure.hasAttribute('data-testid')).toBe(false);
    expect(figure.hasAttribute('id')).toBe(false);
    expect((figure as HTMLElement).style.height).toBe('');
  });

  it('puts the kind in the accessible name, so the shape is never the only cue', () => {
    render(<Flowchart model={model} />);
    expect(node('ok').getAttribute('aria-label')).toBe('Valid?. decision');
    expect(node('start').getAttribute('aria-label')).toBe('Receipt received. start');
    expect(node('pay').getAttribute('aria-label')).toBe('Send the payment. input or output');
  });

  it('draws the label of a branch, or its condition when there is no label', () => {
    const { container } = render(<Flowchart model={model} />);
    const labels = Array.from(container.querySelectorAll('.fkc-diagram__edgelabel')).map((el) => el.textContent);
    expect(labels).toEqual(expect.arrayContaining(['yes', 'valid == false']));
    expect(container.querySelector('path.fkc-diagram__edge')!.getAttribute('marker-end')).toMatch(/^url\(#/);
  });

  it('reads the connections in the hidden list', () => {
    render(<Flowchart model={model} />);
    const list = document.querySelector('.fkc-visually-hidden ul')!;
    expect(list.textContent).toContain('Valid?');
    expect(list.textContent).toContain('decision');
    expect(list.textContent).toContain('Send the payment');
  });

  it('calls onSelect with the id of the node', () => {
    const onSelect = vi.fn();
    render(<Flowchart model={model} onSelect={onSelect} />);
    fireEvent.click(node('check'));
    expect(onSelect).toHaveBeenCalledWith('check');
  });

  it('survives two nodes with the same id and an edge to a missing node', () => {
    const odd: FlowModel = {
      ...model,
      nodes: [...model.nodes, { id: 'check', kind: 'process', label: 'Again' }],
      edges: [...model.edges, { id: 'ex', from: 'check', to: 'ghost' }]
    };
    render(<Flowchart model={odd} />);
    expect(document.querySelectorAll('.fkc-diagram__node')).toHaveLength(7);
  });
});

describe('Flowchart — validation panel (rule 3)', () => {
  it('shows no panel for a clean model and says so in a status', () => {
    render(<Flowchart model={model} />);
    expect(document.querySelector('.fkc-flowchart__issues')).toBeNull();
    expect(screen.getByRole('status').textContent).toBe('No problems found');
    expect(document.querySelector('[data-fkc-issue]')).toBeNull();
  });

  const broken: FlowModel = {
    version: 1,
    notation: 'flowchart',
    nodes: [
      { id: 'a', kind: 'process', label: 'Collect' },
      { id: 'd', kind: 'decision', label: 'Enough?' },
      { id: 'lost', kind: 'process', label: 'Forgotten' }
    ],
    edges: [{ id: 'e1', from: 'a', to: 'd' }]
  };

  it('lists the problems as text, errors first, with the summary', () => {
    render(<Flowchart model={broken} />);
    const panel = document.querySelector('.fkc-flowchart__issues')!;
    expect(panel.textContent).toContain('Problems: 1 errors, ');
    const items = Array.from(panel.querySelectorAll('li'));
    expect(items[0]!.getAttribute('data-fkc-severity')).toBe('error');
    expect(items[0]!.textContent).toBe('Error The diagram has no start.');
    expect(items.some((li) => li.textContent === 'Warning Forgotten is not connected to anything.')).toBe(true);
    expect(items.some((li) => li.textContent === 'Warning Enough? needs at least two ways out.')).toBe(true);
    expect(screen.getByRole('status').textContent).toMatch(/^1 errors, \d+ warnings$/);
  });

  it('marks the nodes that have a problem, in text as well', () => {
    render(<Flowchart model={broken} />);
    expect(node('lost').getAttribute('data-fkc-issue')).toBe('warning');
    expect(node('lost').getAttribute('aria-label')).toBe('Forgotten. step. Warning');
    expect(node('a').hasAttribute('data-fkc-issue')).toBe(false);
  });

  it('moves the focus to the node when an issue is activated', () => {
    render(<Flowchart model={broken} />);
    fireEvent.click(screen.getByRole('button', { name: 'Forgotten is not connected to anything.' }));
    expect(document.activeElement).toBe(node('lost'));
  });

  it('does not check anything with validate false', () => {
    render(<Flowchart model={broken} validate={false} />);
    expect(document.querySelector('.fkc-flowchart__issues')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    expect(document.querySelector('[data-fkc-issue]')).toBeNull();
  });

  it('calls onIssues when the list changes, not on every render', () => {
    const onIssues = vi.fn();
    const { rerender } = render(<Flowchart model={broken} onIssues={onIssues} />);
    expect(onIssues).toHaveBeenCalledTimes(1);
    rerender(<Flowchart model={{ ...broken }} onIssues={onIssues} />);
    expect(onIssues).toHaveBeenCalledTimes(1);
    rerender(<Flowchart model={model} onIssues={onIssues} />);
    expect(onIssues).toHaveBeenCalledTimes(2);
    expect(onIssues).toHaveBeenLastCalledWith([]);
  });
});

describe('Flowchart — execution (rule 4)', () => {
  const execution = {
    nodes: { start: 'done', check: 'done', ok: 'active', pay: 'failed', end: 'pending' } as const,
    edges: { e1: 'done', e2: 'done', e3: 'active', e4: 'failed', e5: 'pending' } as const
  };

  it('writes the state as badge text and as a tone', () => {
    render(<Flowchart model={model} execution={execution} />);
    expect(node('ok').getAttribute('aria-label')).toBe('Valid?. decision. Active');
    expect(node('ok').getAttribute('data-fkc-tone')).toBe('info');
    expect(node('start').getAttribute('data-fkc-tone')).toBe('success');
    expect(node('pay').getAttribute('data-fkc-tone')).toBe('danger');
    expect(node('end').getAttribute('aria-label')).toContain('Pending');
    expect(node('ok').textContent).toContain('Active');
  });

  it('marks the lines by state', () => {
    const { container } = render(<Flowchart model={model} execution={execution} />);
    const states = Array.from(container.querySelectorAll('path.fkc-diagram__edge')).map((p) => p.getAttribute('data-fkc-state'));
    expect(states).toEqual(expect.arrayContaining(['done', 'active', 'failed', 'pending']));
  });

  it('does not move the nodes when the state changes', () => {
    const { rerender } = render(<Flowchart model={model} />);
    const before = node('ok').getAttribute('transform');
    rerender(<Flowchart model={model} execution={execution} />);
    expect(node('ok').getAttribute('transform')).toBe(before);
  });
});

describe('Flowchart — sources (rule 5)', () => {
  const json = JSON.stringify({
    version: 1,
    notation: 'flowchart',
    nodes: [
      { id: 'a', kind: 'start', label: 'Begin' },
      { id: 'b', kind: 'end', label: 'Finish' }
    ],
    edges: [{ id: 'e', from: 'a', to: 'b' }]
  });

  it('reads a JSON document', () => {
    render(<Flowchart json={json} />);
    expect(screen.getByRole('group', { name: 'Flowchart' })).toBeTruthy();
    expect(document.querySelectorAll('.fkc-diagram__node')).toHaveLength(2);
  });

  it('prefers the model over the JSON', () => {
    render(<Flowchart model={model} json={json} />);
    expect(document.querySelectorAll('.fkc-diagram__node')).toHaveLength(7);
  });

  it('shows an alert instead of the diagram when the document cannot be read', () => {
    render(<Flowchart json="{ nope" />);
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('The diagram could not be read');
    expect(alert.textContent).toContain('The text is not valid JSON.');
    expect(document.querySelector('svg')).toBeNull();
  });

  it('names the path of a part with the wrong shape', () => {
    render(<Flowchart json={'{"version":1,"notation":"flowchart","nodes":[{"id":"a","kind":"start"}],"edges":[]}'} />);
    expect(screen.getByRole('alert').textContent).toContain('nodes[0].label');
  });

  it('asks for a source when there is none', () => {
    render(<Flowchart />);
    expect(screen.getByRole('alert').textContent).toContain('Nothing to draw');
  });
});

describe('Flowchart — texts and label', () => {
  it('takes the texts from the provider', () => {
    render(
      <ForgeKCProvider texts={{ 'flowchart.kindDecision': 'decisão', 'flowchart.active': 'Ativo' }}>
        <Flowchart model={model} execution={{ nodes: { ok: 'active' } }} />
      </ForgeKCProvider>
    );
    expect(node('ok').getAttribute('aria-label')).toBe('Valid?. decisão. Ativo');
  });

  it('uses the label prop over the model name', () => {
    render(<Flowchart model={model} label="Approvals" />);
    expect(screen.getByRole('group', { name: 'Approvals' })).toBeTruthy();
  });

  it('passes the Diagram options through', () => {
    render(<Flowchart model={model} minimap export exportable={DiagramExporter} direction="right" />);
    expect(document.querySelector('.fkc-diagram__minimap')).not.toBeNull();
    expect(document.querySelector('.fkc-diagram[data-fkc-direction="right"]')).not.toBeNull();
    expect(document.querySelector('.fkc-diagram__toolbar')).not.toBeNull();
  });
});
