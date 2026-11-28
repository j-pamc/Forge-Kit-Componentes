'use client';

import { useEffect, useState } from 'react';
import { Button, Icon } from '@forgekc/react';
import type { Locale } from '@/lib/locale-utils';
import { useSiteChrome } from '@/lib/site-chrome-context';

type Mode = 'light' | 'dark';

/** Theme toggle = local attribute + cookie, no navigation (ADR-0004). */
export function ThemeToggle({ locale }: { locale: Locale }) {
  const t = useSiteChrome().t.theme;
  const [mode, setMode] = useState<Mode>('light');

  useEffect(() => {
    setMode(document.documentElement.getAttribute('data-mode') === 'dark' ? 'dark' : 'light');
  }, []);

  const toggle = () => {
    const next: Mode = mode === 'light' ? 'dark' : 'light';
    setMode(next);
    document.documentElement.setAttribute('data-mode', next);
    document.cookie = `fkc-mode=${next}; path=/; max-age=31536000; samesite=lax`;
  };

  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={toggle}
      aria-pressed={mode === 'dark'}
      icon={<Icon name={mode === 'dark' ? 'sun' : 'moon'} size="sm" />}
    >
      {mode === 'dark' ? t.dark : t.light}
    </Button>
  );
}
