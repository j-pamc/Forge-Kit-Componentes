'use client';

import { createElement, useState } from 'react';
import { Button, ErrorBoundary, Text } from '@forgekc/react';
import { useLazyComponent } from '@/lib/component-loaders';
import { Preview, type ModePreviewProps } from '../shell';

export default function ModeModule(props: ModePreviewProps) {
  const { component, mode, args } = props;
const [open, setOpen] = useState(false);

  const Component = useLazyComponent(component);
  if (!Component || !args) {
    return <Text color="muted">No live example for this mode yet.</Text>;
  }

  if (component === 'Dialog') {
    return (
      <Preview name="dialog-mode">
        <Button variant="outline" onClick={() => setOpen(true)}>
          Open {mode.title.toLowerCase()}
        </Button>
        {createElement(Component, { ...args, open, onOpenChange: setOpen })}
      </Preview>
    );
  }

  if (component === 'Skeleton' && args['preset'] === 'table-row') {
    return (
      <Preview name="skeleton-table-row">
        <table>
          <tbody>{createElement(Component, args)}</tbody>
        </table>
      </Preview>
    );
  }

  return (
    <Preview name={`${component}-mode`}>
      <ErrorBoundary>{createElement(Component, args)}</ErrorBoundary>
    </Preview>
  );
}
