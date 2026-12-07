'use client';

import { useState } from 'react';
import { Button, Menu } from '@forgekc/react';
import { Preview, type ModePreviewProps } from '../shell';
import { menuItems } from '../data/menus';

function ContextMenuDemo() {
  const [open, setOpen] = useState(false);
  return (
    <Menu trigger="contextmenu" items={menuItems} open={open} onOpenChange={setOpen}>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Open context menu
      </Button>
    </Menu>
  );
}

export default function ModeModule(props: ModePreviewProps) {
  const { component, mode, args } = props;
return (
        <Preview name="menu-context">
          <ContextMenuDemo />
        </Preview>
      );
}
