/**
 * Short-hands for the diagram tests. The OrgChart, MindMap, Flowchart, Bpmn and FlowEditor wrappers
 * were removed; the tests keep their call shapes by mapping them onto Hierarchy, Flow and the editor view.
 */
import { forwardRef } from 'react';
import { Flow, Hierarchy, type FlowModel, type HierarchyNode, type HierarchyProps } from '../src/entries/diagrams';
import { FlowEditorView, type FlowEditorViewProps } from '../src/entries/flow-editor';

export const OrgChart = ({ root, ...rest }: Omit<HierarchyProps, 'value'> & { root: HierarchyNode }) => (
  <Hierarchy {...rest} value={root} />
);

export const MindMap = ({ root, ...rest }: Omit<HierarchyProps, 'value' | 'layout'> & { root: HierarchyNode }) => (
  <Hierarchy {...rest} value={root} layout="mind" />
);

type FlowAny = Record<string, unknown>;
type FlowchartShimProps = FlowAny & { model?: FlowModel; json?: string };
type BpmnShimProps = FlowAny & { model?: FlowModel; xml?: string; json?: string };

export const Flowchart = forwardRef<HTMLDivElement, FlowchartShimProps>(function Flowchart(
  { model, json, ...rest }: FlowchartShimProps,
  ref
) {
  return <Flow {...(rest as FlowAny)} ref={ref} value={model} source={json} notation={model?.notation} />;
});

export const Bpmn = forwardRef<HTMLDivElement, BpmnShimProps>(function Bpmn(
  { model, xml, json, ...rest }: BpmnShimProps,
  ref
) {
  return <Flow {...(rest as FlowAny)} ref={ref} value={model} source={model ? undefined : (xml ?? json)} notation="bpmn" />;
});

export const FlowEditor = forwardRef<HTMLDivElement, FlowEditorViewProps>(function FlowEditor({ className, ...rest }, ref) {
  return <FlowEditorView {...rest} ref={ref} className={['fkc-flow', className].filter(Boolean).join(' ')} />;
});
