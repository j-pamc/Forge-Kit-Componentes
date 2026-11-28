'use client';

import { CloseButton } from '@forgekc/react';
import { Preview, type ModePreviewProps } from '../shell';

export default function ModeModule(props: ModePreviewProps) {
  const { component, mode, args } = props;
return (
        <Preview name="close-button">
          <CloseButton label="Close" />
        </Preview>
      );
}
