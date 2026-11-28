'use client';

import { Badge } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
  const content = text?.trim() ? text : undefined;
return (
        <Preview name={name}>
          <Badge variant={(variant as never) ?? 'success'} size={size as never}>
            {content ?? 'Done'}
          </Badge>
        </Preview>
      );
}
