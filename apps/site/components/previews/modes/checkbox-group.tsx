'use client';

import { useState } from 'react';
import { CheckboxGroup } from '@forgekc/react';
import { Preview, type ModePreviewProps } from '../shell';
import { options } from '../data/options';

function ControlledCheckboxGroup() {
  const [values, setValues] = useState(['email']);
  return (
    <CheckboxGroup
      label="Channels"
      value={values}
      onChange={setValues}
      options={[
        { value: 'email', label: 'Email' },
        { value: 'push', label: 'Push' }
      ]}
    />
  );
}

export default function ModeModule(props: ModePreviewProps) {
  const { component, mode, args } = props;
return (
        <Preview name="checkbox-group">
          <ControlledCheckboxGroup />
        </Preview>
      );
}
