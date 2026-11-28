'use client';

import { forwardRef } from 'react';
import { Flow, type FlowProps } from './Flow';
import type { FlowViewProps } from './Flowchart/FlowView';
import type { FlowModel } from './Flowchart/model';

export interface BpmnProps extends Omit<FlowViewProps, 'model' | 'errors' | 'warnings' | 'label'> {
  /** The model to draw (notation bpmn); wins over `xml` and `json`. */
  model?: FlowModel;
  /** A BPMN 2.0 document, read in the browser after mounting (use `model` to render on the server); only the documented subset of elements is read. */
  xml?: string;
  /** A document in the JSON format of the Flowchart model. */
  json?: string;
  /** Accessible name of the process. */
  label?: string;
}

/** @deprecated Use <Flow …/> (spec/components/Flow.md). */
export const Bpmn = forwardRef<HTMLDivElement, BpmnProps>(function Bpmn({ model, xml, json, label, ...rest }, ref) {
  return (
    <Flow
      {...(rest as unknown as FlowProps)}
      ref={ref}
      value={model}
      source={model ? undefined : xml ?? json}
      label={label}
      notation="bpmn"
      labelNamespace="bpmn"
    />
  );
});

Bpmn.displayName = 'Bpmn';
