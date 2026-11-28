'use client';

import { createElement } from 'react';
import type { ComponentType } from 'react';
import { ErrorBoundary, Text } from '@forgekc/react';
import type { ExampleArgs } from '@/lib/example-code';
import { Scrollspy } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';

const Component = Scrollspy as unknown as ComponentType<ExampleArgs>;

export default function ScrollspyPreview({ name, fallback }: PreviewProps) {
  if (!fallback) {
    return (
      <Preview name={name}>
        <Text color="muted">No preview for this component yet.</Text>
      </Preview>
    );
  }
  return (
    <Preview name={name}>
      <ErrorBoundary>{createElement(Component, fallback)}</ErrorBoundary>
    </Preview>
  );
}
