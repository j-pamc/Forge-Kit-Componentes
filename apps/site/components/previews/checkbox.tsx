'use client';

import { useState } from 'react';
import { Checkbox } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';

function ControlledCheckbox({ label = 'Send notifications' }: { label?: string }) {
  const [checked, setChecked] = useState(true);
  return <Checkbox label={label} checked={checked} onChange={setChecked} />;
}

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
  const content = text?.trim() ? text : undefined;
return (
        <Preview name={name}>
          <ControlledCheckbox label={content ?? 'Send notifications'} />
        </Preview>
      );
}
