'use client';

import { Button, Menu } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';
import { menuItems } from './data/menus';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
return (
        <Preview name={name}>
          <Menu items={menuItems} trigger={<Button>Actions</Button>} />
        </Preview>
      );
}
