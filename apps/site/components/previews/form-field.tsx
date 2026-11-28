'use client';

import { FormField, Input } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
return (
        <Preview name={name}>
          <FormField label="Project name" hint="Shown in the workspace list">
            <Input placeholder="Apollo" />
          </FormField>
        </Preview>
      );
}
