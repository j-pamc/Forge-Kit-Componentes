'use client';

import { useState } from 'react';
import { Button, Dialog, Text } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';

function DialogExample() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open dialog</Button>
      <Dialog open={open} onOpenChange={setOpen} title="Edit project">
        <Text>Change the project name and save.</Text>
      </Dialog>
    </>
  );
}

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
return (
        <Preview name={name}>
          <DialogExample />
        </Preview>
      );
}
