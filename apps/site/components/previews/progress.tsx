'use client';

import { Progress } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
  const content = text?.trim() ? text : undefined;
return (
        <Preview name={name}>
          <Progress
            value={68}
            showValue
            label={content ?? 'Sprint progress'}
            variant={variant as never}
          />
        </Preview>
      );
}
