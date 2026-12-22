'use client';

import { createElement } from 'react';
import type { ComponentType } from 'react';
import { ErrorBoundary } from '@forgekc/react';
import type { ExampleArgs } from '@/lib/example-code';
import { FlowEditorView } from '@forgekc/react/flow-editor';
import { Preview, type ModePreviewProps } from '../shell';

export default function ModeModule(props: ModePreviewProps) {
  const { component, mode, args } = props;
  // `editable` belongs to Flow; the editor entry is already the editing surface.
  const { editable: _editable, ...editorArgs } = (args ?? {}) as Record<string, unknown>;
return (
        <Preview name="flow-editor">
          <ErrorBoundary>
            {createElement(FlowEditorView as unknown as ComponentType<ExampleArgs>, editorArgs)}
          </ErrorBoundary>
        </Preview>
      );
}
