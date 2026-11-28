'use client';

import { Toggler } from '@forgekc/react';
import { Preview, type ModePreviewProps } from '../shell';

export default function ModeModule(props: ModePreviewProps) {
  const { component, mode, args } = props;
return (
        <Preview name="toggler">
          <Toggler>Bold</Toggler>
        </Preview>
      );
}
