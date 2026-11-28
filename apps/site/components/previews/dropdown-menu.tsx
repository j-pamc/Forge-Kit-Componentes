'use client';

import { Button, DropdownMenu } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';
import { menuItems } from './data/menus';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
return (
        <Preview name={name}>
          <DropdownMenu items={menuItems} trigger={<Button>Actions</Button>} />
        </Preview>
      );
}
