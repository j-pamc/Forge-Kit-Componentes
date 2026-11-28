'use client';

import type { ReactNode } from 'react';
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

/** The surface every live preview is drawn on. */
export function Preview({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className={`site-preview site-preview--${name.toLowerCase()}`}>
      <div className="site-preview__surface">{children}</div>
    </div>
  );
}
