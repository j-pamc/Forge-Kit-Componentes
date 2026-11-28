'use client';

import { Avatar, AvatarGroup } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
  const content = text?.trim() ? text : undefined;
return (
        <Preview name={name}>
          <AvatarGroup>
            <Avatar name={content ?? 'Ada Lovelace'} status="online" size={size as never} />
            <Avatar name="Grace Hopper" status="busy" />
            <Avatar name="Alan Turing" />
          </AvatarGroup>
        </Preview>
      );
}
