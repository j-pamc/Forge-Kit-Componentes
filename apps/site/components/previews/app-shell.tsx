'use client';

import { AppShell, Heading, Navbar, Sidebar } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';
import { navItems, sidebarItems } from './data/navigation';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
return (
        <Preview name={name}>
          <AppShell
            header={<Navbar brand="Apollo" items={navItems} />}
            sidebar={<Sidebar title="Apollo" items={sidebarItems} />}
          >
            <Heading level={1} size="md">
              Overview
            </Heading>
          </AppShell>
        </Preview>
      );
}
