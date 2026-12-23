'use client';

import type { MouseEvent, ReactNode } from 'react';
import type { ExampleArgs } from '@/lib/example-code';
import type { ComponentMode } from '@/lib/component-modes';

export interface PreviewProps {
  name: string;
  variant?: string;
  size?: string;
  text?: string;
  /** The first example of the component (from its stories), drawn when there is no hand-made preview. */
  fallback?: ExampleArgs;
}

export interface ModePreviewProps {
  component: string;
  mode: ComponentMode;
  args?: ExampleArgs;
}

/** Example links point at pages of an imaginary app: following one would leave the docs for a 404. */
function keepExampleLinks(event: MouseEvent) {
  const href = (event.target as Element).closest?.('a[href]')?.getAttribute('href');
  if (href?.startsWith('/')) event.preventDefault();
}

/** The surface every live preview is drawn on. */
export function Preview({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className={`site-preview site-preview--${name.toLowerCase()}`} onClickCapture={keepExampleLinks}>
      <div className="site-preview__surface">{children}</div>
    </div>
  );
}
