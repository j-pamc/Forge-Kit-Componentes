'use client';

import { Skeleton, SkeletonCard } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
return (
        <Preview name={name}>
          <Skeleton variant="text" />
          <SkeletonCard lines={2} />
        </Preview>
      );
}
