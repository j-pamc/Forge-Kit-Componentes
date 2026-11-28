'use client';

import { Resizable } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
return (
        <Preview name={name}>
          <Resizable
            defaultValue={50}
            separatorLabel="Resize the example"
            start={<div className="site-preview__card">List</div>}
            end={<div className="site-preview__card">Detail</div>}
          />
        </Preview>
      );
}
