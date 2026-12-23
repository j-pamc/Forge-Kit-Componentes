'use client';

import {
  Fragment,
  forwardRef,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type DragEvent as ReactDragEvent,
  type SyntheticEvent as ReactSyntheticEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent
} from 'react';
import { createPortal } from 'react-dom';
import { messagesFor, type IconName } from '@forgekc/core';
import { Button } from '../Button';
import { useForgeKC } from '../context';
import { Icon } from '../Icon';
import { Input } from '../Input';
import { NativeSelect } from '../Select/native';
import { nearestInDirection, type PlacedBox } from '../Diagram/layout';
import { FlowView, type FlowViewProps } from '../Flowchart/FlowView';
import {
  addNode,
  connect,
  createHistory,
  moveNode,
  placeNodes,
  removeEdge,
  removeNode,
  setEdge,
  setNode,
  NODE_HEIGHT,
  NODE_WIDTH,
  type History
} from '../Flowchart/edit';
import { kindsOf, type FlowKind, type FlowModel, type FlowNotation } from '../Flowchart/model';
import { fill, pascal } from '../Flowchart/text';

export interface FlowEditorViewProps
  extends Omit<FlowViewProps, 'model' | 'errors' | 'warnings' | 'label' | 'execution' | 'onNodeMove' | 'fitKey' | 'selected' | 'onSelect' | 'onChange' | 'defaultValue'> {
  /** The model being edited (controlled): every edit is a new model passed to `onChange`. */
  value?: FlowModel;
  /** The model to start from when `value` is not given (uncontrolled). */
  defaultValue?: FlowModel;
  /** Called with the new model after every edit, undo and redo. */
  onChange?: (model: FlowModel) => void;
  /** Accessible name of the editor. */
  label?: string;
  /** The kinds offered by the palette (default every kind of the notation). */
  kinds?: FlowKind[];
  /** Draws with this notation while keeping the model's own (default: the model's notation). */
  notation?: FlowNotation;
  /** Id of the selected node (controlled). */
  selected?: string;
  /** Called with the id of the selected node, or null. */
  onSelect?: (id: string | null) => void;
  /** Disables every editing control and the moving of nodes. */
  readOnly?: boolean;
  /** How many steps back undo can go (default 100). */
  historyLimit?: number;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const TEXTS = messagesFor('flowEditor');
const FLOW_TEXTS = messagesFor('flowchart');
type EditorTexts = typeof TEXTS;
type FlowTexts = typeof FLOW_TEXTS;

const EMPTY: FlowModel = { version: 1, notation: 'flowchart', nodes: [], edges: [] };
type Side = 'top' | 'right' | 'bottom' | 'left';
const SIDES: Side[] = ['top', 'right', 'bottom', 'left'];
const SIDE_KEYS = { top: 'sideTop', right: 'sideRight', bottom: 'sideBottom', left: 'sideLeft' } as const;
const ARROWS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'] as const;
type Arrow = (typeof ARROWS)[number];
interface Wire {
  from: string;
  side: Side;
  x: number;
  y: number;
}
interface View {
  x: number;
  y: number;
  k: number;
}
/** Pointer and focus events both carry a related target; one shape keeps the shared port tracking small. */
interface NodeEvent extends ReactSyntheticEvent<HTMLDivElement> {
  relatedTarget: EventTarget | null;
}

/** One compact tool of the editing toolbar; the first group doubles as the palette of node kinds. */
interface ToolDefinition {
  id: string;
  icon: IconName;
  label: string;
  disabled: boolean;
  pressed?: boolean;
  kind?: FlowKind;
  draggable?: boolean;
  onClick: () => void;
  onDragStart?: (event: ReactDragEvent<HTMLButtonElement>) => void;
  onDragEnd?: () => void;
}

/** Icons of the core set that stand for each kind of node (spec: spec/components/Flow.md, section 5). */
const KIND_ICONS: Record<string, IconName> = {
  start: 'play',
  startEvent: 'play',
  end: 'check-circle',
  endEvent: 'check-circle',
  process: 'file',
  task: 'file',
  decision: 'sort',
  exclusiveGateway: 'sort',
  parallelGateway: 'grid',
  inclusiveGateway: 'filter',
  io: 'arrow-right',
  subprocess: 'copy',
  connector: 'link',
  intermediateEvent: 'clock',
  userTask: 'user',
  serviceTask: 'gear',
  scriptTask: 'script',
  sendTask: 'envelope',
  receiveTask: 'envelope-open'
};
const iconOf = (kind: string): IconName => KIND_ICONS[kind] ?? 'file';

const isEditable = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName));

const viewOf = (svg: SVGSVGElement | null): View => {
  const parts = svg?.querySelector('.fkc-diagram__view')?.getAttribute('data-fkc-view')?.split(' ').map(Number) ?? [];
  return { x: parts[0] ?? 0, y: parts[1] ?? 0, k: parts[2] || 1 };
};

const nodeAt = (target: EventTarget | null): string | null =>
  (target instanceof Element ? target.closest('[data-fkc-node]') : null)?.getAttribute('data-fkc-node') ?? null;

/** The editing surface of Flow: add, move, connect, rename and delete, with undo, redo and validation (spec: spec/components/Flow.md). */
export const FlowEditorView = forwardRef<HTMLDivElement, FlowEditorViewProps>(function FlowEditorView(
  { value: valueProp, defaultValue, onChange, label, kinds, notation: notationProp, selected: selectedProp, defaultSelected, onSelect, readOnly = false, historyLimit = 100, height: heightProp, validate = true, className, ...rest },
  ref
) {
  const { texts: ctxTexts } = useForgeKC();
  const text = (key: keyof EditorTexts) => ctxTexts?.[`flowEditor.${key}`] ?? TEXTS[key];
  const flowText = (key: string) => ctxTexts?.[`flowchart.${key}`] ?? FLOW_TEXTS[key as keyof FlowTexts] ?? key;
  const kindText = (kind: string) => flowText(`kind${pascal(kind)}`);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const setRefs = (element: HTMLDivElement | null) => {
    rootRef.current = element;
    if (typeof ref === 'function') ref(element);
    else if (ref) ref.current = element;
  };

  const [inner, setInner] = useState<FlowModel>(() => defaultValue ?? EMPTY);
  const value = valueProp ?? inner;
  const notation = notationProp ?? value.notation;

  const historyRef = useRef<History | null>(null);
  if (historyRef.current === null) historyRef.current = createHistory(value, historyLimit);
  const history = historyRef.current;
  const lastEmitted = useRef<FlowModel | null>(null);
  const valueRef = useRef(value);
  valueRef.current = value;
  const [, refresh] = useReducer((n: number) => n + 1, 0);

  /** Hands a model to the parent, or keeps it here when the editor is not controlled. */
  const emit = (model: FlowModel) => {
    lastEmitted.current = model;
    if (valueProp === undefined) setInner(model);
    onChange?.(model);
  };

  // A value the editor did not produce starts a new history.
  useEffect(() => {
    if (value !== lastEmitted.current && value !== history.current()) {
      history.reset(value);
      refresh();
    }
  }, [value, history]);

  const [selectedId, setSelectedId] = useState<string | null>(defaultSelected ?? null);
  const [connecting, setConnecting] = useState(false);
  const [status, setStatus] = useState('');
  const [target, setTarget] = useState<string | undefined>(undefined);
  const [keyTarget, setKeyTarget] = useState<string | null>(null);
  const [wire, setWire] = useState<Wire | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [layer, setLayer] = useState<SVGGElement | null>(null);
  const [toolFocusIndex, setToolFocusIndex] = useState(0);
  const [dropping, setDropping] = useState(false);
  const toolRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const dragKind = useRef<FlowKind | null>(null);
  const wireRef = useRef<Wire | null>(null);
  wireRef.current = wire;
  const [pendingFocus, setPendingFocus] = useState<'label' | 'canvas' | null>(null);

  const shown = useMemo(() => placeNodes(value), [value]);
  // Adding a step puts it below the lowest node. Grow the canvas with the model so the
  // new node is visible instead of landing outside a fixed 480px viewport.
  const contentBottom = shown.nodes.reduce(
    (bottom, node) => Math.max(bottom, (node.y ?? 0) + NODE_HEIGHT),
    0
  );
  const height = heightProp ?? Math.max(480, Math.min(900, contentBottom + 80));
  const drawing = notation === shown.notation ? shown : { ...shown, notation };
  const selected =
    selectedProp !== undefined
      ? value.nodes.some((node) => node.id === selectedProp)
        ? selectedProp
        : null
      : selectedId && value.nodes.some((node) => node.id === selectedId)
        ? selectedId
        : null;
  const selectedNode = selected ? shown.nodes.find((node) => node.id === selected) : undefined;
  const palette = kinds ?? (kindsOf(notation) as FlowKind[]);

  const labelOf = (id: string, model: FlowModel = valueRef.current) => model.nodes.find((node) => node.id === id)?.label || id;
  const boxOf = (id: string): PlacedBox => {
    const node = shown.nodes.find((item) => item.id === id);
    return { x: node?.x ?? 0, y: node?.y ?? 0, width: NODE_WIDTH, height: NODE_HEIGHT };
  };
  const portPoint = (id: string, side: Side) => {
    const node = shown.nodes.find((item) => item.id === id);
    if (!node) return null;
    const x = node.x ?? 0;
    const y = node.y ?? 0;
    return {
      x: side === 'left' ? x : side === 'right' ? x + NODE_WIDTH : x + NODE_WIDTH / 2,
      y: side === 'top' ? y : side === 'bottom' ? y + NODE_HEIGHT : y + NODE_HEIGHT / 2
    };
  };
  const svgOf = () => rootRef.current?.querySelector<SVGSVGElement>('.fkc-diagram__svg') ?? null;
  const worldAt = (clientX: number, clientY: number) => {
    const svg = svgOf();
    const rect = svg?.getBoundingClientRect();
    if (!svg || !rect || rect.width === 0) return undefined;
    const at = viewOf(svg);
    const x = Number.isFinite(clientX) ? clientX : rect.left + rect.width / 2;
    const y = Number.isFinite(clientY) ? clientY : rect.top + rect.height / 2;
    return { x: (x - rect.left - at.x) / at.k, y: (y - rect.top - at.y) / at.k };
  };
  const worldPoint = (clientX: number, clientY: number) => {
    const at = worldAt(clientX, clientY);
    return at && { x: at.x - NODE_WIDTH / 2, y: at.y - NODE_HEIGHT / 2 };
  };
  const stopConnecting = () => {
    setConnecting(false);
    setKeyTarget(null);
  };

  const select = (id: string | null) => {
    if (selectedProp === undefined) setSelectedId(id);
    setTarget(undefined);
    stopConnecting();
    onSelect?.(id);
  };

  const base = () => placeNodes(valueRef.current);

  /**
   * Applies an edit to the model (with every position written): the step goes to the history and the new model to the parent.
   * Returns false, and changes nothing, when the operation leaves the model as it was.
   */
  const edit = (op: (model: FlowModel) => FlowModel, message: string | ((next: FlowModel) => string) | null, key?: string) => {
    const model = base();
    const next = op(model);
    if (next === model) return false;
    history.push(next, key);
    emit(next);
    if (message !== null) setStatus(typeof message === 'function' ? message(next) : message);
    refresh();
    return true;
  };

  const add = (kind: FlowKind, at?: { x: number; y: number }) => {
    let id = '';
    const done = edit(
      (model) => {
        const result = addNode(model, kind, { label: kindText(kind), ...(at ?? {}) });
        id = result.id;
        return result.model;
      },
      (next) => fill(text('statusAdded'), { kind: kindText(kind), label: labelOf(id, next) })
    );
    if (!done) return;
    select(id);
    setPendingFocus('label');
    // The new node can be taller than the visible canvas: bring it into view without
    // stealing focus from the label field.
    const reveal = () => {
      const node = rootRef.current?.querySelector(`[data-fkc-node="${id}"]`);
      node?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      // A taller model can leave the new node outside the current pan/zoom; the fit
      // control is the same action the user has, and it keeps the whole graph visible.
      const fit = rootRef.current?.querySelector<HTMLButtonElement>(
        '.fkc-flow-editor__canvas .fkc-diagram__controls button:last-child'
      );
      fit?.click();
    };
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => requestAnimationFrame(reveal));
    }
  };

  const link = (from: string, to: string) => {
    if (from === to) {
      setStatus(text('statusRefused'));
      return;
    }
    const done = edit(
      (model) => connect(model, from, to).model,
      (next) => fill(text('statusConnected'), { from: labelOf(from, next), to: labelOf(to, next) })
    );
    if (done) setTarget(undefined);
    else setStatus(text('statusRefused'));
  };

  const remove = (id: string) => {
    const label = labelOf(id, base());
    if (!edit((model) => removeNode(model, id), fill(text('statusDeleted'), { label }))) return;
    if (selected === id) select(null);
    stopConnecting();
    setPendingFocus('canvas');
  };

  const undo = () => {
    const previous = history.undo();
    if (!previous) return;
    emit(previous);
    setStatus(text('statusUndone'));
    refresh();
  };
  const redo = () => {
    const next = history.redo();
    if (!next) return;
    emit(next);
    setStatus(text('statusRedone'));
    refresh();
  };

  const onNodeMove = (id: string, x: number, y: number) => {
    if (readOnly) return;
    // One history step per run of moves, and a status that names the node, not one per pixel of a drag.
    if (edit((model) => moveNode(model, id, x, y), null, `move:${id}`)) setStatus(fill(text('statusMoved'), { label: labelOf(id, base()) }));
  };

  const onCanvasSelect = (id: string) => {
    const target = connecting && selected && id !== selected && !readOnly ? id : null;
    stopConnecting();
    if (target && selected) link(selected, target);
    else select(id);
  };

  const beginKeyboardConnect = (from: string) => {
    const first = shown.nodes.find((node) => node.id !== from)?.id ?? null;
    setConnecting(true);
    setKeyTarget(first);
    setStatus(text('statusConnecting'));
  };

  const toggleConnecting = () => {
    if (connecting) {
      stopConnecting();
      setStatus(text('statusConnectCancelled'));
    } else if (selected) {
      beginKeyboardConnect(selected);
    }
  };

  const cancelWire = () => {
    if (!wireRef.current) return;
    wireRef.current = null;
    setWire(null);
    setStatus(text('statusConnectCancelled'));
  };

  const startWire = (event: ReactPointerEvent<SVGGElement>, from: string, side: Side) => {
    if (readOnly || (event.button !== 0 && event.button !== undefined)) return;
    const point = portPoint(from, side);
    if (!point) return;
    event.preventDefault();
    event.stopPropagation();
    const next = { from, side, x: point.x, y: point.y };
    wireRef.current = next;
    setWire(next);
    select(from);
    setStatus(text('statusConnecting'));
  };

  // A wire follows the pointer from the port to wherever it goes; releasing over a node connects it, anywhere else cancels.
  useEffect(() => {
    if (wire === null) return;
    const move = (event: PointerEvent) => {
      const current = wireRef.current;
      const at = worldAt(event.clientX, event.clientY);
      if (!current || !at) return;
      const next = { ...current, ...at };
      wireRef.current = next;
      setWire(next);
    };
    const up = (event: PointerEvent) => {
      const current = wireRef.current;
      if (!current) return;
      wireRef.current = null;
      setWire(null);
      const to = nodeAt(event.target);
      if (!to || to === current.from) setStatus(text('statusConnectCancelled'));
      else link(current.from, to);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancelWire);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancelWire);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the listeners live while a wire is being drawn and read it from a ref
  }, [wire !== null]);

  // The ports and the live wire live inside the diagram's transformed group, so they follow pan and zoom for free.
  useEffect(() => {
    setLayer(rootRef.current?.querySelector<SVGGElement>('.fkc-diagram__view') ?? null);
  }, [shown]);

  const nodeIdOf = (target: EventTarget | null) =>
    target instanceof Element ? target.closest('[data-fkc-node]')?.getAttribute('data-fkc-node') ?? null : null;
  /** The ports follow whichever node is hovered or focused; one state avoids flicker when a pointer crosses a port. */
  const onEnter = (event: NodeEvent) => {
    const id = nodeIdOf(event.target);
    if (id) setActiveId(id);
  };
  const onLeave = (event: NodeEvent) => {
    const id = nodeIdOf(event.target);
    if (id && nodeIdOf(event.relatedTarget) !== id) setActiveId((current) => (current === id ? null : current));
  };

  // The palette is the first group of the toolbar, not a second list of the same kinds.
  const toolGroups: ToolDefinition[][] = [
    palette.map((kind) => ({
      id: `kind:${kind}`,
      kind,
      icon: iconOf(kind),
      label: fill(text('add'), { kind: kindText(kind) }),
      disabled: readOnly,
      draggable: !readOnly,
      onClick: () => add(kind),
      onDragStart: (event) => {
        if (readOnly) return;
        dragKind.current = kind;
        if (event.dataTransfer) {
          event.dataTransfer.effectAllowed = 'copy';
          event.dataTransfer.setData('text/plain', kind);
        }
      },
      onDragEnd: () => {
        dragKind.current = null;
        setDropping(false);
      }
    })),
    [
      {
        id: 'connect',
        icon: 'link',
        label: text('connect'),
        disabled: readOnly || !selected,
        pressed: connecting,
        onClick: toggleConnecting
      }
    ],
    [
      {
        id: 'delete',
        icon: 'trash',
        label: text('delete'),
        disabled: readOnly || !selected,
        onClick: () => selected && remove(selected)
      }
    ],
    [
      { id: 'undo', icon: 'undo', label: text('undo'), disabled: readOnly || !history.canUndo(), onClick: undo },
      { id: 'redo', icon: 'redo', label: text('redo'), disabled: readOnly || !history.canRedo(), onClick: redo }
    ]
  ];
  const tools = toolGroups.flat();
  const activeToolIndex = Math.min(toolFocusIndex, Math.max(0, tools.length - 1));
  const tabStopIndex = tools[activeToolIndex]?.disabled ? tools.findIndex((tool) => !tool.disabled) : activeToolIndex;

  // Roving tabindex over every tool, with the arrows crossing group dividers; disabled tools are skipped.
  const nextToolIndex = (index: number, step: number) => {
    for (let tried = 0; tried < tools.length; tried += 1) {
      if (!tools[index]?.disabled) return index;
      index = (index + step + tools.length) % tools.length;
    }
    return index;
  };
  const onToolbarKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key) || tools.length === 0) return;
    event.preventDefault();
    const step = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1;
    const next =
      event.key === 'Home'
        ? nextToolIndex(0, 1)
        : event.key === 'End'
          ? nextToolIndex(tools.length - 1, -1)
          : nextToolIndex((activeToolIndex + step + tools.length) % tools.length, step);
    setToolFocusIndex(next);
    toolRefs.current[next]?.focus();
  };

  const onDrop = (event: ReactDragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDropping(false);
    const kind = dragKind.current;
    dragKind.current = null;
    if (!kind || readOnly || !palette.includes(kind)) return;
    add(kind, worldPoint(event.clientX, event.clientY));
  };

  const onKeyDownCapture = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && wireRef.current) {
      event.preventDefault();
      event.stopPropagation();
      cancelWire();
      return;
    }
    // Arrow keys belong to the toolbar's roving tab stop while a tool has focus.
    if (!connecting || !selected || isEditable(event.target) || (event.target instanceof Element && event.target.closest('.fkc-flow-editor__toolbar'))) return;
    if ((ARROWS as readonly string[]).includes(event.key)) {
      event.preventDefault();
      event.stopPropagation();
      const from = keyTarget ?? selected;
      const candidates = shown.nodes.filter((node) => node.id !== selected).map((node) => ({ id: node.id, box: boxOf(node.id) }));
      const next = nearestInDirection(boxOf(from), candidates, event.key as Arrow) ?? keyTarget ?? candidates[0]?.id ?? null;
      setKeyTarget(next);
      if (next) setStatus(fill(text('statusConnectTarget'), { label: labelOf(next, shown) }));
      return;
    }
    if (event.key === 'Enter' && keyTarget) {
      event.preventDefault();
      event.stopPropagation();
      link(selected, keyTarget);
      stopConnecting();
    }
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.defaultPrevented) return;
    const meta = event.ctrlKey || event.metaKey;
    if (meta && !isEditable(event.target)) {
      const key = event.key.toLowerCase();
      if (key === 'z' && !event.shiftKey) {
        event.preventDefault();
        if (!readOnly) undo();
        return;
      }
      if (key === 'y' || (key === 'z' && event.shiftKey)) {
        event.preventDefault();
        if (!readOnly) redo();
        return;
      }
    }
    if (event.key === 'Escape') {
      // A live wire is cancelled by the capture handler, which stops propagation; only handle the modes left here.
      if (connecting) {
        stopConnecting();
        setStatus(text('statusConnectCancelled'));
      } else if (selected && !isEditable(event.target)) {
        select(null);
      }
      return;
    }
    if ((event.key === 'Delete' || event.key === 'Backspace') && !readOnly && !isEditable(event.target)) {
      const id = (event.target as Element).closest?.('[data-fkc-node]')?.getAttribute('data-fkc-node');
      if (id) {
        event.preventDefault();
        remove(id);
      }
    }
  };

  // Move the focus after the editor has re-rendered: to the label of a new node, or to what is left after a delete.
  // It runs only when the focus request changes, so an unrelated re-render never moves the focus.
  useEffect(() => {
    if (!pendingFocus) return;
    setPendingFocus(null);
    const root = rootRef.current;
    if (!root) return;
    if (pendingFocus === 'label') {
      root.querySelector<HTMLInputElement>('.fkc-flow-editor__inspector input')?.focus();
    } else {
      (root.querySelector<SVGGElement>('.fkc-diagram__node') ??
        root.querySelector<HTMLButtonElement>('.fkc-flow-editor__tool[tabindex="0"]') ??
        root.querySelector<HTMLButtonElement>('.fkc-flow-editor__tool'))?.focus();
    }
  }, [pendingFocus]);

  const outgoing = selected ? shown.edges.filter((edge) => edge.from === selected) : [];
  const targets = selected ? shown.nodes.filter((node) => node.id !== selected) : [];
  const portNode = wire?.from ?? [activeId, selected].find((id) => id && shown.nodes.some((node) => node.id === id)) ?? null;
  const wireStart = wire ? portPoint(wire.from, wire.side) : null;
  const wirePath =
    wire && wireStart
      ? `M ${wireStart.x} ${wireStart.y} C ${wireStart.x + (wire.side === 'left' ? -48 : wire.side === 'right' ? 48 : 0)} ${
          wireStart.y + (wire.side === 'top' ? -48 : wire.side === 'bottom' ? 48 : 0)
        } ${wire.x} ${wire.y} ${wire.x} ${wire.y}`
      : null;
  const targetBox = connecting && keyTarget ? boxOf(keyTarget) : null;

  return (
    <div
      ref={setRefs}
      className={['fkc-flow-editor', className].filter(Boolean).join(' ')}
      data-fkc-readonly={readOnly ? '' : undefined}
      data-fkc-connecting={connecting || wire ? '' : undefined}
      data-fkc-dropping={dropping ? '' : undefined}
      onKeyDownCapture={onKeyDownCapture}
      onKeyDown={onKeyDown}
      onPointerOver={onEnter}
      onPointerOut={onLeave}
      onFocus={onEnter}
      onBlur={onLeave}
    >
      <div className="fkc-flow-editor__toolbar" role="toolbar" aria-label={text('toolbar')} onKeyDown={onToolbarKeyDown}>
        {toolGroups.map((group, groupIndex) => (
          <Fragment key={groupIndex}>
            {groupIndex > 0 ? <span className="fkc-flow-editor__divider" aria-hidden="true" /> : null}
            <div
              className={['fkc-flow-editor__group', groupIndex === 0 ? 'fkc-flow-editor__palette' : null].filter(Boolean).join(' ')}
              role={groupIndex === 0 ? 'group' : undefined}
              aria-label={groupIndex === 0 ? text('palette') : undefined}
            >
              {group.map((tool, index) => {
                const flatIndex = toolGroups.slice(0, groupIndex).reduce((count, earlier) => count + earlier.length, 0) + index;
                return (
                  <button
                    key={tool.id}
                    ref={(element) => {
                      toolRefs.current[flatIndex] = element;
                    }}
                    type="button"
                    className="fkc-flow-editor__tool"
                    aria-label={tool.label}
                    aria-pressed={tool.pressed}
                    data-fkc-tooltip={tool.label}
                    title={tool.label}
                    data-fkc-kind={tool.kind}
                    disabled={tool.disabled}
                    draggable={tool.draggable}
                    tabIndex={flatIndex === tabStopIndex ? 0 : -1}
                    onFocus={() => setToolFocusIndex(flatIndex)}
                    onDragStart={tool.onDragStart}
                    onDragEnd={tool.onDragEnd}
                    onClick={tool.onClick}
                  >
                    <Icon name={tool.icon} size="sm" />
                  </button>
                );
              })}
            </div>
          </Fragment>
        ))}
      </div>

      <div className="fkc-flow-editor__body">
        <div
          className="fkc-flow-editor__canvas"
          onClick={(event) => {
            if (readOnly) return;
            const target = event.target as Element;
            if (
              target.closest(
                '.fkc-diagram__node, .fkc-flow-editor__port, .fkc-diagram__toggle, .fkc-diagram__controls'
              )
            ) {
              return;
            }
            select(null);
          }}
          onDragOver={(event) => {
            if (readOnly || !dragKind.current) return;
            event.preventDefault();
            setDropping(true);
          }}
          onDragLeave={(event) => {
            if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
            setDropping(false);
          }}
          onDrop={onDrop}
        >
          <FlowView
            {...rest}
            model={drawing}
            label={label ?? shown.name ?? text('label')}
            manual
            validate={validate}
            selected={selected ?? undefined}
            onSelect={onCanvasSelect}
            onNodeMove={readOnly ? undefined : onNodeMove}
            fitKey="flow-editor"
            height={height}
          />
          {layer
            ? createPortal(
                <g className="fkc-flow-editor__layer" aria-hidden={portNode ? undefined : true}>
                  {targetBox ? (
                    <rect
                      className="fkc-flow-editor__target"
                      x={targetBox.x}
                      y={targetBox.y}
                      width={NODE_WIDTH}
                      height={NODE_HEIGHT}
                      rx={8}
                    />
                  ) : null}
                  {wirePath ? <path className="fkc-flow-editor__wire" d={wirePath} /> : null}
                  {portNode && !readOnly
                    ? SIDES.map((side) => {
                        const point = portPoint(portNode, side);
                        if (!point) return null;
                        return (
                          <g
                            key={side}
                            className="fkc-flow-editor__port"
                            data-fkc-port={side}
                            data-fkc-from={portNode}
                            data-fkc-node={portNode}
                            role="button"
                            tabIndex={0}
                            aria-label={fill(text('port'), { label: labelOf(portNode, shown), side: text(SIDE_KEYS[side]) })}
                            onPointerDown={(event) => startWire(event, portNode, side)}
                            onFocus={() => select(portNode)}
                            onKeyDown={(event) => {
                              if (event.key !== 'Enter' && event.key !== ' ') return;
                              event.preventDefault();
                              event.stopPropagation();
                              select(portNode);
                              beginKeyboardConnect(portNode);
                            }}
                          >
                            <circle className="fkc-flow-editor__port-hit" cx={point.x} cy={point.y} r={9} />
                            <circle className="fkc-flow-editor__port-dot" cx={point.x} cy={point.y} r={3.5} />
                          </g>
                        );
                      })
                    : null}
                </g>,
                layer
              )
            : null}
        </div>

        <section className="fkc-flow-editor__inspector" aria-label={text('inspector')}>
          {selectedNode ? (
            <>
              <Input
                label={text('fieldLabel')}
                value={selectedNode.label}
                readOnly={readOnly}
                onChange={(next) => edit((model) => setNode(model, selectedNode.id, { label: next }), null, `label:${selectedNode.id}`)}
              />
              <Input
                label={text('fieldDescription')}
                value={selectedNode.description ?? ''}
                readOnly={readOnly}
                onChange={(next) => edit((model) => setNode(model, selectedNode.id, { description: next }), null, `description:${selectedNode.id}`)}
              />
              <NativeSelect
                label={text('fieldKind')}
                value={selectedNode.kind}
                disabled={readOnly}
                options={palette.map((kind) => ({ value: kind, label: kindText(kind) }))}
                onChange={(next) => next && edit((model) => setNode(model, selectedNode.id, { kind: next as FlowKind }), null)}
              />

              <div className="fkc-flow-editor__markers" role="group" aria-label={text('markerPicker')}>
                {palette.map((kind) => (
                  <Button
                    key={kind}
                    size="sm"
                    variant="ghost"
                    iconOnly
                    disabled={readOnly}
                    aria-label={fill(text('useMarker'), { kind: kindText(kind) })}
                    aria-pressed={selectedNode.kind === kind}
                    icon={<Icon name={iconOf(kind)} size="sm" />}
                    onClick={() => edit((model) => setNode(model, selectedNode.id, { kind }), null)}
                  />
                ))}
              </div>

              <h3 className="fkc-flow-editor__heading">{text('connections')}</h3>
              {outgoing.length === 0 ? <p className="fkc-flow-editor__empty">{text('noConnections')}</p> : null}
              <ul className="fkc-flow-editor__connections">
                {outgoing.map((edge) => {
                  const name = labelOf(edge.to, shown);
                  return (
                    <li key={edge.id} className="fkc-flow-editor__connection">
                      <Input
                        label={fill(text('connectionLabel'), { target: name })}
                        value={edge.label ?? ''}
                        readOnly={readOnly}
                        onChange={(next) => edit((model) => setEdge(model, edge.id, { label: next }), null, `edge-label:${edge.id}`)}
                      />
                      <Input
                        label={fill(text('connectionCondition'), { target: name })}
                        value={edge.condition ?? ''}
                        readOnly={readOnly}
                        onChange={(next) => edit((model) => setEdge(model, edge.id, { condition: next }), null, `edge-condition:${edge.id}`)}
                      />
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={readOnly}
                        aria-label={fill(text('remove'), { target: name })}
                        onClick={() =>
                          edit((model) => removeEdge(model, edge.id), fill(text('statusRemovedConnection'), { from: labelOf(edge.from, shown), to: name }))
                        }
                      >
                        {text('removeShort')}
                      </Button>
                    </li>
                  );
                })}
              </ul>

              <div className="fkc-flow-editor__connect">
                <NativeSelect
                  label={text('connectTo')}
                  placeholder={text('pickTarget')}
                  // Always controlled: `undefined` would switch NativeSelect to uncontrolled
                  // and keep its internal value after a successful connection.
                  value={target ?? ''}
                  disabled={readOnly}
                  options={targets.map((node) => ({ value: node.id, label: node.label || node.id }))}
                  onChange={(next) => setTarget(next || undefined)}
                />
                <Button
                  size="sm"
                  variant="outline"
                  disabled={readOnly || !target}
                  onClick={() => {
                    if (selected && target) link(selected, target);
                  }}
                >
                  {text('connectNow')}
                </Button>
              </div>
            </>
          ) : (
            <p className="fkc-flow-editor__empty">{text('nothingSelected')}</p>
          )}
        </section>
      </div>

      <p className="fkc-visually-hidden" role="status" data-fkc-editor-status="">
        {status}
      </p>
    </div>
  );
});

FlowEditorView.displayName = 'FlowEditorView';
