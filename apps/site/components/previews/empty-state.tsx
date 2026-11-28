'use client';

import { EmptyState } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
return (
        <Preview name={name}>
          <EmptyState variant="no-results" description="No tasks match the current filters." />
        </Preview>
      );
}
