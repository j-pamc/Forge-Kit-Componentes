'use client';

import { Kbd, Text } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
return (
        <Preview name={name}>
          <Text as="span">
            Press <Kbd keys={['Mod', 'K']} />
          </Text>
        </Preview>
      );
}
