'use client';

import { useState } from 'react';
import { Select } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';
import { options } from './data/options';

function ControlledSelect({ label = 'Priority', size }: { label?: string; size?: string }) {
  const [value, setValue] = useState('medium');
  return (
    <Select
      label={label}
      size={size as never}
      value={value}
      onChange={(next) => setValue(next ?? '')}
      options={options}
    />
  );
}

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
  const content = text?.trim() ? text : undefined;
return (
        <Preview name={name}>
          <ControlledSelect label={content ?? 'Priority'} size={size} />
        </Preview>
      );
}
