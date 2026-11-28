'use client';

import { useState } from 'react';
import { RadioGroup } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';
import { options } from './data/options';

function ControlledRadioGroup() {
  const [value, setValue] = useState('basic');
  return (
    <RadioGroup
      label="Plan"
      value={value}
      onChange={setValue}
      options={[
        { value: 'basic', label: 'Basic' },
        { value: 'pro', label: 'Pro' }
      ]}
    />
  );
}

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
return (
        <Preview name={name}>
          <ControlledRadioGroup />
        </Preview>
      );
}
