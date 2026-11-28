'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button, Navbar } from '@forgekc/react';
import { ThemeToggle } from './theme-toggle';

const ITEMS = [
  { id: 'home', label: 'Home', href: '/' },
  { id: 'components', label: 'Components', href: '/showcase' },
  { id: 'workspace', label: 'Workspace', href: '/workspace' },
  { id: 'about', label: 'About', href: '/about' }
];

/** Client wrapper so Next Link and usePathname never cross the server boundary. */
export function DemoNavbar() {
  const pathname = usePathname();

  return (
    <Navbar
      brand="ForgeKC"
      linkComponent={Link}
      items={ITEMS.map((item) => ({ ...item, current: pathname === item.href }))}
      actions={
        <>
          <ThemeToggle />
          <Button asChild>
            <Link href="/login">Sign in</Link>
          </Button>
        </>
      }
    />
  );
}
