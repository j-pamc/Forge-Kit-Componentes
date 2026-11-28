'use client';

import { Alert } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
  const content = text?.trim() ? text : undefined;
return (
        <Preview name={name}>
          <Alert
            variant={(variant as never) ?? 'info'}
            title={content ?? 'Draft'}
            description="Changes are stored until you submit."
          />
        </Preview>
      );
}
