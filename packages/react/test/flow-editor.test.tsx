/**
 * Spec tests — FlowEditor (spec/components/FlowEditor.md; contract: src/FlowEditor/component.json)
 */
import { useState } from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { act, render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import { ForgeKCProvider } from '../src';
import { FlowEditor, type FlowModel } from '../src/entries/flow-editor';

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

const node = (id: string) => document.querySelector<SVGGElement>(`.fkc-diagram__node[data-fkc-node="${id}"]`)!;
const nodeIds = () => Array.from(document.querySelectorAll('.fkc-diagram__node')).map((el) => el.getAttribute('data-fkc-node'));
const button = (name: string | RegExp) => screen.getByRole('button', { name }) as HTMLButtonElement;
const status = () => document.querySelector('[data-fkc-editor-status]')!.textContent;
const last = (spy: ReturnType<typeof vi.fn>): FlowModel => spy.mock.calls.at(-1)![0] as FlowModel;

describe('FlowEditor — structure and toolbar (rule 1)', () => {
  it('has a named toolbar with one icon-only button per kind, connect, delete, undo and redo', () => {
    // This test only inspects the toolbar, so an empty model avoids laying out the diagram.
    render(<FlowEditor defaultValue={{ ...model(), nodes: [], edges: [] }} />);
    const toolbar = screen.getByRole('toolbar', { name: 'Editing tools' });
    const tools = within(toolbar).getAllByRole('button') as HTMLButtonElement[];
    const names = tools.map((b) => b.getAttribute('aria-label'));
    expect(names).toEqual([
      'Add start',
      'Add end',
      'Add step',
      'Add decision',
      'Add input or output',
      'Add sub-process',
      'Add connector',
      'Connect',
      'Delete',
      'Undo',
      'Redo'
    ]);
    expect(tools.every((b) => b.querySelector('.fkc-icon'))).toBe(true);
    expect(tools.every((b) => b.getAttribute('title') === b.getAttribute('aria-label'))).toBe(true);
    expect(tools[0]!.tabIndex).toBe(0);
    expect(tools[1]!.tabIndex).toBe(-1);
    expect(document.querySelectorAll('.fkc-flow-editor__divider')).toHaveLength(3);
    expect(button('Connect').disabled).toBe(true);
    expect(button('Delete').disabled).toBe(true);
    expect(button('Undo').disabled).toBe(true);
    expect(button('Redo').disabled).toBe(true);
  });

  it('moves the roving tab stop across the groups with the arrow keys', () => {
    render(<FlowEditor defaultValue={model()} />);
    const first = button('Add start');
    const connector = button('Add connector');
    const connect = button('Connect');
    expect(first.tabIndex).toBe(0);
    fireEvent.click(node('start'));
    act(() => connector.focus());
    expect(document.activeElement).toBe(connector);
    fireEvent.keyDown(connector, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(connect);
    expect(connect.tabIndex).toBe(0);
    expect(connector.tabIndex).toBe(-1);
    fireEvent.keyDown(connect, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(connector);
    fireEvent.keyDown(connect, { key: 'Home' });
    expect(document.activeElement).toBe(first);
    fireEvent.keyDown(first, { key: 'End' });
    expect(document.activeElement).toBe(button('Delete'));
  });

  it('offers the kinds of the BPMN notation', () => {
    render(<FlowEditor defaultValue={{ ...model(), notation: 'bpmn', nodes: [], edges: [] }} />);
    expect(screen.getByRole('button', { name: 'Add user task' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Add step' })).toBeNull();
  });

  it('offers only the kinds given', () => {
    render(<FlowEditor defaultValue={{ ...model(), nodes: [], edges: [] }} kinds={['process', 'decision']} />);
    expect(within(screen.getByRole('toolbar')).getAllByRole('button').slice(0, 2).map((b) => b.getAttribute('aria-label'))).toEqual(['Add step', 'Add decision']);
  });

  it('shows the model on a manual canvas and asks for a selection', () => {
    render(<FlowEditor defaultValue={model()} />);
    expect(screen.getByRole('group', { name: 'Approvals' })).toBeTruthy();
    expect(nodeIds()).toEqual(['start', 'work', 'end']);
    expect(screen.getByText('Select a step to edit it.')).toBeTruthy();
  });

  it('places the nodes of a model without positions, but only writes them with the first edit', () => {
    const onChange = vi.fn();
    const bare: FlowModel = { ...model(), nodes: model().nodes.map(({ x, y, ...rest }) => rest) };
    render(<FlowEditor defaultValue={bare} onChange={onChange} />);
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(button('Add step'));
    expect(last(onChange).nodes.every((n) => typeof n.x === 'number' && typeof n.y === 'number')).toBe(true);
  });
});

describe('FlowEditor — add and select (rules 3, 4)', () => {
  it('adds a node, selects it, names it in the status and moves the focus to its label', () => {
    const onChange = vi.fn();
    const onSelect = vi.fn();
    render(<FlowEditor defaultValue={model()} onChange={onChange} onSelect={onSelect} />);
    fireEvent.click(button('Add step'));
    const added = last(onChange).nodes.at(-1)!;
    expect(added).toMatchObject({ id: 'process-1', kind: 'process', label: 'step' });
    expect(added.y!).toBeGreaterThan(224);
    expect(onSelect).toHaveBeenLastCalledWith('process-1');
    expect(node('process-1').getAttribute('aria-pressed')).toBe('true');
    expect(status()).toBe('Added step "step".');
    expect(document.activeElement).toBe(screen.getByLabelText('Label'));
  });

  it('selects on click and on Enter, and Escape clears the selection', () => {
    const onSelect = vi.fn();
    render(<FlowEditor defaultValue={model()} onSelect={onSelect} />);
    fireEvent.click(node('work'));
    expect(onSelect).toHaveBeenLastCalledWith('work');
    expect((screen.getByLabelText('Label') as HTMLInputElement).value).toBe('Work');
    expect(button('Delete').disabled).toBe(false);
    node('start').focus();
    fireEvent.keyDown(node('start'), { key: 'Enter' });
    expect(onSelect).toHaveBeenLastCalledWith('start');
    fireEvent.keyDown(node('start'), { key: 'Escape' });
    expect(onSelect).toHaveBeenLastCalledWith(null);
    expect(screen.getByText('Select a step to edit it.')).toBeTruthy();
  });

  it('does not move the focus on an unrelated re-render', () => {
    const { rerender } = render(<FlowEditor defaultValue={model()} />);
    fireEvent.click(node('work'));
    const field = screen.getByLabelText('Label') as HTMLInputElement;
    field.focus();
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    rerender(<FlowEditor defaultValue={model()} label="Other name" />);
    expect(focus).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(field);
    focus.mockRestore();
  });

  it('does not offer a kind that is not in the palette', () => {
    render(<FlowEditor defaultValue={{ ...model(), nodes: [], edges: [] }} kinds={['process']} />);
    expect(screen.queryByRole('button', { name: 'Add decision' })).toBeNull();
  });
});

describe('FlowEditor — editing the selected step (rule 7)', () => {
  it('renames a step, and a run of typing is one history step', () => {
    const onChange = vi.fn();
    render(<FlowEditor defaultValue={model()} onChange={onChange} />);
    fireEvent.click(node('work'));
    const field = screen.getByLabelText('Label');
    fireEvent.change(field, { target: { value: 'Do' } });
    fireEvent.change(field, { target: { value: 'Do it' } });
    expect(last(onChange).nodes[1]!.label).toBe('Do it');
    expect(document.querySelector('[data-fkc-node="work"]')!.getAttribute('aria-label')).toContain('Do it');
    fireEvent.click(button('Undo'));
    expect(last(onChange).nodes[1]!.label).toBe('Work');
    expect(button('Undo').disabled).toBe(true);
  });

  it('sets and clears the description and changes the kind among the kinds of the notation', () => {
    const onChange = vi.fn();
    render(<FlowEditor defaultValue={model()} onChange={onChange} />);
    fireEvent.click(node('work'));
    fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'Soon' } });
    expect(last(onChange).nodes[1]).toMatchObject({ description: 'Soon' });
    fireEvent.change(screen.getByLabelText('Description'), { target: { value: '' } });
    expect('description' in last(onChange).nodes[1]!).toBe(false);
    const kind = screen.getByLabelText('Kind') as HTMLSelectElement;
    expect(Array.from(kind.options).map((o) => o.value)).toEqual(['start', 'end', 'process', 'decision', 'io', 'subprocess', 'connector']);
    fireEvent.change(kind, { target: { value: 'decision' } });
    expect(last(onChange).nodes[1]!.kind).toBe('decision');
    expect(node('work').getAttribute('data-fkc-shape')).toBe('diamond');
  });
});

describe('FlowEditor — move (rule 5)', () => {
  it('Alt with an arrow moves a node by 8, with Shift by 32, and a run is one step', () => {
    const onChange = vi.fn();
    render(<FlowEditor defaultValue={model()} onChange={onChange} />);
    node('work').focus();
    fireEvent.keyDown(node('work'), { key: 'ArrowRight', altKey: true });
    fireEvent.keyDown(node('work'), { key: 'ArrowRight', altKey: true });
    fireEvent.keyDown(node('work'), { key: 'ArrowDown', altKey: true, shiftKey: true });
    expect(last(onChange).nodes[1]).toMatchObject({ x: 16, y: 144 });
    expect(status()).toBe('Moved "Work".');
    fireEvent.click(button('Undo'));
    expect(last(onChange).nodes[1]).toMatchObject({ x: 0, y: 112 });
    expect(button('Undo').disabled).toBe(true);
  });

  it('a drag moves it by the pointer distance', () => {
    const onChange = vi.fn();
    render(<FlowEditor defaultValue={model()} onChange={onChange} />);
    fireEvent.pointerDown(node('work'), { button: 0, pointerId: 1, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(node('work'), { pointerId: 1, clientX: 70, clientY: 10 });
    fireEvent.pointerUp(node('work'), { pointerId: 1, clientX: 70, clientY: 10 });
    expect(last(onChange).nodes[1]!.x!).toBeGreaterThan(0);
    expect(node('work').getAttribute('aria-pressed')).toBe('false');
  });

  it('the view does not refit while a node moves', () => {
    render(<FlowEditor defaultValue={model()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
    const view = () => document.querySelector('.fkc-diagram__view')!.getAttribute('data-fkc-view');
    const before = view();
    node('work').focus();
    fireEvent.keyDown(node('work'), { key: 'ArrowRight', altKey: true, shiftKey: true });
    expect(view()).toBe(before);
  });
});

describe('FlowEditor — connect (rule 6)', () => {
  it('connects from the inspector, and says why a repeated connection is refused', () => {
    const onChange = vi.fn();
    render(<FlowEditor defaultValue={model()} onChange={onChange} />);
    fireEvent.click(node('start'));
    fireEvent.change(screen.getByLabelText('Connect to'), { target: { value: 'end' } });
    fireEvent.click(button('Add connection'));
    expect(last(onChange).edges.at(-1)).toEqual({ id: 'edge-3', from: 'start', to: 'end' });
    expect(status()).toBe('Connected "Start" to "End".');
    // start -> work already exists
    fireEvent.change(screen.getByLabelText('Connect to'), { target: { value: 'work' } });
    const before = onChange.mock.calls.length;
    fireEvent.click(button('Add connection'));
    expect(onChange.mock.calls.length).toBe(before);
    expect(status()).toMatch(/not allowed/);
  });

  it('the toolbar Connect mode makes the next node activated the target, and ends', () => {
    const onChange = vi.fn();
    render(<FlowEditor defaultValue={model()} onChange={onChange} />);
    fireEvent.click(node('start'));
    fireEvent.click(button('Connect'));
    expect(button('Connect').getAttribute('aria-pressed')).toBe('true');
    expect(status()).toBe('Choose the step to connect to.');
    fireEvent.click(node('end'));
    expect(last(onChange).edges.at(-1)).toEqual({ id: 'edge-3', from: 'start', to: 'end' });
    expect(button('Connect').getAttribute('aria-pressed')).toBe('false');
  });

  it('Escape cancels the Connect mode', () => {
    const onChange = vi.fn();
    render(<FlowEditor defaultValue={model()} onChange={onChange} />);
    fireEvent.click(node('start'));
    fireEvent.click(button('Connect'));
    fireEvent.keyDown(node('start'), { key: 'Escape' });
    expect(button('Connect').getAttribute('aria-pressed')).toBe('false');
    expect(status()).toBe('Connecting cancelled.');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('lists the connections out of the selected step, edits their label and condition, and removes one', () => {
    const onChange = vi.fn();
    render(<FlowEditor defaultValue={model()} onChange={onChange} />);
    fireEvent.click(node('work'));
    fireEvent.change(screen.getByLabelText('Label of the connection to End'), { target: { value: 'done' } });
    fireEvent.change(screen.getByLabelText('Condition of the connection to End'), { target: { value: 'ok == true' } });
    expect(last(onChange).edges[1]).toMatchObject({ label: 'done', condition: 'ok == true' });
    fireEvent.click(button('Remove the connection to End'));
    expect(last(onChange).edges.map((e) => e.id)).toEqual(['edge-1']);
    expect(status()).toBe('Removed the connection from "Work" to "End".');
    expect(screen.getByText('No connections out of this step.')).toBeTruthy();
  });
});

describe('FlowEditor — delete (rule 8)', () => {
  it('Delete on a focused node removes it and its edges and moves the focus to a remaining node', () => {
    const onChange = vi.fn();
    render(<FlowEditor defaultValue={model()} onChange={onChange} />);
    fireEvent.click(node('work'));
    node('work').focus();
    fireEvent.keyDown(node('work'), { key: 'Delete' });
    expect(last(onChange).nodes.map((n) => n.id)).toEqual(['start', 'end']);
    expect(last(onChange).edges).toEqual([]);
    expect(status()).toBe('Deleted "Work".');
    expect(screen.getByText('Select a step to edit it.')).toBeTruthy();
    expect(document.activeElement).toBe(node('start'));
  });

  it('the toolbar button removes the selected node, and Backspace in a field does not delete anything', () => {
    const onChange = vi.fn();
    render(<FlowEditor defaultValue={model()} onChange={onChange} />);
    fireEvent.click(node('work'));
    fireEvent.keyDown(screen.getByLabelText('Label'), { key: 'Backspace' });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(button('Delete'));
    expect(last(onChange).nodes).toHaveLength(2);
  });

  it('moves the focus to the toolbar when no node is left', () => {
    const one: FlowModel = { ...model(), nodes: [model().nodes[0]!], edges: [] };
    render(<FlowEditor defaultValue={one} />);
    node('start').focus();
    fireEvent.keyDown(node('start'), { key: 'Delete' });
    expect(nodeIds()).toEqual([]);
    expect(screen.getByRole('toolbar').contains(document.activeElement)).toBe(true);
  });
});

describe('FlowEditor — undo and redo (rule 9)', () => {
  it('Ctrl+Z undoes, Ctrl+Y and Ctrl+Shift+Z redo, and the buttons do the same', () => {
    const onChange = vi.fn();
    render(<FlowEditor defaultValue={model()} onChange={onChange} />);
    fireEvent.click(button('Add step'));
    expect(nodeIds()).toContain('process-1');
    node('start').focus();
    fireEvent.keyDown(node('start'), { key: 'z', ctrlKey: true });
    expect(nodeIds()).not.toContain('process-1');
    expect(status()).toBe('Undid the last change.');
    fireEvent.keyDown(node('start'), { key: 'y', ctrlKey: true });
    expect(nodeIds()).toContain('process-1');
    expect(status()).toBe('Redid the change.');
    fireEvent.keyDown(node('start'), { key: 'z', metaKey: true });
    fireEvent.keyDown(node('start'), { key: 'Z', metaKey: true, shiftKey: true });
    expect(nodeIds()).toContain('process-1');
    fireEvent.click(button('Undo'));
    expect(nodeIds()).not.toContain('process-1');
    fireEvent.click(button('Redo'));
    expect(nodeIds()).toContain('process-1');
  });

  it('leaves Ctrl+Z to a text field', () => {
    render(<FlowEditor defaultValue={model()} />);
    fireEvent.click(button('Add step'));
    const field = screen.getByLabelText('Label');
    fireEvent.keyDown(field, { key: 'z', ctrlKey: true });
    expect(nodeIds()).toContain('process-1');
  });

  it('a value that the editor did not produce starts a new history', () => {
    function Host() {
      const [value, setValue] = useState(model());
      return (
        <>
          <button type="button" onClick={() => setValue({ ...model(), name: 'Reloaded' })}>
            reload
          </button>
          <FlowEditor value={value} onChange={setValue} />
        </>
      );
    }
    render(<Host />);
    fireEvent.click(button('Add step'));
    expect(button('Undo').disabled).toBe(false);
    fireEvent.click(button('reload'));
    expect(button('Undo').disabled).toBe(true);
    expect(screen.getByRole('group', { name: 'Reloaded' })).toBeTruthy();
  });

  it('keeps showing the value when the parent does not accept a change', () => {
    const onChange = vi.fn();
    render(<FlowEditor value={model()} onChange={onChange} />);
    fireEvent.click(button('Add step'));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(nodeIds()).toEqual(['start', 'work', 'end']);
  });
});

describe('FlowEditor — read only', () => {
  it('disables every editing control and does not move or delete nodes', () => {
    const onChange = vi.fn();
    render(<FlowEditor defaultValue={model()} onChange={onChange} readOnly />);
    for (const name of ['Add step', 'Connect', 'Delete', 'Undo', 'Redo']) expect(button(name).disabled).toBe(true);
    fireEvent.click(node('work'));
    expect((screen.getByLabelText('Label') as HTMLInputElement).readOnly).toBe(true);
    node('work').focus();
    fireEvent.keyDown(node('work'), { key: 'ArrowRight', altKey: true });
    fireEvent.keyDown(node('work'), { key: 'Delete' });
    fireEvent.keyDown(node('work'), { key: 'z', ctrlKey: true });
    expect(onChange).not.toHaveBeenCalled();
    expect(document.querySelector('.fkc-diagram__svg')!.hasAttribute('data-fkc-movable')).toBe(false);
  });
});

const rect = (element: Element, box: { left?: number; top?: number; width: number; height: number }) =>
  Object.defineProperty(element, 'getBoundingClientRect', {
    configurable: true,
    value: () => ({ left: box.left ?? 0, top: box.top ?? 0, width: box.width, height: box.height, right: (box.left ?? 0) + box.width, bottom: (box.top ?? 0) + box.height, x: box.left ?? 0, y: box.top ?? 0, toJSON: () => ({}) })
  });

describe('FlowEditor — icon palette and ports (T607)', () => {
  it('shows an icon and a label for each kind, moves with the arrows and adds at the viewport centre', () => {
    const onChange = vi.fn();
    render(<FlowEditor defaultValue={model()} onChange={onChange} />);
    const palette = screen.getByRole('group', { name: 'Node palette' });
    const items = within(palette).getAllByRole('button');
    expect(items.map((item) => item.getAttribute('aria-label'))).toEqual([
      'Add start',
      'Add end',
      'Add step',
      'Add decision',
      'Add input or output',
      'Add sub-process',
      'Add connector'
    ]);
    expect(items[0]!.querySelector('.fkc-icon')).toBeTruthy();
    expect(items[0]!.tabIndex).toBe(0);
    expect(items[1]!.tabIndex).toBe(-1);
    fireEvent.keyDown(items[0]!, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(items[1]);
    expect(items[1]!.tabIndex).toBe(0);

    rect(document.querySelector('.fkc-diagram__svg')!, { width: 800, height: 480 });
    document.querySelector('.fkc-diagram__view')!.setAttribute('data-fkc-view', '0 0 1');
    fireEvent.click(items[2]!);
    expect(last(onChange).nodes.at(-1)).toMatchObject({ kind: 'process', x: 320, y: 212 });
  });

  it('drops a palette kind at the point where it leaves the pointer', () => {
    const onChange = vi.fn();
    render(<FlowEditor defaultValue={model()} onChange={onChange} />);
    rect(document.querySelector('.fkc-diagram__svg')!, { width: 800, height: 480 });
    document.querySelector('.fkc-diagram__view')!.setAttribute('data-fkc-view', '0 0 1');
    const canvas = document.querySelector('.fkc-flow-editor__canvas')!;
    fireEvent.dragStart(button('Add decision'));
    fireEvent(canvas, new MouseEvent('drop', { bubbles: true, cancelable: true, clientX: 240, clientY: 120 }));
    expect(last(onChange).nodes.at(-1)).toMatchObject({ kind: 'decision', x: 160, y: 92 });
  });

  it('drags a live wire from a port to another node and connects them', () => {
    const onChange = vi.fn();
    render(<FlowEditor defaultValue={model()} onChange={onChange} />);
    fireEvent.click(node('start'));
    const port = document.querySelector('.fkc-flow-editor__port[data-fkc-port="right"]')!;
    expect(port).toBeTruthy();
    fireEvent.pointerDown(port, { button: 0, pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 200, clientY: 180 });
    expect(document.querySelector('.fkc-flow-editor__wire')).toBeTruthy();
    fireEvent.pointerUp(node('end'), { pointerId: 1, clientX: 200, clientY: 300 });
    expect(last(onChange).edges.at(-1)).toEqual({ id: 'edge-3', from: 'start', to: 'end' });
    expect(document.querySelector('.fkc-flow-editor__wire')).toBeNull();
  });

  it('cancels a wire released on empty canvas or with Escape', () => {
    const onChange = vi.fn();
    render(<FlowEditor defaultValue={model()} onChange={onChange} />);
    fireEvent.click(node('start'));
    const port = document.querySelector('.fkc-flow-editor__port[data-fkc-port="right"]')!;
    fireEvent.pointerDown(port, { button: 0, pointerId: 2 });
    fireEvent.pointerUp(document.querySelector('.fkc-flow-editor__canvas')!, { pointerId: 2 });
    expect(onChange).not.toHaveBeenCalled();
    expect(status()).toBe('Connecting cancelled.');

    fireEvent.pointerDown(port, { button: 0, pointerId: 3 });
    fireEvent.keyDown(node('start'), { key: 'Escape' });
    expect(document.querySelector('.fkc-flow-editor__wire')).toBeNull();
    expect(status()).toBe('Connecting cancelled.');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('refuses a self-edge or a connection that already exists', () => {
    const onChange = vi.fn();
    render(<FlowEditor defaultValue={model()} onChange={onChange} />);
    fireEvent.click(node('start'));
    const port = document.querySelector('.fkc-flow-editor__port[data-fkc-port="right"]')!;
    fireEvent.pointerDown(port, { button: 0, pointerId: 4 });
    fireEvent.pointerUp(node('start'), { pointerId: 4 });
    expect(onChange).not.toHaveBeenCalled();
    expect(status()).toBe('Connecting cancelled.');

    fireEvent.pointerDown(port, { button: 0, pointerId: 5 });
    fireEvent.pointerUp(node('work'), { pointerId: 5 });
    expect(onChange).not.toHaveBeenCalled();
    expect(status()).toMatch(/not allowed/);
  });

  it('connects with the keyboard: Connect, arrows choose a target, Enter confirms', () => {
    const onChange = vi.fn();
    render(<FlowEditor defaultValue={model()} onChange={onChange} />);
    fireEvent.click(node('start'));
    fireEvent.click(button('Connect'));
    fireEvent.keyDown(node('start'), { key: 'ArrowDown' });
    expect(status()).toBe('Target: End. Press Enter to connect.');
    fireEvent.keyDown(node('start'), { key: 'Enter' });
    expect(last(onChange).edges.at(-1)).toEqual({ id: 'edge-3', from: 'start', to: 'end' });
    expect(button('Connect').getAttribute('aria-pressed')).toBe('false');
  });

  it('changes the selected marker with the icon picker', () => {
    const onChange = vi.fn();
    render(<FlowEditor defaultValue={model()} onChange={onChange} />);
    fireEvent.click(node('work'));
    const picker = screen.getByRole('group', { name: 'Node icon' });
    fireEvent.click(within(picker).getByRole('button', { name: 'Use decision marker' }));
    expect(last(onChange).nodes[1]!.kind).toBe('decision');
    expect(node('work').getAttribute('data-fkc-shape')).toBe('diamond');
  });

  it('offers the message, script and timer icons in the BPMN palette', () => {
    render(<FlowEditor defaultValue={{ ...model(), notation: 'bpmn', nodes: [], edges: [] }} />);
    expect(button('Add script task').querySelector('.fkc-icon')).toBeTruthy();
    expect(button('Add send task').querySelector('.fkc-icon')).toBeTruthy();
    expect(button('Add intermediate event').querySelector('.fkc-icon')).toBeTruthy();
  });
});

describe('FlowEditor — validation and texts (rules 10, 11)', () => {
  it('shows the validation of Flowchart and updates it with every edit', () => {
    const onIssues = vi.fn();
    render(<FlowEditor defaultValue={{ ...model(), nodes: [], edges: [] }} onIssues={onIssues} />);
    expect(screen.getByText(/The diagram has no start\./)).toBeTruthy();
    fireEvent.click(button('Add start'));
    expect(screen.queryByText(/The diagram has no start\./)).toBeNull();
    expect(onIssues).toHaveBeenCalled();
  });

  it('says what each action did in one polite status', () => {
    render(<FlowEditor defaultValue={model()} />);
    expect(document.querySelector('[data-fkc-editor-status]')!.getAttribute('role')).toBe('status');
    fireEvent.click(button('Add decision'));
    expect(status()).toBe('Added decision "decision".');
  });

  it('takes its texts from the provider', () => {
    render(
      <ForgeKCProvider texts={{ 'flowEditor.undo': 'Desfazer', 'flowEditor.add': 'Adicionar {kind}', 'flowchart.kindProcess': 'passo' }}>
        <FlowEditor defaultValue={model()} />
      </ForgeKCProvider>
    );
    expect(screen.getByRole('button', { name: 'Desfazer' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Adicionar passo' })).toBeTruthy();
  });

  it('uses the label prop over the model name', () => {
    render(<FlowEditor defaultValue={model()} label="Expense flow" />);
    expect(screen.getByRole('group', { name: 'Expense flow' })).toBeTruthy();
  });
});

describe('FlowEditor — glitch fixes (FE3)', () => {
  const view = () => document.querySelector('.fkc-diagram__view')!.getAttribute('data-fkc-view')!;
  const canvasRect = () => rect(document.querySelector('.fkc-diagram__svg')!, { width: 800, height: 480 });
  const setView = (value: string) => document.querySelector('.fkc-diagram__view')!.setAttribute('data-fkc-view', value);

  it('keeps the camera when a node is added or two nodes are connected', () => {
    render(<FlowEditor defaultValue={model()} />);
    canvasRect();
    setView('0 0 1');
    fireEvent.click(button('Zoom in'));
    const before = view();
    fireEvent.click(button('Add step'));
    expect(view()).toBe(before);
    fireEvent.change(screen.getByLabelText('Connect to'), { target: { value: 'end' } });
    fireEvent.click(button('Add connection'));
    expect(view()).toBe(before);
  });

  it('keeps the pointer offset at the start of a drag: the node lands on the pointer minus that offset', () => {
    const onChange = vi.fn();
    render(<FlowEditor defaultValue={model()} onChange={onChange} />);
    canvasRect();
    setView('0 0 1');
    // The pointer grabs "Work" (top-left 0,112) 40 px in and 28 px down.
    fireEvent.pointerDown(node('work'), { button: 0, pointerId: 1, clientX: 40, clientY: 140 });
    fireEvent.pointerMove(node('work'), { pointerId: 1, clientX: 100, clientY: 180 });
    expect(last(onChange).nodes[1]).toMatchObject({ x: 60, y: 152 });
    fireEvent.pointerUp(node('work'), { pointerId: 1, clientX: 100, clientY: 180 });
  });

  it('does not make the ports flicker when the pointer moves from a node onto its own port', () => {
    render(<FlowEditor defaultValue={model()} />);
    fireEvent.pointerOver(node('start'), { pointerId: 1 });
    const port = document.querySelector('.fkc-flow-editor__port[data-fkc-port="right"]')!;
    expect(document.querySelectorAll('.fkc-flow-editor__port')).toHaveLength(4);
    fireEvent.pointerOut(node('start'), { pointerId: 1, relatedTarget: port });
    expect(document.querySelectorAll('.fkc-flow-editor__port')).toHaveLength(4);
  });

  it('does not pan the canvas when a wire starts from a port', () => {
    render(<FlowEditor defaultValue={model()} />);
    canvasRect();
    fireEvent.click(node('start'));
    const before = view();
    const port = document.querySelector('.fkc-flow-editor__port[data-fkc-port="right"]')!;
    fireEvent.pointerDown(port, { button: 0, pointerId: 1, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(document.querySelector('.fkc-diagram__svg')!, { pointerId: 1, clientX: 180, clientY: 100 });
    expect(view()).toBe(before);
    fireEvent.pointerUp(port, { pointerId: 1, clientX: 180, clientY: 100 });
  });

  it('disables text selection on the editor while a wire is being drawn', () => {
    render(<FlowEditor defaultValue={model()} />);
    fireEvent.click(node('start'));
    const root = document.querySelector('.fkc-flow-editor')!;
    const port = document.querySelector('.fkc-flow-editor__port[data-fkc-port="right"]')!;
    expect(root.hasAttribute('data-fkc-connecting')).toBe(false);
    fireEvent.pointerDown(port, { button: 0, pointerId: 1 });
    expect(root.hasAttribute('data-fkc-connecting')).toBe(true);
    fireEvent.pointerUp(port, { pointerId: 1 });
    expect(root.hasAttribute('data-fkc-connecting')).toBe(false);
  });

  it('does not animate the view on hover or selection', () => {
    render(<FlowEditor defaultValue={model()} />);
    const viewElement = document.querySelector('.fkc-diagram__view')!;
    expect(viewElement.hasAttribute('data-fkc-transition')).toBe(false);
    fireEvent.pointerOver(node('start'));
    fireEvent.click(node('work'));
    expect(viewElement.hasAttribute('data-fkc-transition')).toBe(false);
  });
});

describe('FlowEditor — props from <Flow editable>', () => {
  it('accepts `editable` without writing it to the DOM', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { container } = render(<FlowEditor editable label="Process" />);
    expect(container.querySelector('[editable]')).toBeNull();
    expect(spy.mock.calls.some((call) => String(call[0]).includes('non-boolean attribute'))).toBe(false);
    spy.mockRestore();
  });
});
