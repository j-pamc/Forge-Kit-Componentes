/**
 * Spec tests — Flow (spec/components/Flow.md)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { Flow, type FlowModel } from '../src/entries/diagrams';
import { Bpmn, Flowchart, FlowEditor } from './diagram-shims';
import { ForgeKCProvider } from '../src';
import { FlowEditorView } from '../src/entries/flow-editor';

afterEach(cleanup);

const model = (): FlowModel => ({
  version: 1,
  notation: 'flowchart',
  name: 'Approvals',
  nodes: [
    { id: 'start', kind: 'start', label: 'Start', x: 0, y: 0 },
    { id: 'work', kind: 'process', label: 'Work', x: 0, y: 112 },
    { id: 'end', kind: 'end', label: 'End', x: 0, y: 224 }
  ],
  edges: [
    { id: 'edge-1', from: 'start', to: 'work' },
    { id: 'edge-2', from: 'work', to: 'end' }
  ]
});

const NS = 'http://www.omg.org/spec/BPMN/20100524/MODEL';
const xml =
  `<definitions xmlns="${NS}"><process id="p" name="Order handling">` +
  '<startEvent id="s" name="Received"/><userTask id="u" name="Review"/><endEvent id="e" name="Closed"/>' +
  '<sequenceFlow id="f1" sourceRef="s" targetRef="u"/><sequenceFlow id="f2" sourceRef="u" targetRef="e"/>' +
  '</process></definitions>';

const nodeIds = () => Array.from(document.querySelectorAll('.fkc-diagram__node')).map((el) => el.getAttribute('data-fkc-node'));
const last = (spy: ReturnType<typeof vi.fn>): FlowModel => spy.mock.calls.at(-1)![0] as FlowModel;

describe('Flow — read only', () => {
  it('draws a flowchart from value', () => {
    render(<Flow value={model()} />);
    expect(screen.getByRole('group', { name: 'Approvals' })).toBeTruthy();
    expect(nodeIds()).toEqual(['start', 'work', 'end']);
    expect(document.querySelector('.fkc-flow.fkc-flowchart[data-fkc-notation="flowchart"]')).not.toBeNull();
  });

  it('draws BPMN from source XML after mounting', async () => {
    render(<Flow source={xml} notation="bpmn" />);
    expect(await screen.findByRole('group', { name: 'Order handling' })).toBeTruthy();
    expect(nodeIds()).toEqual(['s', 'u', 'e']);
    expect(document.querySelector('.fkc-flow.fkc-bpmn[data-fkc-notation="bpmn"]')).not.toBeNull();
  });

  it('selects the default node without leaking the prop to the DOM', () => {
    render(<Flow value={model()} defaultSelected="work" />);
    const selected = document.querySelector('.fkc-diagram__node[data-fkc-node="work"]');
    expect(selected?.getAttribute('data-fkc-selected')).toBe('');
    expect(document.querySelector('[defaultselected]')).toBeNull();
  });

  it('reads JSON source and lets the model win over it', () => {
    const json = JSON.stringify({ ...model(), name: 'From JSON' });
    const { rerender } = render(<Flow source={json} />);
    expect(screen.getByRole('group', { name: 'From JSON' })).toBeTruthy();
    rerender(<Flow value={model()} source={json} />);
    expect(screen.getByRole('group', { name: 'Approvals' })).toBeTruthy();
  });
});

describe('Flow — edit mode', () => {
  it('honours defaultSelected in the editor', () => {
    render(<Flow defaultValue={model()} defaultSelected="work" editable editor={FlowEditorView} />);
    const selected = document.querySelector('.fkc-diagram__node[data-fkc-node="work"]');
    expect(selected?.getAttribute('data-fkc-selected')).toBe('');
    expect(document.querySelector('[defaultselected]')).toBeNull();
  });

  it('shows the editing toolbar and calls onChange after adding a node', () => {
    const onChange = vi.fn();
    render(<Flow defaultValue={model()} editable editor={FlowEditorView} onChange={onChange} />);
    expect(screen.getByRole('toolbar', { name: 'Editing tools' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Add step' }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(last(onChange).nodes.at(-1)).toMatchObject({ id: 'process-1', kind: 'process', label: 'step' });
    expect((last(onChange).nodes.at(-1) as { y?: number }).y).toBeGreaterThan(224);
    expect(nodeIds()).toContain('process-1');
  });
});

describe('Flow — deprecated wrappers', () => {
  it('Flowchart still draws a model', () => {
    render(<Flowchart model={model()} />);
    expect(screen.getByRole('group', { name: 'Approvals' })).toBeTruthy();
    cleanup();
  });

  it('Bpmn still reads XML', async () => {
    render(<Bpmn xml={xml} />);
    expect(await screen.findByRole('group', { name: 'Order handling' })).toBeTruthy();
    cleanup();
  });

  it('FlowEditor still shows its toolbar', () => {
    render(<FlowEditor defaultValue={model()} />);
    expect(screen.getByRole('toolbar', { name: 'Editing tools' })).toBeTruthy();
  });
});

describe('Flow — customization contract', () => {
  it('a provider default fills an undefined prop', () => {
    render(
      <ForgeKCProvider config={{ components: { defaults: { Flow: { label: 'From config' } } } }}>
        <Flow value={model()} />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('group', { name: 'From config' })).toBeTruthy();
  });

  it('classNames.root and style land on the root', () => {
    const { container } = render(
      <Flow value={model()} classNames={{ root: 'my-flow' }} style={{ marginTop: 4 }} />
    );
    const root = container.querySelector('.fkc-flow') as HTMLElement;
    expect(root.className).toContain('my-flow');
    expect(root.style.marginTop).toBe('4px');
  });

  it('unstyled drops the base class but keeps data-* and ARIA', () => {
    const { container } = render(<Flow value={model()} unstyled className="app-flow" />);
    const root = container.querySelector('.app-flow') as HTMLElement;
    expect(root.className.split(' ')).not.toContain('fkc-flow');
    expect(root.className).toContain('app-flow');
    expect(root.hasAttribute('data-fkc-notation')).toBe(true);
  });
});
