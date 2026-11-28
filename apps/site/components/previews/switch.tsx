'use client';

import { useState } from 'react';
import { Switch } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';

function ControlledSwitch({ label = 'Notifications' }: { label?: string }) {
  const [checked, setChecked] = useState(true);
  return <Switch label={label} checked={checked} onChange={setChecked} />;
}

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
  const content = text?.trim() ? text : undefined;
return (
        <Preview name={name}>
          <ControlledSwitch label={content ?? 'Notifications'} />
        </Preview>
      );
}
