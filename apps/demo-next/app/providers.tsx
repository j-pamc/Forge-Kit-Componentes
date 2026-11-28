'use client';

import { useState, type ReactNode } from 'react';
import {
  ConfirmProvider,
  ForgeKCProvider,
  ToastProvider,
  type Mode
} from '@forgekc/react';

const CONFIG = { shortcuts: { profile: 'minimal' } };

function initialMode(): Mode {
  if (typeof document === 'undefined') return 'system';
  return document.documentElement.getAttribute('data-mode') === 'dark' ? 'dark' : 'light';
}

export function DemoProviders({ children }: { children: ReactNode }) {
  const [mode] = useState<Mode>(initialMode);

  return (
    <ForgeKCProvider mode={mode} config={CONFIG}>
      <ToastProvider>
        <ConfirmProvider>{children}</ConfirmProvider>
      </ToastProvider>
    </ForgeKCProvider>
  );
}
