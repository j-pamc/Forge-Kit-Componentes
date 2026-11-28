'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { Button, Icon } from '@forgekc/react';
import type { Locale } from '@/lib/locale-utils';

export interface SearchCopy {
  label: string;
  placeholder: string;
  empty: string;
  pages: string;
}

/**
 * The palette and its index are a separate chunk. Nothing about search is
 * imported by the first load: the button and the Mod+K listener are all that
 * ships in the shared chrome.
 */
const SearchDialog = dynamic(() => import('./search-dialog'), { ssr: false });

export function SiteSearch({ locale, copy }: { locale: Locale; copy: SearchCopy }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <>
      <Button
        className="site-nav-search"
        variant="ghost"
        size="sm"
        iconOnly
        aria-label={copy.label}
        onClick={() => setOpen(true)}
        icon={<Icon name="search" size="sm" />}
      />
      {open ? (
        <SearchDialog locale={locale} copy={copy} open={open} onOpenChange={setOpen} />
      ) : null}
    </>
  );
}
