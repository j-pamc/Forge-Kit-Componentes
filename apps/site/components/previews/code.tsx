'use client';

import { Code, Text } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
  const content = text?.trim() ? text : undefined;
return (
        <Preview name={name}>
          <Text>
            Build with <Code>{content ?? 'pnpm build'}</Code> before publishing.
          </Text>
        </Preview>
      );
}
