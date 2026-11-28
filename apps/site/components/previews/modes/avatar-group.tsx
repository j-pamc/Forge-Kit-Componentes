'use client';

import { Avatar, AvatarGroup } from '@forgekc/react';
import { Preview, type ModePreviewProps } from '../shell';

export default function ModeModule(props: ModePreviewProps) {
  const { component, mode, args } = props;
return (
        <Preview name="avatar-group">
          <AvatarGroup>
            <Avatar name="Ada Lovelace" status="online" />
            <Avatar name="Grace Hopper" status="busy" />
            <Avatar name="Alan Turing" />
          </AvatarGroup>
        </Preview>
      );
}
