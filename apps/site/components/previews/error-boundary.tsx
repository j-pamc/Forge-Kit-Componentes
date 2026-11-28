'use client';

import { ErrorBoundaryDemo } from '../error-boundary-demo';
import { Preview, type PreviewProps } from './shell';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
return (
        <Preview name={name}>
          <ErrorBoundaryDemo />
        </Preview>
      );
}
