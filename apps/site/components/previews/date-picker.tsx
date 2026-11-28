'use client';

import { useState } from 'react';
import { DatePicker } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';

function ControlledDatePicker() {
  const [value, setValue] = useState<string | null>(null);
  return <DatePicker label="Due date" value={value} onChange={setValue} />;
}

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
return (
        <Preview name={name}>
          <ControlledDatePicker />
        </Preview>
      );
}
