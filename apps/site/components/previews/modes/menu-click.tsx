'use client';

import { Button, DropdownMenu } from '@forgekc/react';
import { Preview, type ModePreviewProps } from '../shell';
import { menuItems } from '../data/menus';

export default function ModeModule(props: ModePreviewProps) {
  const { component, mode, args } = props;
return (
        <Preview name="menu-mode">
          <DropdownMenu items={menuItems} trigger={<Button>Actions</Button>} />
        </Preview>
      );
}
