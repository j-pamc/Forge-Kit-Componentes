'use client';

import { Breadcrumb } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
return (
        <Preview name={name}>
          <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Workspace', href: '/workspace' }, { label: 'Tasks' }]} />
        </Preview>
      );
}
