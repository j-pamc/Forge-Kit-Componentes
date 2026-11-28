'use client';

import { Link } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
  const content = text?.trim() ? text : undefined;
return (
        <Preview name={name}>
          <Link href="/workspace">{content ?? 'Open the workspace'}</Link>
        </Preview>
      );
}
