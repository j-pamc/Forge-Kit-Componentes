'use client';

import { forwardRef } from 'react';
import { Flow, type FlowProps } from './Flow';
import type { FlowViewProps } from './Flowchart/FlowView';
import type { FlowModel } from './Flowchart/model';

export interface FlowchartProps extends Omit<FlowViewProps, 'model' | 'errors' | 'warnings' | 'label'> {
  /** The model to draw; wins over `json`. */
  model?: FlowModel;
  /** A document in the JSON format of the Flowchart model. */
  json?: string;
  /** Accessible name of the flowchart. */
  label?: string;
}

/** @deprecated Use <Flow …/> (spec/components/Flow.md). */
export const Flowchart = forwardRef<HTMLDivElement, FlowchartProps>(function Flowchart({ model, json, label, ...rest }, ref) {
  return (
    <Flow
      {...(rest as unknown as FlowProps)}
      ref={ref}
      value={model}
      source={json}
      label={label}
      notation={model?.notation}
      labelNamespace="flowchart"
    />
  );
});

Flowchart.displayName = 'Flowchart';
