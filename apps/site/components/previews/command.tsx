'use client';

import { useState } from 'react';
import { Command, Text } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';

function CommandDemo() {
  const [message, setMessage] = useState('Nothing run yet.');
  const run = (text: string) => () => setMessage(text);
  return (
    <>
      <Command
        label="Commands"
        placeholder="Type a command"
        commands={[
          { id: 'new', label: 'New project', group: 'Project', onSelect: run('Ran: New project') },
          { id: 'open', label: 'Open project', group: 'Project', onSelect: run('Ran: Open project') },
          { id: 'theme', label: 'Switch theme', group: 'View', keywords: ['dark', 'light'], onSelect: run('Ran: Switch theme') }
        ]}
      />
      <Text color="muted">Press Ctrl+K (Cmd+K on a Mac) to open it. {message}</Text>
    </>
  );
}

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
return (
        <Preview name={name}>
          <CommandDemo />
        </Preview>
      );
}
