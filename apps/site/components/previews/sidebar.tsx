'use client';

import { Sidebar } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';
import { sidebarItems } from './data/navigation';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
return (
        <Preview name={name}>
          <Sidebar title="Apollo" items={sidebarItems} footer="Internal workspace" />
        </Preview>
      );
}
