'use client';

import { forwardRef, useMemo, useState } from 'react';
import { messagesFor } from '@forgekc/core';
import { useForgeKC } from './context';
import { DiagramCore, type DiagramEdge, type DiagramExtensions, type DiagramNode, type DiagramProps, type DiagramTone } from './Diagram/core';
import { toggle } from './Diagram/nodes';
import { statusIcon } from './Pipeline/status';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import { colorStyle } from './color-props';

export type PipelineStatus = 'pending' | 'running' | 'success' | 'failed' | 'skipped';
export type PipelineDensity = 'compact' | 'detailed';

export interface PipelineStage {
  id: string;
  label: string;
  status?: PipelineStatus;
  description?: string;
  duration?: string;
  dependsOn?: string[];
  /** Stages of the same group share a lane and can be collapsed together. */
  group?: string;
  startedAt?: string | number | Date;
  endedAt?: string | number | Date;
  /** Running time in milliseconds. */
  elapsed?: number;
  /** Fraction complete of a running stage, from 0 to 1. */
  progress?: number;
  logUrl?: string;
}

type PipelinePartsProps = PartsProps<'root'>;

export interface PipelineProps
  extends Omit<
    DiagramProps,
    'nodes' | 'edges' | 'label' | 'layout' | 'direction' | 'arrows' | 'selected' | 'onNodeToggle' | 'alternative' | 'onNodeMove'
  >,
    PipelinePartsProps {
  stages: PipelineStage[];
  label?: string;
  onSelect?: (id: string) => void;
  /** Called with the stage id when a stage is clicked (also fires `onSelect`). */
  onStageClick?: (id: string) => void;
  /** Compact shows only the status; detailed also shows start and elapsed time (default detailed). */
  density?: PipelineDensity;
  defaultCollapsed?: string[];
  onRetry?: (id: string) => void;
  onOpenLog?: (id: string, logUrl?: string) => void;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

const DEFAULT_TEXTS = messagesFor('pipeline');
const STATUSES: PipelineStatus[] = ['pending', 'running', 'success', 'failed', 'skipped'];
const TONES: Record<PipelineStatus, DiagramTone> = { pending: 'default', running: 'info', success: 'success', failed: 'danger', skipped: 'warning' };
const ICONS: Record<PipelineStatus, string> = { pending: 'clock', running: 'ring', success: 'check-circle', failed: 'x-circle', skipped: 'arrow-right' };
const fill = (s: string, values: Record<string, string>) => s.replace(/\{(\w+)\}/g, (m, k: string) => values[k] ?? m);
/** Times are read from the ISO string or UTC timestamp, so they never shift with the reader's locale. */
const timeOf = (value?: string | number | Date) => {
  if (value === undefined) return undefined;
  return typeof value === 'string' ? value.slice(11, 16) || value : new Date(value).toISOString().slice(11, 16);
};
const elapsedOf = (ms?: number) =>
  ms === undefined ? undefined : `${Math.floor(ms / 60000)}m ${Math.round((ms % 60000) / 1000)}s`;
/** The layout recomputes positions, so onNodeMove is never forwarded to the engine. */
type Internal = PipelineProps & { onNodeMove?: unknown };

/** Stages left to right with the state of each (spec: spec/components/Pipeline.md). */
export const Pipeline = forwardRef<HTMLDivElement, PipelineProps>(function Pipeline(
  inputProps,
  ref
) {
  const props = useDefaults('Pipeline', inputProps);
  const part = useParts<'root'>('pipeline', props);
  const {
    stages,
    label,
    onSelect,
    onStageClick,
    density = 'detailed',
    defaultCollapsed,
    onRetry,
    onOpenLog,
    height,
    controls,
    minimap,
    export: exportProp,
    exportable,
    texts: diagramTextsProp,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip: _tooltip,
    onNodeMove: _unused,
    color: _color,
    background: _background,
    ...rest
  } = props as Internal;
  const { texts: ctxTexts } = useForgeKC();
  const text = (key: keyof typeof DEFAULT_TEXTS) => ctxTexts?.[`pipeline.${key}`] ?? DEFAULT_TEXTS[key];
  const [collapsed, setCollapsed] = useState<string[]>(defaultCollapsed ?? []);
  const [actionStage, setActionStage] = useState<string | null>(null);
  const list = Array.isArray(stages) ? stages : [];
  const byId = useMemo(() => new Map(list.map((stage) => [stage.id, stage])), [list]);
  const hidden = (stage: PipelineStage) => !!stage.group && collapsed.includes(stage.group);
  const proxy = (id: string) => {
    const stage = byId.get(id);
    return stage && hidden(stage) ? `group:${stage.group}` : id;
  };

  const { nodes, edges } = useMemo(() => {
    const stageNodes: DiagramNode[] = list
      .filter((stage) => !hidden(stage))
      .map((stage) => {
        const status = stage.status ?? 'pending';
        const start = density === 'compact' ? undefined : timeOf(stage.startedAt);
        return {
          id: stage.id,
          label: stage.label,
          description: [start, stage.description].filter(Boolean).join(' · ') || undefined,
          duration: [timeOf(stage.endedAt), elapsedOf(stage.elapsed), stage.duration].filter(Boolean).join(' · ') || undefined,
          status,
          icon: ICONS[status] as string,
          badge:
            stage.progress === undefined
              ? text(status)
              : `${text(status)} · ${fill(text('progress'), { value: String(Math.round(stage.progress * 100)) })}`,
          tone: TONES[status],
          progress: stage.progress
        };
      });
    const groupNodes: DiagramNode[] = [...new Set(list.filter(hidden).map((stage) => stage.group!))].map((group) => {
      const members = list.filter((stage) => stage.group === group);
      const status: PipelineStatus = members.some((stage) => stage.status === 'failed')
        ? 'failed'
        : members.some((stage) => stage.status === 'running')
          ? 'running'
          : 'success';
      return {
        id: `group:${group}`,
        label: group,
        status,
        icon: ICONS[status] as string,
        badge: fill(text('group'), { count: String(members.length) }),
        tone: TONES[status],
        group,
        expandable: true
      };
    });
    const used = new Set<string>();
    const edgeList: DiagramEdge[] = [];
    for (const stage of list) {
      for (const dependency of stage.dependsOn ?? []) {
        if (!byId.has(dependency)) continue;
        const from = proxy(dependency);
        const to = proxy(stage.id);
        if (from === to || used.has(`${from}>${to}`)) continue;
        used.add(`${from}>${to}`);
        edgeList.push({ from, to });
      }
    }
    return { nodes: [...stageNodes, ...groupNodes], edges: edgeList };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list, byId, collapsed, density, ctxTexts]);

  const extensions: DiagramExtensions = {
    nodeAttrs: (node) => ({ 'data-fkc-status': node.status }),
    toggle,
    icon: (node, labelY) => (
      <>
        {statusIcon(node, labelY)}
        {node.progress !== undefined ? (
          <g
            className="fkc-pipeline__progress"
            role="progressbar"
            aria-label={text('progress')}
            aria-valuenow={Math.round(node.progress * 100)}
            transform="translate(8 46)"
          >
            <rect className="fkc-pipeline__progress-track" width={144} height={4} rx={2} />
            <rect className="fkc-pipeline__progress-fill" width={Math.max(0, Math.min(144, node.progress * 144))} height={4} rx={2} />
          </g>
        ) : null}
      </>
    )
  };

  const root = part('root', { style: colorStyle('pipeline', props.color, props.background) });

  return (
    <div
      {...rest}
      ref={ref}
      className={root.className}
      style={root.style}
      data-fkc-density={density}
    >
      <ul className="fkc-pipeline__legend" aria-label={text('legend')}>
        {STATUSES.map((status) => (
          <li key={status} data-fkc-status={status}>
            {text(status)}
          </li>
        ))}
      </ul>
      {actionStage ? (
        <div className="fkc-pipeline__menu" role="menu" aria-label={text('actions')}>
          <button type="button" role="menuitem" onClick={() => { onRetry?.(actionStage); setActionStage(null); }}>
            {text('retry')}
          </button>
          <button type="button" role="menuitem" onClick={() => { onOpenLog?.(actionStage, byId.get(actionStage)?.logUrl); setActionStage(null); }}>
            {text('openLog')}
          </button>
        </div>
      ) : null}
      <DiagramCore
        label={label ?? text('label')}
        nodes={nodes}
        edges={edges}
        layout="layered"
        direction="right"
        arrows
        fitKey="pipeline"
        height={height}
        controls={controls}
        minimap={minimap}
        export={exportProp}
        exportable={exportable}
        texts={diagramTextsProp}
        extensions={extensions}
        onSelect={
          onSelect || onStageClick || onRetry || onOpenLog
            ? (id) => {
                onSelect?.(id);
                onStageClick?.(id);
                setActionStage(id);
              }
            : undefined
        }
        onNodeToggle={(id) => {
          if (!id.startsWith('group:')) return;
          const group = id.slice(6);
          setCollapsed(collapsed.includes(group) ? collapsed.filter((item) => item !== group) : [...collapsed, group]);
        }}
      />
    </div>
  );
});

Pipeline.displayName = 'Pipeline';
