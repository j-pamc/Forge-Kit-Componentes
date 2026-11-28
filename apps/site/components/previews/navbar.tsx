'use client';

import { Button, Navbar } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';
import { navItems } from './data/navigation';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
return (
        <Preview name={name}>
          <Navbar brand="Apollo" items={navItems} actions={<Button size="sm">Sign in</Button>} />
        </Preview>
      );
}
