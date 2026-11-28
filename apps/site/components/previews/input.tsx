'use client';

import { Input } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
  const content = text?.trim() ? text : undefined;
return (
        <Preview name={name}>
          <Input
            label={content ?? 'Email'}
            type="email"
            placeholder="ada@example.com"
            size={size as never}
          />
        </Preview>
      );
}
