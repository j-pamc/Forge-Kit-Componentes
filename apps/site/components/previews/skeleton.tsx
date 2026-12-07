'use client';

import { Skeleton } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
return (
        <Preview name={name}>
          <Skeleton preset="text" />
          <Skeleton preset="card" lines={0} />
        </Preview>
      );
}
