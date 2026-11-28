'use client';

import { forwardRef } from 'react';
import { DiagramCore, type DiagramExtensions, type DiagramProps } from './Diagram/core';
import { avatar, nodeAttrs, toggle } from './Diagram/nodes';
import { edgePath } from './Diagram/paths';
import { treeLayout } from './Diagram/tree';

export type {
  DiagramDirection,
  DiagramEdge,
  DiagramEdgeState,
  DiagramExportFormat,
  DiagramLayout,
  DiagramMarker,
  DiagramNode,
  DiagramOutline,
  DiagramProps,
  DiagramShape,
  DiagramTexts,
  DiagramTone
} from './Diagram/core';

/** The public Diagram: the core plus the features only the diagram family uses (the flow editor imports the core alone). */
const EXTENSIONS: DiagramExtensions = { tree: treeLayout, edgePath, avatar, toggle, nodeAttrs };

export const Diagram = forwardRef<HTMLElement, DiagramProps>(function Diagram(props, ref) {
  return <DiagramCore {...props} extensions={EXTENSIONS} ref={ref} />;
});

Diagram.displayName = 'Diagram';
