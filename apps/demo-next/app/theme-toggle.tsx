'use client';

import { useEffect, useState } from 'react';

type Mode = 'light' | 'dark';

/**
 * Theme toggle = local attribute write + cookie (file 02, section 4).
 * No navigation, no reload — SPA principle (ADR-0004, rule 4).
 */
export function ThemeToggle() {
  const [mode, setMode] = useState<Mode>('light');

  useEffect(() => {
    const current = document.documentElement.getAttribute('data-mode');
    setMode(current === 'dark' ? 'dark' : 'light');
  }, []);

  const toggle = () => {
    const next: Mode = mode === 'light' ? 'dark' : 'light';
    setMode(next);
    document.documentElement.setAttribute('data-mode', next);
    document.cookie = `fkc-mode=${next}; path=/; max-age=31536000; samesite=lax`;
  };

  return (
    <button type="button" className="demo-toggle" onClick={toggle} aria-pressed={mode === 'dark'}>
      {mode === 'dark' ? 'Dark mode' : 'Light mode'}
    </button>
  );
}
