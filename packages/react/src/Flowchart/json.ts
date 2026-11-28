import { normalizeFlow, type FlowModel, type FlowParseResult } from './model';

/** Reads a document in the JSON format. It never throws: a document that cannot be read has no model and a list of errors. */
export function parseFlowJson(text: string): FlowParseResult {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { model: null, errors: [{ code: 'invalid-json' }], warnings: [] };
  }
  return normalizeFlow(value);
}

/** Writes a model in a stable form (fixed key order, two spaces), so reading it back gives the same model. */
export function serializeFlowJson(model: FlowModel): string {
  const ordered = {
    version: model.version,
    notation: model.notation,
    ...(model.name !== undefined ? { name: model.name } : {}),
    nodes: model.nodes.map((node) => ({
      id: node.id,
      kind: node.kind,
      label: node.label,
      ...(node.description !== undefined ? { description: node.description } : {}),
      ...(node.x !== undefined ? { x: node.x } : {}),
      ...(node.y !== undefined ? { y: node.y } : {}),
      ...(node.timer ? { timer: true } : {})
    })),
    edges: model.edges.map((edge) => ({
      id: edge.id,
      from: edge.from,
      to: edge.to,
      ...(edge.label !== undefined ? { label: edge.label } : {}),
      ...(edge.condition !== undefined ? { condition: edge.condition } : {})
    }))
  };
  return JSON.stringify(ordered, null, 2);
}
