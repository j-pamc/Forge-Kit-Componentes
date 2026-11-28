import type { ReactNode } from 'react';
import '@forgekc/styles'; // layers + tokens + reset (single bundle, T2.3/T2.10)
import './globals.css';
import { ThemeScript } from '@forgekc/react';
import { DemoProviders } from './providers';
import { DemoShell } from './shell';

export const metadata = {
  title: 'ForgeKC — Apollo workspace',
  description: 'Plan, track and ship the Apollo release from one workspace.'
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body>
        <DemoProviders>
          <DemoShell>{children}</DemoShell>
        </DemoProviders>
      </body>
    </html>
  );
}
