import { isChoiceKind, isEndKind, isStartKind, isStepKind, kindsOf, type FlowModel } from './model';

export type FlowIssueCode =
  | 'duplicate-id'
  | 'unknown-kind'
  | 'unknown-endpoint'
  | 'no-start'
  | 'no-end'
  | 'start-incoming'
  | 'end-outgoing'
  | 'dead-end'
  | 'orphan'
  | 'unreachable'
  | 'decision-branches'
  | 'branch-unlabelled'
  | 'self-loop'
  | 'empty-label';

export interface FlowIssue {
  code: FlowIssueCode;
  severity: 'error' | 'warning';
  nodeId?: string;
  edgeId?: string;
  /** Values for the message: an id or a kind. */
  params?: { id?: string; kind?: string };
}

const ERRORS: ReadonlySet<FlowIssueCode> = new Set(['duplicate-id', 'unknown-kind', 'unknown-endpoint', 'no-start']);

/** Checks a model and lists the problems, errors first, then in the order of the rules (spec: spec/components/Flowchart.md, section 5). */
export function validateFlow(model: FlowModel): FlowIssue[] {
  const issues: FlowIssue[] = [];
  const add = (code: FlowIssueCode, extra: Omit<FlowIssue, 'code' | 'severity'> = {}) =>
    issues.push({ code, severity: ERRORS.has(code) ? 'error' : 'warning', ...extra });

  const seenNodes = new Set<string>();
  for (const node of model.nodes) {
    if (seenNodes.has(node.id)) add('duplicate-id', { nodeId: node.id, params: { id: node.id } });
    seenNodes.add(node.id);
  }
  const seenEdges = new Set<string>();
  for (const edge of model.edges) {
    if (seenEdges.has(edge.id)) add('duplicate-id', { edgeId: edge.id, params: { id: edge.id } });
    seenEdges.add(edge.id);
  }

  const known = new Set(kindsOf(model.notation));
  for (const node of model.nodes) {
    if (!known.has(node.kind)) add('unknown-kind', { nodeId: node.id, params: { kind: String(node.kind) } });
  }

  const byId = new Map(model.nodes.map((node) => [node.id, node]));
  const valid = model.edges.filter((edge) => {
    let ok = true;
    for (const end of [edge.from, edge.to]) {
      if (!byId.has(end)) {
        add('unknown-endpoint', { edgeId: edge.id, params: { id: end } });
        ok = false;
      }
    }
    return ok;
  });

  const incoming = new Map<string, number>();
  const outgoing = new Map<string, typeof valid>();
  for (const edge of valid) {
    incoming.set(edge.to, (incoming.get(edge.to) ?? 0) + 1);
    outgoing.set(edge.from, [...(outgoing.get(edge.from) ?? []), edge]);
  }

  if (!model.nodes.some((node) => isStartKind(node.kind))) add('no-start');
  if (!model.nodes.some((node) => isEndKind(node.kind))) add('no-end');

  for (const edge of valid) {
    if (edge.from === edge.to) add('self-loop', { nodeId: edge.from, edgeId: edge.id });
    if (isStartKind(byId.get(edge.to)!.kind)) add('start-incoming', { nodeId: edge.to, edgeId: edge.id });
    if (isEndKind(byId.get(edge.from)!.kind)) add('end-outgoing', { nodeId: edge.from, edgeId: edge.id });
  }

  const orphans = new Set<string>();
  for (const node of model.nodes) {
    const out = outgoing.get(node.id) ?? [];
    const inc = incoming.get(node.id) ?? 0;
    if (out.length === 0 && inc === 0) {
      orphans.add(node.id);
      add('orphan', { nodeId: node.id });
    } else if (out.length === 0 && !isEndKind(node.kind)) {
      add('dead-end', { nodeId: node.id });
    }
  }

  const starts = model.nodes.filter((node) => isStartKind(node.kind));
  if (starts.length > 0) {
    const reached = new Set<string>(starts.map((node) => node.id));
    const queue = starts.map((node) => node.id);
    while (queue.length > 0) {
      const current = queue.shift()!;
      for (const edge of outgoing.get(current) ?? []) {
        if (!reached.has(edge.to)) {
          reached.add(edge.to);
          queue.push(edge.to);
        }
      }
    }
    for (const node of model.nodes) {
      if (!reached.has(node.id) && !orphans.has(node.id)) add('unreachable', { nodeId: node.id });
    }
  }

  for (const node of model.nodes) {
    const out = outgoing.get(node.id) ?? [];
    if (isChoiceKind(node.kind)) {
      if (out.length < 2) add('decision-branches', { nodeId: node.id });
      else {
        for (const edge of out) {
          if (!edge.label?.trim() && !edge.condition?.trim()) add('branch-unlabelled', { nodeId: node.id, edgeId: edge.id });
        }
      }
    }
    if (isStepKind(node.kind) && node.label.trim() === '') add('empty-label', { nodeId: node.id, params: { id: node.id } });
  }

  return [...issues.filter((issue) => issue.severity === 'error'), ...issues.filter((issue) => issue.severity === 'warning')];
}
