'use client';

import { useState } from 'react';
import { Button, ShortcutPanel } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';

function ShortcutPanelDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Show keyboard shortcuts
      </Button>
      <ShortcutPanel open={open} onOpenChange={setOpen} />
    </>
  );
}

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
return (
        <Preview name={name}>
          <ShortcutPanelDemo />
        </Preview>
      );
}
