'use client';

import { Heading } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
  const content = text?.trim() ? text : undefined;
return (
        <Preview name={name}>
          <Heading level={2} size={(size as never) ?? 'lg'}>
            {content ?? 'Sprint overview'}
          </Heading>
        </Preview>
      );
}
