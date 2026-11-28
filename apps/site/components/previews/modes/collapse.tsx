'use client';

import { Collapse } from '@forgekc/react';
import { Preview, type ModePreviewProps } from '../shell';

export default function ModeModule(props: ModePreviewProps) {
  const { component, mode, args } = props;
return (
        <Preview name="collapse">
          <Collapse trigger="Advanced settings">Extra information appears here.</Collapse>
        </Preview>
      );
}
