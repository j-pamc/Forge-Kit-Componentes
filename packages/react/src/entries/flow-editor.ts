/**
 * Entry @forgekc/react/flow-editor (ADR-0006): the editor of flow models and the pure operations it is built on. It has its own
 * entry because it brings Input and Select with it, which the read-only diagrams in @forgekc/react/diagrams do not need.
 */
export { FlowEditor } from '../FlowEditor';
export type { FlowEditorProps } from '../FlowEditor';
export { FlowEditorView } from '../Flow/editor';
export type { FlowEditorViewProps } from '../Flow/editor';
export { addNode, connect, createHistory, moveNode, placeNodes, removeEdge, removeNode, setEdge, setNode } from '../Flowchart/edit';
export type { AddNodeOptions, EdgePatch, History, NodePatch } from '../Flowchart/edit';
export type { FlowKind, FlowModel, FlowNode, FlowEdge, FlowNotation } from '../Flowchart/model';
