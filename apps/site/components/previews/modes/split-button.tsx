'use client';

import { SplitButton } from '@forgekc/react';
import { Preview, type ModePreviewProps } from '../shell';

export default function ModeModule(props: ModePreviewProps) {
  const { component, mode, args } = props;
return (
        <Preview name="split-button">
          <SplitButton
            label="Save"
            menuLabel="More save options"
            items={[
              { id: 'draft', label: 'Save as draft', onSelect: () => {} },
              { id: 'copy', label: 'Save a copy', onSelect: () => {} }
            ]}
          />
        </Preview>
      );
}
