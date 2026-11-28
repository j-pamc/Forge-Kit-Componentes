'use client';

import { Button, Popover, Text } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
return (
        <Preview name={name}>
          <Popover title="Members" trigger={<Button>Members</Button>}>
            <Text>Ada Lovelace and Grace Hopper.</Text>
          </Popover>
        </Preview>
      );
}
