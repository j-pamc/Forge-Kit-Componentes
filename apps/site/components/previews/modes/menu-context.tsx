'use client';

import { useState } from 'react';
import { Button, ContextMenu } from '@forgekc/react';
import { Preview, type ModePreviewProps } from '../shell';
import { menuItems } from '../data/menus';

function ContextMenuDemo() {
  const [open, setOpen] = useState(false);
  return (
    <ContextMenu items={menuItems} open={open} onOpenChange={setOpen}>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Open context menu
      </Button>
    </ContextMenu>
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
