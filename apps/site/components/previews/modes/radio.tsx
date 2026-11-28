'use client';

import { useState } from 'react';
import { Radio } from '@forgekc/react';
import { Preview, type ModePreviewProps } from '../shell';

function ControlledRadio() {
  const [checked, setChecked] = useState(false);
  return <Radio name="plan" value="pro" label="Pro" checked={checked} onChange={setChecked} />;
}

export default function ModeModule(props: ModePreviewProps) {
  const { component, mode, args } = props;
return (
        <Preview name="radio">
          <ControlledRadio />
        </Preview>
      );
}
