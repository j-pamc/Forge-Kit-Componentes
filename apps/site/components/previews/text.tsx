'use client';

import { Text } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
  const content = text?.trim() ? text : undefined;
return (
        <Preview name={name}>
          <Text size={(size as never) ?? 'md'}>{content ?? 'Body copy with the default size.'}</Text>
        </Preview>
      );
}
