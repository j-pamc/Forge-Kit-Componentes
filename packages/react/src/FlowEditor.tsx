'use client';

import { forwardRef } from 'react';
import { FlowEditorView, type FlowEditorViewProps } from './Flow/editor';

export type FlowEditorProps = FlowEditorViewProps & {
  /** Accepted so `<Flow editable …/>` props can be passed unchanged; the editor is always editable. */
  editable?: boolean;
};

/** @deprecated Use <Flow …/> with `editable` (spec/components/Flow.md). */
// Rendered directly: the wrapper does not need the read-only Flow/BPMN parser, and pulling it in would grow this entry.
export const FlowEditor = forwardRef<HTMLDivElement, FlowEditorProps>(function FlowEditor(
  { className, editable: _editable, ...rest },
  ref
) {
  return <FlowEditorView {...rest} ref={ref} className={['fkc-flow', className].filter(Boolean).join(' ')} />;
});

FlowEditor.displayName = 'FlowEditor';
