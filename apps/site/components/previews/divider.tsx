'use client';

import { Divider, Text } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
return (
        <Preview name={name}>
          <Text>Above</Text>
          <Divider label="or" />
          <Text>Below</Text>
        </Preview>
      );
}
