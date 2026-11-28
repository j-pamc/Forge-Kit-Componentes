'use client';

import { Button, ToastProvider, useToast } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';

function ToastExampleInner() {
  const toast = useToast();
  return <Button onClick={() => toast.success('Project saved')}>Show toast</Button>;
}

function ToastExample() {
  return (
    <ToastProvider>
      <ToastExampleInner />
    </ToastProvider>
  );
}

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
return (
        <Preview name={name}>
          <ToastExample />
        </Preview>
      );
}
