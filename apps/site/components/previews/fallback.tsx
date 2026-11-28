'use client';

import { createElement } from 'react';
import { ErrorBoundary, Text } from '@forgekc/react';
import { useLazyComponent } from '@/lib/component-loaders';
import type { ExampleArgs } from '@/lib/example-code';
import { Preview, type PreviewProps } from './shell';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
  const Component = useLazyComponent(name);
  if (Component && fallback) {
    return (
      <Preview name={name}>
        <ErrorBoundary>{createElement(Component, fallback)}</ErrorBoundary>
      </Preview>
    );
  }
  return (
    <Preview name={name}>
      <Text color="muted">No preview for this component yet.</Text>
    </Preview>
  );
}
