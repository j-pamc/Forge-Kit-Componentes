'use client';

import { Button } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
  const content = text?.trim() ? text : undefined;
return (
        <Preview name={name}>
          <Button variant={(variant as never) ?? 'primary'} size={size as never}>
            {content ?? 'Save changes'}
          </Button>
        </Preview>
      );
}
