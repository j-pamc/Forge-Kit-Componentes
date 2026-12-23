'use client';

import {
  forwardRef,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode
} from 'react';
import { fitBounds, identityView, pan, toWorld, wheelFactor, zoomAt, type View } from '@forgekc/behaviors';
import { messagesFor } from '@forgekc/core';
import { useForgeKC } from '../context';
import { Icon } from '../Icon';
import { useSelectedId } from '../shared/selection';
import { fill } from '../Flowchart/text';
import type { DiagramExportProps } from './export';
import {
  computeGeometry,
  nearestInDirection,
  pointText,
  round,
  wrapText,
  type DiagramDirection,
  type DiagramEdge,
  type DiagramGeometry,
  type DiagramLayout,
  type DiagramMarker,
  type DiagramNode,
  type DiagramOutline,
  type DiagramShape,
  type DiagramTone,
  type DiagramTreeLayout,
  type PlacedBox
} from './layout';

export type {
  DiagramDirection,
  DiagramEdge,
  DiagramEdgeState,
  DiagramLayout,
  DiagramMarker,
  DiagramNode,
  DiagramOutline,
  DiagramShape,
  DiagramTone
} from './layout';
export type DiagramExportFormat = 'svg' | 'png' | 'json';

export interface DiagramTexts {
  empty?: string;
  zoomIn?: string;
  zoomOut?: string;
  fit?: string;
  leadsTo?: string;
  expand?: string;
  collapse?: string;
  instructions?: string;
  export?: string;
  exportSvg?: string;
  exportPng?: string;
  exportJson?: string;
  controls?: string;
}

export interface DiagramProps extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'onSelect'> {
  /** Boxes to draw. */
  nodes: DiagramNode[];
  /** Lines between nodes, by id. */
  edges: DiagramEdge[];
  /** Accessible name of the diagram. */
  label: string;
  /** Layout: layered graph, tree (forest) or manual coordinates (default layered). */
  layout?: DiagramLayout;
  /** Main axis: down or right (default down). */
  direction?: DiagramDirection;
  /** Node width in svg units (default 160). */
  nodeWidth?: number;
  /** Node height in svg units (default 56). */
  nodeHeight?: number;
  /** Draws an arrowhead at the target of each edge (default true; Hierarchy turns it off). */
  arrows?: boolean;
  /** Id of the selected node (controlled). */
  selected?: string | null;
  /** Initial selected node when uncontrolled; also makes the nodes buttons. */
  defaultSelected?: string | null;
  /** Called with the node id when a node is activated; makes the nodes buttons. */
  onSelect?: (id: string) => void;
  /** Called with the node id when its expand toggle is activated. */
  onNodeToggle?: (id: string) => void;
  /**
   * Makes the nodes movable: dragging a node, or Alt with an arrow key on a focused one (Alt and Shift move further), calls it with
   * the new top-left corner in svg units. Only meaningful with the manual layout, where the caller owns the positions.
   */
  onNodeMove?: (id: string, x: number, y: number) => void;
  /** The view is fitted again only when this changes (default: whenever the layout changes), so a moved node does not move the view. */
  fitKey?: string | number;
  /** Shows the zoom and fit buttons (default true). */
  controls?: boolean;
  /** Shows a minimap (default false). */
  minimap?: boolean;
  /** Download buttons: true for SVG, PNG and JSON, or a list of formats (default false). */
  export?: boolean | DiagramExportFormat[];
  /** Supplies the toolbar for `export`; pass `DiagramExporter` from `Diagram/export` to enable downloads. */
  exportable?: ComponentType<DiagramExportProps>;
  /** Height of the plot in pixels (default 360). */
  height?: number;
  /** Replaces the default hidden list of nodes (an OrgChart passes its nested hierarchy). */
  alternative?: ReactNode;
  /** Overrides for the built-in texts. */
  texts?: DiagramTexts;
}

export type { DiagramTreeLayout } from './layout';

/** Features supplied by the public Diagram wrapper, never by the flow editor. */
export interface DiagramExtensions {
  tree?: DiagramTreeLayout;
  edgePath?: (edge: DiagramGeometry['edges'][number], boxOf: (id: string) => PlacedBox) => string | undefined;
  avatar?: (node: DiagramNode, nodeHeight: number) => { content: ReactNode; inset: number } | null;
  nodeAttrs?: (node: DiagramNode) => Record<string, unknown>;
  icon?: (node: DiagramNode, labelY: number) => ReactNode | undefined;
  toggle?: (
    node: DiagramNode,
    at: { x: number; y: number; width: number; height: number },
    label: string,
    onToggle?: (id: string) => void
  ) => ReactNode;
}

export interface DiagramCoreProps extends DiagramProps {
  extensions?: DiagramExtensions;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('diagram');
const NO_NODES: DiagramNode[] = [];
const NO_EDGES: DiagramEdge[] = [];

const SCALE_LIMITS = { min: 0.1, max: 4 };
const FIT_PADDING = 24;
const PAN_STEP = 40;
const ZOOM_STEP = 1.25;
const PAN_THRESHOLD = 3;
const MOVE_STEP = 8;
const MOVE_STEP_FAR = 32;
const MINIMAP_WIDTH = 160;
const MINIMAP_HEIGHT = 100;
/** A node label is 14px at scale 1, so this is the smallest scale that keeps it at 12px. */
const MIN_READABLE_SCALE = 12 / 14;
const FIT_LIMITS = { min: MIN_READABLE_SCALE, max: 2 };
/** Compare content boxes in whole pixels: a sub-pixel difference is jitter (font load, scrollbar), not a resize. */
const sameSize = (a: { width: number; height: number }, b: { width: number; height: number }) =>
  Math.round(a.width) === Math.round(b.width) && Math.round(a.height) === Math.round(b.height);

/** Rounds the scale up, so a fit at the readable floor is never drawn below it. */
const scaleOut = (value: number) => Math.ceil(value * 1000) / 1000;

/** The point half way along a routed edge, measured along its length. */
function edgeMiddle(points: Array<{ x: number; y: number }>) {
  let total = 0;
  for (let i = 1; i < points.length; i += 1) total += Math.hypot(points[i]!.x - points[i - 1]!.x, points[i]!.y - points[i - 1]!.y);
  let left = total / 2;
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1]!;
    const b = points[i]!;
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (left <= length || i === points.length - 1) {
      const t = length > 0 ? left / length : 0;
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    }
    left -= length;
  }
  return points[0]!;
}

/** Gateway marks are paths, never letters (BPMN). */
function GatewayMark({ marker }: { marker: DiagramMarker }) {
  const shared = { className: 'fkc-diagram__marker', 'data-fkc-marker': marker };
  if (marker === 'parallel') return <path {...shared} d="M -6 0 H 6 M 0 -6 V 6" />;
  if (marker === 'inclusive') return <circle {...shared} r="5" />;
  return <path {...shared} d="M -5 -5 L 5 5 M 5 -5 L -5 5" />;
}

/** Share of the node width that the text of each shape can use. */
const TEXT_SHARE: Partial<Record<DiagramShape, number>> = { diamond: 0.5, ellipse: 0.75, parallelogram: 0.75, pill: 0.85 };

/** The outline of a node: a box, a pill, a diamond, a parallelogram, an ellipse or a box with inner bars. */
function renderShape(shape: DiagramShape, outline: DiagramOutline, width: number, height: number) {
  const className = 'fkc-diagram__box';
  const inner = outline === 'double' ? 4 : 0;
  switch (shape) {
    case 'pill':
      return <rect className={className} width={width} height={height} rx={height / 2} />;
    case 'diamond':
      return <polygon className={className} points={`${width / 2},0 ${width},${height / 2} ${width / 2},${height} 0,${height / 2}`} />;
    case 'parallelogram':
      return <polygon className={className} points={`16,0 ${width},0 ${width - 16},${height} 0,${height}`} />;
    case 'ellipse':
      return (
        <>
          <ellipse className={className} cx={width / 2} cy={height / 2} rx={width / 2} ry={height / 2} />
          {inner ? <ellipse className="fkc-diagram__box-inner" cx={width / 2} cy={height / 2} rx={width / 2 - inner} ry={height / 2 - inner} /> : null}
        </>
      );
    case 'subprocess':
      return (
        <>
          <rect className={className} width={width} height={height} rx={8} />
          <path className="fkc-diagram__bars" d={`M 10 0 V ${height} M ${width - 10} 0 V ${height}`} />
        </>
      );
    default:
      return <rect className={className} width={width} height={height} rx={8} />;
  }
}

/** The shared core of the diagram family (spec: spec/components/Diagram.md). */
export const DiagramCore = forwardRef<HTMLElement, DiagramCoreProps>(function DiagramCore(
  {
    nodes,
    edges,
    label,
    layout = 'layered',
    direction = 'down',
    nodeWidth = 160,
    nodeHeight = 56,
    arrows = true,
    selected: selectedProp,
    defaultSelected,
    onSelect: onSelectProp,
    onNodeToggle,
    onNodeMove,
    fitKey,
    controls = true,
    minimap = false,
    export: exportProp = false,
    exportable: Exporter,
    height = 360,
    alternative,
    texts,
    className,
    style,
    extensions,
    ...rest
  },
  ref
) {
  const { texts: ctxTexts } = useForgeKC();
  const [selected, selectNode] = useSelectedId(selectedProp, defaultSelected, onSelectProp as ((id: string | null) => void) | undefined);
  const onSelect = onSelectProp || defaultSelected !== undefined ? (id: string) => selectNode(id) : undefined;
  const reactId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const markerId = `fkc-diagram-arrow-${reactId}`;
  const instructionsId = `fkc-diagram-instructions-${reactId}`;
  const svgRef = useRef<SVGSVGElement>(null);
  const [view, setView] = useState<View>(identityView());
  const [animateView, setAnimateView] = useState(false);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [activeId, setActiveId] = useState<string | null>(null);
  const viewRef = useRef(view);
  viewRef.current = view;
  const sizeRef = useRef(size);
  sizeRef.current = size;
  const plotRef = useRef<HTMLDivElement>(null);
  /** Signature, width and height of the viewport at the last automatic or explicit fit. */
  const lastFitRef = useRef<{ signature: string; width: number; height: number } | null>(null);
  /** Size of the plot at the last measurement, to detect real resize events. */
  const previousSizeRef = useRef<{ width: number; height: number } | null>(null);
  /** True after the user zoomed or panned, so a resize keeps their view instead of refitting. */
  const userAdjustedRef = useRef(false);
  const panRef = useRef<{ pointerId: number; lastX: number; lastY: number; startX: number; startY: number; moved: boolean } | null>(null);
  const nodeDragRef = useRef<{ pointerId: number; id: string; startX: number; startY: number; originX: number; originY: number; moved: boolean } | null>(
    null
  );
  const dragMovedRef = useRef(false);

  const textOf = (key: keyof typeof DEFAULT_TEXTS) =>
    (texts as Record<string, string | undefined> | undefined)?.[key] ?? ctxTexts?.[`diagram.${key}`] ?? DEFAULT_TEXTS[key];

  const nodeList = Array.isArray(nodes) ? nodes : NO_NODES;
  const edgeList = Array.isArray(edges) ? edges : NO_EDGES;
  const geometry = useMemo(
    () => computeGeometry(nodeList, edgeList, { layout, direction, nodeWidth, nodeHeight, tree: extensions?.tree }),
    [nodeList, edgeList, layout, direction, nodeWidth, nodeHeight, extensions?.tree]
  );
  const nodeById = useMemo(() => new Map(nodeList.map((node) => [node.id, node])), [nodeList]);
  const boxOf = (id: string): PlacedBox => ({ ...(geometry.positions[id] ?? { x: 0, y: 0 }), width: nodeWidth, height: nodeHeight });

  // A stable description of the drawn structure: new-but-equal node and edge arrays must not refit the view.
  const contentSignature = useMemo(() => {
    const nodeIds = nodeList.map((node) => node.id).join(',');
    const edgeIds = geometry.edges.map((edge) => `${edge.from}>${edge.to}`).join(',');
    const bounds = geometry.bounds;
    return `${nodeIds}|${edgeIds}|${Math.round(bounds.x)},${Math.round(bounds.y)},${Math.round(bounds.width)},${Math.round(bounds.height)}`;
  }, [nodeList, geometry]);
  // The explicit fitKey stays an override: when given, only it (and a real resize) refits.
  const fitSignature = fitKey === undefined ? contentSignature : `key:${fitKey}`;

  // Measure the content box in a frame, never fit inside the observer callback: a fit changes the
  // viewBox, which fires the observer again, so only a whole-pixel change may schedule a measure.
  useEffect(() => {
    const element = plotRef.current;
    if (!element) return;
    let frame = 0;
    let measured: { width: number; height: number } | null = null;
    const read = () => ({ width: Math.round(element.clientWidth), height: Math.round(element.clientHeight) });
    const measure = () => {
      frame = 0;
      const next = read();
      if (measured && sameSize(measured, next)) return;
      measured = next;
      setSize((current) => (sameSize(current, next) ? current : next));
    };
    const schedule = () => {
      if (frame) return;
      if (typeof requestAnimationFrame !== 'function') {
        measure();
        return;
      }
      frame = requestAnimationFrame(measure);
    };
    const onResize = () => {
      if (frame) return;
      const next = read();
      // A hidden or not-yet-laid-out plot has nothing to fit; the observer fires when it appears.
      if (next.width <= 0 || next.height <= 0) return;
      if (!measured || !sameSize(measured, next)) schedule();
    };
    // The initial measure goes through the frame too, so layout is never fitted inside the observer callback.
    onResize();
    if (typeof ResizeObserver === 'undefined') {
      return () => {
        if (frame && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
      };
    }
    const observer = new ResizeObserver(onResize);
    observer.observe(element);
    return () => {
      observer.disconnect();
      if (frame && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
    };
  }, []);

  const applyFit = (signature: string) => {
    const current = sizeRef.current;
    userAdjustedRef.current = false;
    setAnimateView(false);
    setView(fitBounds(geometry.bounds, current, { padding: FIT_PADDING, ...FIT_LIMITS }));
    lastFitRef.current = { signature, width: current.width, height: current.height };
    previousSizeRef.current = current;
  };
  const fit = () => applyFit(fitSignature);

  useEffect(() => {
    const current = { width: size.width, height: size.height };
    const lastFit = lastFitRef.current;
    if (!lastFit || lastFit.signature !== fitSignature) {
      // First measure or new content: fit it. A zero viewport fits the identity view,
      // but is not a real fit, so the first non-zero measure still fits.
      setAnimateView(false);
      setView(fitBounds(geometry.bounds, current, { padding: FIT_PADDING, ...FIT_LIMITS }));
      userAdjustedRef.current = false;
      lastFitRef.current = current.width > 0 && current.height > 0 ? { signature: fitSignature, ...current } : null;
      previousSizeRef.current = current;
      return;
    }
    if (size.width <= 0 || size.height <= 0) {
      previousSizeRef.current = current;
      return;
    }
    const previousSize = previousSizeRef.current;
    const resized = !previousSize || previousSize.width !== current.width || previousSize.height !== current.height;
    if (resized) {
      if (userAdjustedRef.current || fitKey !== undefined) {
        // Keep the scale and the world point in the centre: a resize (a palette or an inspector changing width) is never a fit.
        const old = previousSize ?? current;
        const centre = toWorld(viewRef.current, old.width / 2, old.height / 2);
        const k = viewRef.current.k;
        setAnimateView(false);
        setView({ x: current.width / 2 - centre.x * k, y: current.height / 2 - centre.y * k, k });
        lastFitRef.current = { signature: fitSignature, ...current };
      } else if (!sameSize(current, lastFit)) {
        setAnimateView(false);
        setView(fitBounds(geometry.bounds, current, { padding: FIT_PADDING, ...FIT_LIMITS }));
        lastFitRef.current = { signature: fitSignature, ...current };
      }
    }
    previousSizeRef.current = current;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs on a new signature or size; the rest is read at that moment
  }, [fitSignature, size.width, size.height]);

  // ctrl with the wheel zooms at the pointer; a native listener so the page itself does not zoom.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      const rect = svg.getBoundingClientRect();
      userAdjustedRef.current = true;
      setAnimateView(true);
      setView((current) => zoomAt(current, wheelFactor(event.deltaY), event.clientX - rect.left, event.clientY - rect.top, SCALE_LIMITS));
    };
    svg.addEventListener('wheel', onWheel, { passive: false });
    return () => svg.removeEventListener('wheel', onWheel);
    // The listener is installed once; a re-render must not add a second one (zoomBy reads refs, not props).
  }, []);

  const zoomBy = (factor: number) => {
    userAdjustedRef.current = true;
    setAnimateView(true);
    setView((current) => zoomAt(current, factor, sizeRef.current.width / 2, sizeRef.current.height / 2, SCALE_LIMITS));
  };

  const resolvedActive = activeId && nodeById.has(activeId) ? activeId : (nodeList[0]?.id ?? null);

  const focusNode = (id: string) => {
    setActiveId(id);
    Array.from(svgRef.current?.querySelectorAll<SVGGElement>('.fkc-diagram__node') ?? [])
      .find((element) => element.getAttribute('data-fkc-node') === id)
      ?.focus();
  };

  const onNodeKeyDown = (event: ReactKeyboardEvent<SVGGElement>, node: DiagramNode) => {
    const key = event.key;
    if (onNodeMove && event.altKey && !event.ctrlKey && !event.metaKey && key.startsWith('Arrow')) {
      event.preventDefault();
      const step = event.shiftKey ? MOVE_STEP_FAR : MOVE_STEP;
      const at = geometry.positions[node.id] ?? { x: 0, y: 0 };
      onNodeMove(
        node.id,
        at.x + (key === 'ArrowLeft' ? -step : key === 'ArrowRight' ? step : 0),
        at.y + (key === 'ArrowUp' ? -step : key === 'ArrowDown' ? step : 0)
      );
      return;
    }
    if (event.shiftKey && key.startsWith('Arrow')) {
      event.preventDefault();
      const dx = key === 'ArrowLeft' ? PAN_STEP : key === 'ArrowRight' ? -PAN_STEP : 0;
      const dy = key === 'ArrowUp' ? PAN_STEP : key === 'ArrowDown' ? -PAN_STEP : 0;
      userAdjustedRef.current = true;
      setAnimateView(false);
      setView((current) => pan(current, dx, dy));
      return;
    }
    if (key === '+' || key === '=') {
      event.preventDefault();
      zoomBy(ZOOM_STEP);
    } else if (key === '-' || key === '_') {
      event.preventDefault();
      zoomBy(1 / ZOOM_STEP);
    } else if (key === '0') {
      event.preventDefault();
      fit();
    } else if (key === 'Home' && nodeList.length > 0) {
      event.preventDefault();
      focusNode(nodeList[0]!.id);
    } else if (key === 'End' && nodeList.length > 0) {
      event.preventDefault();
      focusNode(nodeList[nodeList.length - 1]!.id);
    } else if (key === 'ArrowLeft' || key === 'ArrowRight' || key === 'ArrowUp' || key === 'ArrowDown') {
      event.preventDefault();
      const target = nearestInDirection(
        boxOf(node.id),
        nodeList.filter((other) => other.id !== node.id).map((other) => ({ id: other.id, box: boxOf(other.id) })),
        key
      );
      if (target) focusNode(target);
    } else if ((key === 'Enter' || key === ' ') && onSelect) {
      event.preventDefault();
      onSelect(node.id);
    }
  };

  // Dragging the background pans after a few pixels; a node keeps its own pointer events.
  const onPointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (event.button !== 0 || (event.target as Element).closest('.fkc-diagram__node, .fkc-diagram__toggle')) return;
    panRef.current = {
      pointerId: event.pointerId,
      lastX: event.clientX,
      lastY: event.clientY,
      startX: event.clientX,
      startY: event.clientY,
      moved: false
    };
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {
      /* pointer capture is a progressive enhancement */
    }
  };
  // Dragging a node (only with onNodeMove): the node follows the pointer after a few pixels, and the click that ends a drag is ignored.
  const onNodePointerDown = (event: ReactPointerEvent<SVGGElement>, node: DiagramNode) => {
    dragMovedRef.current = false;
    if (!onNodeMove || event.button !== 0 || (event.target as Element).closest('.fkc-diagram__toggle')) return;
    const at = geometry.positions[node.id] ?? { x: 0, y: 0 };
    nodeDragRef.current = {
      pointerId: event.pointerId,
      id: node.id,
      startX: event.clientX,
      startY: event.clientY,
      originX: at.x,
      originY: at.y,
      moved: false
    };
    // Do not capture on pointerdown: capture retargets the click and the node never
    // receives it, so a plain click could not select the node. Capture starts with
    // the drag, once the pointer has actually moved.
  };
  const onPointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    const nodeDrag = nodeDragRef.current;
    if (nodeDrag && nodeDrag.pointerId === event.pointerId) {
      if (!nodeDrag.moved && Math.hypot(event.clientX - nodeDrag.startX, event.clientY - nodeDrag.startY) < PAN_THRESHOLD) return;
      if (!nodeDrag.moved) {
        try {
          svgRef.current?.setPointerCapture?.(event.pointerId);
        } catch {
          /* pointer capture is a progressive enhancement */
        }
      }
      nodeDrag.moved = true;
      dragMovedRef.current = true;
      const scale = viewRef.current.k || 1;
      onNodeMove?.(
        nodeDrag.id,
        nodeDrag.originX + (event.clientX - nodeDrag.startX) / scale,
        nodeDrag.originY + (event.clientY - nodeDrag.startY) / scale
      );
      return;
    }
    const drag = panRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < PAN_THRESHOLD) return;
    drag.moved = true;
    const dx = event.clientX - drag.lastX;
    const dy = event.clientY - drag.lastY;
    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
    userAdjustedRef.current = true;
    setAnimateView(false);
    setView((current) => pan(current, dx, dy));
  };
  const endPan = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (nodeDragRef.current?.pointerId === event.pointerId) {
      nodeDragRef.current = null;
      try {
        event.currentTarget.releasePointerCapture?.(event.pointerId);
      } catch {
        /* pointer capture may not have been acquired */
      }
      return;
    }
    if (panRef.current?.pointerId !== event.pointerId) return;
    panRef.current = null;
    try {
      event.currentTarget.releasePointerCapture?.(event.pointerId);
    } catch {
      /* pointer capture may not have been acquired */
    }
  };

  const formats: DiagramExportFormat[] = exportProp === true ? ['svg', 'png', 'json'] : Array.isArray(exportProp) ? exportProp : [];
  const exportToolbar =
    Exporter && formats.length > 0 ? (
      <Exporter
        formats={formats}
        label={label}
        nodes={nodeList}
        edges={edgeList}
        positions={geometry.positions}
        svgRef={svgRef}
        texts={{
          export: textOf('export'),
          exportSvg: textOf('exportSvg'),
          exportPng: textOf('exportPng'),
          exportJson: textOf('exportJson')
        }}
      />
    ) : null;

  const rootClasses = ['fkc-diagram', className].filter(Boolean).join(' ');
  const rootStyle = { ...style, ['--fkc-diagram-height' as string]: `${Number.isFinite(height) ? Math.max(120, height) : 360}px` } as CSSProperties;

  if (nodeList.length === 0) {
    return (
      <figure {...rest} ref={ref} className={rootClasses} style={rootStyle} data-fkc-empty="">
        <p className="fkc-diagram__empty">{textOf('empty')}</p>
      </figure>
    );
  }

  const targetsOf = (id: string) =>
    edgeList
      .filter((edge) => edge.from === id && nodeById.has(edge.to))
      .map((edge) => nodeById.get(edge.to)!.label);

  const nameOf = (node: DiagramNode) =>
    [node.label, node.kindLabel, node.description, node.duration, node.badgeLabel ?? node.badge].filter(Boolean).join('. ');

  const bounds = geometry.bounds;
  const visible =
    size.width > 0 && size.height > 0
      ? (() => {
          const a = toWorld(view, 0, 0);
          const b = toWorld(view, size.width, size.height);
          return { x: a.x, y: a.y, width: b.x - a.x, height: b.y - a.y };
        })()
      : bounds;
  const miniScale = Math.min(MINIMAP_WIDTH / Math.max(1, bounds.width + 40), MINIMAP_HEIGHT / Math.max(1, bounds.height + 40));
  const miniBox = `${bounds.x - 20} ${bounds.y - 20} ${MINIMAP_WIDTH / miniScale} ${MINIMAP_HEIGHT / miniScale}`;

  return (
    <figure {...rest} ref={ref} className={rootClasses} style={rootStyle} data-fkc-direction={direction}>
      <span id={instructionsId} className="fkc-visually-hidden">
        {textOf('instructions')}
      </span>
      {exportToolbar}
      <div className="fkc-diagram__plot" ref={plotRef}>
        <svg
          ref={svgRef}
          className="fkc-diagram__svg"
          data-fkc-movable={onNodeMove ? '' : undefined}
          viewBox={`0 0 ${Math.max(1, size.width || 640)} ${Math.max(1, size.height || 360)}`}
          width="100%"
          height="100%"
          role="group"
          aria-label={label}
          aria-describedby={instructionsId}
          preserveAspectRatio="xMinYMin meet"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endPan}
          onPointerCancel={endPan}
        >
          <defs>
            <marker
              id={markerId}
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              markerUnits="userSpaceOnUse"
              orient="auto-start-reverse"
            >
              <path className="fkc-diagram__arrow" d="M 0 0 L 10 5 L 0 10 z" />
            </marker>
          </defs>
          <g
            className="fkc-diagram__view"
            transform={`translate(${round(view.x)} ${round(view.y)}) scale(${scaleOut(view.k)})`}
            data-fkc-view={`${round(view.x)} ${round(view.y)} ${scaleOut(view.k)}`}
            data-fkc-transition={animateView ? '' : undefined}
          >
            <g className="fkc-diagram__edges" aria-hidden="true">
              {geometry.edges.map((edge, index) => {
                const d =
                  extensions?.edgePath?.(edge, boxOf) ??
                  edge.points.map((point, i) => `${i === 0 ? 'M' : 'L'} ${pointText(point)}`).join(' ');
                const middle = edgeMiddle(edge.points);
                const chip = Math.max(18, (edge.label?.length ?? 0) * 6.2 + 8);
                return (
                  <g key={`${edge.from}-${edge.to}-${index}`}>
                    <path
                      className="fkc-diagram__edge"
                      data-fkc-state={edge.state}
                      d={d}
                      stroke={edge.color}
                      style={edge.color ? { stroke: edge.color } : undefined}
                      markerEnd={arrows && !edge.reversed ? `url(#${markerId})` : undefined}
                      markerStart={arrows && edge.reversed ? `url(#${markerId})` : undefined}
                    />
                    {edge.label ? (
                      <g>
                        <rect
                          className="fkc-diagram__edgelabel-bg"
                          x={round(middle.x - chip / 2)}
                          y={round(middle.y) - 18}
                          width={round(chip)}
                          height={16}
                          rx={3}
                        />
                        <text className="fkc-diagram__edgelabel" x={round(middle.x)} y={round(middle.y) - 6} textAnchor="middle">
                          {edge.label}
                        </text>
                      </g>
                    ) : null}
                  </g>
                );
              })}
            </g>
            {nodeList.map((node) => {
              const position = geometry.positions[node.id] ?? { x: 0, y: 0 };
              const isSelected = selected === node.id;
              const shape = node.shape ?? 'rect';
              const gateway = !!node.marker;
              const centered = node.align ? node.align === 'center' : shape !== 'rect' && shape !== 'subprocess';
              const topMark = !!node.glyph || !!node.marker || !!node.timer;
              const avatar = extensions?.avatar?.(node, nodeHeight) ?? null;
              const hasAvatar = !!avatar;
              // A badge shares the top line with the label, so reserve its width there;
              // the description/duration lines sit below it and keep the full width.
              const badgeWidth = node.badge ? Math.min(nodeWidth * 0.55, node.badge.length * 6.2 + 12) : 0;
              const textChars = gateway
                ? Math.max(12, Math.floor((nodeWidth - 16) / 7))
                : Math.max(
                    centered && shape === 'diamond' ? 6 : 8,
                    Math.floor(
                      (nodeWidth * (TEXT_SHARE[shape] ?? 1) -
                        (hasAvatar
                          ? avatar!.inset
                          : (node.glyph || node.icon) && !centered
                            ? 32
                            : 16)) /
                        7
                    )
                  );
              const maxChars = Math.max(8, textChars - Math.floor(badgeWidth / 7));
              const supporting = [node.description, node.duration].filter(Boolean) as string[];
              const secondary = !gateway && (node.badge || supporting.length > 0);
              const title = wrapText(node.label, maxChars, gateway || topMark || secondary ? 1 : 2);
              const labelY = gateway
                ? -6
                : !centered
                  ? hasAvatar
                    ? Math.round(nodeHeight / 2) - (supporting.length > 0 ? 6 : -5)
                    : 20
                  : topMark
                    ? 33
                    : secondary
                      ? 26
                      : title.length > 1
                        ? 24
                        : 32;
              const labelX = gateway ? nodeWidth / 2 + 16 : centered ? nodeWidth / 2 : hasAvatar ? avatar!.inset : node.icon ? 26 : 8;
              return (
                <g key={node.id}>
                  <g
                    className="fkc-diagram__node"
                    transform={`translate(${round(position.x)} ${round(position.y)})`}
                    data-fkc-node={node.id}
                    data-fkc-tone={node.tone ?? 'default'}
                    data-fkc-shape={node.shape && node.shape !== 'rect' ? node.shape : undefined}
                    data-fkc-outline={node.outline && node.outline !== 'thin' ? node.outline : undefined}
                    data-fkc-issue={node.issue}
                    data-fkc-selected={isSelected ? '' : undefined}
                    {...extensions?.nodeAttrs?.(node)}
                    role={onSelect ? 'button' : 'img'}
                    aria-label={nameOf(node)}
                    aria-pressed={onSelect ? isSelected : undefined}
                    tabIndex={node.id === resolvedActive ? 0 : -1}
                    onFocus={() => setActiveId(node.id)}
                    onClick={() => {
                      if (dragMovedRef.current) {
                        dragMovedRef.current = false;
                        return;
                      }
                      onSelect?.(node.id);
                    }}
                    onPointerDown={(event) => onNodePointerDown(event, node)}
                    onKeyDown={(event) => onNodeKeyDown(event, node)}
                  >
                    {renderShape(node.shape ?? 'rect', node.outline ?? 'thin', nodeWidth, nodeHeight)}
                    {avatar?.content}
                    {node.icon
                      ? extensions?.icon?.(node, labelY) ?? (
                          <g className="fkc-diagram__icon" data-fkc-icon={node.icon} transform="translate(6 5)">
                            <Icon name={node.icon} size="sm" />
                          </g>
                        )
                      : null}
                    {node.marker ? (
                      <g className="fkc-diagram__marker" data-fkc-marker={node.marker} transform={`translate(${nodeWidth / 2} ${nodeHeight / 2})`}>
                        <GatewayMark marker={node.marker} />
                      </g>
                    ) : node.timer ? (
                      <g
                        className="fkc-diagram__event"
                        data-fkc-event="timer"
                        data-fkc-icon="clock"
                        transform={`translate(${nodeWidth / 2 - 8} 8)`}
                      >
                        <Icon name="clock" size="sm" />
                      </g>
                    ) : node.glyph ? (
                      <text
                        className="fkc-diagram__glyph"
                        x={centered ? nodeWidth / 2 : nodeWidth - 8}
                        y={centered ? 17 : 20}
                        textAnchor={centered ? 'middle' : 'end'}
                      >
                        {node.glyph}
                      </text>
                    ) : null}
                    {title.map((line, index) => (
                      <text
                        key={index}
                        className="fkc-diagram__label"
                        x={labelX}
                        y={labelY + index * 16}
                        textAnchor={gateway ? 'start' : centered ? 'middle' : undefined}
                      >
                        {line}
                      </text>
                    ))}
                    {centered ? (
                      secondary ? (
                        <text
                          className={node.badge ? 'fkc-diagram__badge' : 'fkc-diagram__description'}
                          x={nodeWidth / 2}
                          y={topMark ? 47 : 44}
                          textAnchor="middle"
                        >
                          {node.badge ?? wrapText(node.description!, maxChars, 1)[0]}
                        </text>
                      ) : null
                    ) : (
                      <>
                        {node.description ? (
                          <text
                            className="fkc-diagram__description"
                            x={labelX}
                            y={hasAvatar ? Math.round(nodeHeight / 2) + 11 : labelY + 16}
                          >
                            {wrapText(node.description, textChars, 1)[0]}
                          </text>
                        ) : null}
                        {node.duration ? (
                          <text
                            className="fkc-diagram__duration"
                            x={labelX}
                            y={hasAvatar ? Math.round(nodeHeight / 2) + 25 : labelY + 30}
                          >
                            {node.duration}
                          </text>
                        ) : null}
                        {node.badge ? (
                          <text
                            className="fkc-diagram__badge"
                            x={nodeWidth - 8}
                            y={hasAvatar || node.status ? 14 : nodeHeight - 10}
                            textAnchor="end"
                          >
                            {node.badge}
                          </text>
                        ) : null}
                      </>
                    )}
                  </g>
                  {node.expandable
                    ? extensions?.toggle?.(
                        node,
                        { x: position.x, y: position.y, width: nodeWidth, height: nodeHeight },
                        fill(node.expanded ? textOf('collapse') : textOf('expand'), { label: node.label }),
                        onNodeToggle
                      )
                    : null}
                </g>
              );
            })}
          </g>
        </svg>
        {controls ? (
          <div className="fkc-diagram__controls" role="group" aria-label={textOf('controls')}>
            <button type="button" className="fkc-diagram__control" aria-label={textOf('zoomIn')} onClick={() => zoomBy(ZOOM_STEP)}>
              <span aria-hidden="true">
                <Icon name="plus" size="sm" />
              </span>
            </button>
            <button type="button" className="fkc-diagram__control" aria-label={textOf('zoomOut')} onClick={() => zoomBy(1 / ZOOM_STEP)}>
              <span aria-hidden="true">
                <Icon name="minus" size="sm" />
              </span>
            </button>
            <button type="button" className="fkc-diagram__control" aria-label={textOf('fit')} onClick={fit}>
              <span aria-hidden="true">
                <Icon name="maximize" size="sm" />
              </span>
            </button>
          </div>
        ) : null}
        {minimap ? (
          <svg className="fkc-diagram__minimap" viewBox={miniBox} aria-hidden="true">
            {nodeList.map((node) => {
              const box = boxOf(node.id);
              return <rect key={node.id} className="fkc-diagram__mininode" x={box.x} y={box.y} width={box.width} height={box.height} />;
            })}
            <rect className="fkc-diagram__miniview" x={visible.x} y={visible.y} width={Math.max(0, visible.width)} height={Math.max(0, visible.height)} />
          </svg>
        ) : null}
      </div>
      <div className="fkc-visually-hidden">
        {alternative ?? (
        <ul>
          {nodeList.map((node) => {
            const targets = targetsOf(node.id);
            return (
              <li key={node.id}>
                {[
                  node.label,
                  node.kindLabel,
                  node.description,
                  node.duration,
                  node.badgeLabel ?? node.badge,
                  targets.length > 0 ? fill(textOf('leadsTo'), { targets: targets.join(', ') }) : null
                ]
                  .filter(Boolean)
                  .join(', ')}
              </li>
            );
          })}
        </ul>
        )}
      </div>
    </figure>
  );
});

DiagramCore.displayName = 'Diagram';
