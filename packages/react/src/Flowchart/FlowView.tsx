'use client';

import { forwardRef, useEffect, useId, useMemo, useRef } from 'react';
import { messagesFor } from '@forgekc/core';
import { useForgeKC } from '../context';
import {
  DiagramCore as Diagram,
  type DiagramEdge,
  type DiagramMarker,
  type DiagramNode,
  type DiagramProps,
  type DiagramShape,
  type DiagramOutline,
  type DiagramTone
} from '../Diagram/core';
import type { FlowExecution, FlowExecutionState, FlowModel, FlowNode, FlowParseError, FlowParseWarning } from './model';
import { fill, pascal } from './text';
import { validateFlow, type FlowIssue } from './validate';

export interface FlowViewProps extends Omit<DiagramProps, 'nodes' | 'edges' | 'label' | 'layout' | 'arrows' | 'alternative' | 'onSelect' | 'selected' | 'onNodeToggle'> {
  /** The model to draw; null when the source could not be read. */
  model: FlowModel | null;
  /** Errors from reading the source; when there are any, they replace the diagram. */
  errors?: FlowParseError[];
  /** Things the reader left out. */
  warnings?: FlowParseWarning[];
  /** Accessible name of the diagram. */
  label: string;
  /** State of a run, drawn on the nodes and the lines. */
  execution?: FlowExecution;
  /** Checks the model and shows the problems (default true). */
  validate?: boolean;
  /** Called with the node id when a node is activated. */
  onSelect?: (id: string) => void;
  /** Id of the selected node. */
  selected?: string;
  /** Called with the issues when the list changes. */
  onIssues?: (issues: FlowIssue[]) => void;
}

/** Internal props of FlowView: the editor draws the nodes where the model puts them. */
interface FlowViewInternalProps extends FlowViewProps {
  manual?: boolean;
}

const TEXTS = messagesFor('flowchart');
type FlowTexts = typeof TEXTS;

const SHAPES: Record<string, { shape?: DiagramShape; align?: 'center'; outline?: DiagramOutline; icon?: string; marker?: DiagramMarker }> = {
  start: { shape: 'pill' },
  end: { shape: 'pill', outline: 'thick' },
  process: { align: 'center' },
  decision: { shape: 'diamond' },
  io: { shape: 'parallelogram' },
  subprocess: { shape: 'subprocess', align: 'center' },
  connector: { shape: 'ellipse' },
  startEvent: { shape: 'ellipse' },
  endEvent: { shape: 'ellipse', outline: 'thick' },
  intermediateEvent: { shape: 'ellipse', outline: 'double' },
  task: {},
  userTask: { icon: 'user' },
  serviceTask: { icon: 'gear' },
  scriptTask: { icon: 'script' },
  sendTask: { icon: 'envelope' },
  receiveTask: { icon: 'envelope-open' },
  exclusiveGateway: { shape: 'diamond', marker: 'exclusive' },
  parallelGateway: { shape: 'diamond', marker: 'parallel' },
  inclusiveGateway: { shape: 'diamond', marker: 'inclusive' }
};

const TONES: Record<FlowExecutionState, DiagramTone> = { pending: 'default', active: 'info', done: 'success', failed: 'danger' };

/** Shared by Flowchart and Bpmn: maps a model to Diagram nodes and edges and shows the problems (spec: spec/components/Flowchart.md). */
export const FlowView = forwardRef<HTMLDivElement, FlowViewInternalProps>(function FlowView(
  {
    model,
    errors = [],
    warnings = [],
    label,
    execution,
    validate = true,
    onSelect,
    selected,
    defaultSelected,
    onIssues,
    manual = false,
    className,
    style,
    direction,
    nodeWidth,
    nodeHeight,
    onNodeMove,
    fitKey,
    controls,
    minimap,
    export: exportProp,
    exportable,
    height,
    texts,
    ...rest
  },
  ref
) {
  const { texts: ctxTexts } = useForgeKC();
  const reactId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const rootRef = useRef<HTMLDivElement | null>(null);
  const text = (key: keyof FlowTexts) => ctxTexts?.[`flowchart.${key}`] ?? TEXTS[key];

  const issues = useMemo(() => (model && validate ? validateFlow(model) : []), [model, validate]);
  const issueKey = issues.map((issue) => `${issue.code}|${issue.nodeId ?? ''}|${issue.edgeId ?? ''}`).join(';');
  const onIssuesRef = useRef(onIssues);
  onIssuesRef.current = onIssues;
  useEffect(() => {
    onIssuesRef.current?.(issues);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- issueKey stands for the issues: an equal list is not reported twice
  }, [issueKey]);

  const labelOf = (id: string | undefined) => model?.nodes.find((node) => node.id === id)?.label || id || '';

  const { nodes, edges } = useMemo(() => {
    if (!model) return { nodes: [] as DiagramNode[], edges: [] as DiagramEdge[] };
    const worst = new Map<string, 'error' | 'warning'>();
    for (const issue of issues) {
      if (!issue.nodeId) continue;
      if (issue.severity === 'error' || !worst.has(issue.nodeId)) worst.set(issue.nodeId, issue.severity);
    }
    const seen = new Set<string>();
    const nodeList: DiagramNode[] = [];
    for (const node of model.nodes as FlowNode[]) {
      if (seen.has(node.id)) continue;
      seen.add(node.id);
      const state = execution?.nodes?.[node.id];
      const issue = worst.get(node.id);
      const kindKey = `kind${pascal(String(node.kind))}` as keyof FlowTexts;
      const badge = [state ? text(state) : undefined, issue ? text(issue === 'error' ? 'severityError' : 'severityWarning') : undefined]
        .filter(Boolean)
        .join(' · ');
      nodeList.push({
        id: node.id,
        label: node.label,
        description: node.description,
        kindLabel: ctxTexts?.[`flowchart.${kindKey}`] ?? TEXTS[kindKey] ?? String(node.kind),
        badge: badge || undefined,
        tone: state ? TONES[state] : 'default',
        issue,
        timer: node.timer || node.kind === 'intermediateEvent' || undefined,
        ...(manual ? { x: node.x, y: node.y } : {}),
        ...(SHAPES[String(node.kind)] ?? {})
      });
    }
    const edgeList: DiagramEdge[] = model.edges
      .filter((edge) => seen.has(edge.from) && seen.has(edge.to))
      .map((edge) => ({ from: edge.from, to: edge.to, label: edge.label || edge.condition, state: execution?.edges?.[edge.id] }));
    return { nodes: nodeList, edges: edgeList };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- text only reads ctxTexts; worst comes from issues
  }, [model, issues, execution, ctxTexts, manual]);

  const focusNode = (id: string) => rootRef.current?.querySelector<SVGGElement>(`[data-fkc-node="${CSS.escape(id)}"]`)?.focus();

  const errorCount = issues.filter((issue) => issue.severity === 'error').length;
  const warningCount = issues.length - errorCount + warnings.length;
  const summary = errorCount + warningCount === 0 ? text('issuesNone') : fill(text('issuesSummary'), { errors: String(errorCount), warnings: String(warningCount) });

  const messageOf = (issue: FlowIssue) => {
    const key = `issue${pascal(issue.code)}` as keyof FlowTexts;
    return fill(ctxTexts?.[`flowchart.${key}`] ?? TEXTS[key], {
      label: labelOf(issue.nodeId),
      id: issue.params?.id,
      kind: issue.params?.kind
    });
  };

  const errorMessage = (error: FlowParseError) => {
    const keys: Record<FlowParseError['code'], keyof FlowTexts> = {
      'invalid-json': 'errorInvalidJson',
      shape: 'errorShape',
      version: 'errorVersion',
      'xml-invalid': 'errorXmlInvalid',
      'xml-root': 'errorXmlRoot',
      'xml-no-process': 'errorXmlNoProcess',
      'no-source': 'errorNoSource'
    };
    return fill(text(keys[error.code]), { path: error.path || '/', version: error.detail });
  };

  const setRefs = (element: HTMLDivElement | null) => {
    rootRef.current = element;
    if (typeof ref === 'function') ref(element);
    else if (ref) ref.current = element;
  };

  const panelId = `fkc-flowchart-issues-${reactId}`;
  const failed = errors.length > 0 || !model;
  // A tall flowchart at the default 360px clips the first and last nodes once the
  // readable-scale floor is reached. Grow with the model, but keep a sane cap.
  const diagramHeight = height ?? Math.max(360, Math.min(760, 160 + nodes.length * 72));

  return (
    <div
      {...rest}
      ref={setRefs}
      className={['fkc-flowchart', className].filter(Boolean).join(' ')}
      style={style}
      data-fkc-notation={model?.notation}
    >
      {failed ? (
        <div className="fkc-flowchart__errors" role="alert">
          <p className="fkc-flowchart__title">{text('errorsTitle')}</p>
          <ul>
            {errors.map((error, index) => (
              <li key={index}>{errorMessage(error)}</li>
            ))}
          </ul>
        </div>
      ) : (
        <Diagram
          label={label}
          nodes={nodes}
          edges={edges}
          layout={manual ? 'manual' : 'layered'}
          arrows
          selected={selected}
          defaultSelected={defaultSelected}
          onSelect={onSelect}
          direction={direction}
          nodeWidth={nodeWidth}
          nodeHeight={nodeHeight}
          onNodeMove={onNodeMove}
          fitKey={fitKey}
          controls={controls}
          minimap={minimap}
          export={exportProp}
          exportable={exportable}
          height={diagramHeight}
          texts={texts}
        />
      )}
      {!failed && validate ? (
        <>
          <p className="fkc-visually-hidden" role="status">
            {summary}
          </p>
          {issues.length + warnings.length > 0 ? (
            <section className="fkc-flowchart__issues" aria-labelledby={panelId}>
              <p id={panelId} className="fkc-flowchart__title">
                {text('issuesTitle')}: {summary}
              </p>
              <ul>
                {issues.map((issue, index) => (
                  <li key={`${issue.code}-${index}`} data-fkc-severity={issue.severity}>
                    <span className="fkc-flowchart__severity">{text(issue.severity === 'error' ? 'severityError' : 'severityWarning')}</span>{' '}
                    {issue.nodeId ? (
                      <button type="button" className="fkc-flowchart__issue" onClick={() => focusNode(issue.nodeId!)}>
                        {messageOf(issue)}
                      </button>
                    ) : (
                      messageOf(issue)
                    )}
                  </li>
                ))}
                {warnings.map((warning, index) => (
                  <li key={`w-${index}`} data-fkc-severity="warning">
                    <span className="fkc-flowchart__severity">{text('severityWarning')}</span> {fill(text('issueUnsupported'), { name: warning.name })}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      ) : null}
    </div>
  );
});

FlowView.displayName = 'FlowView';
