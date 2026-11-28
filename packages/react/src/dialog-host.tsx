'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Dialog, type DialogProps } from './Dialog';

export interface DialogApi {
  /** Closes this dialog; the open() promise resolves with `result` (undefined on dismissal). */
  close: (result?: unknown) => void;
}

export interface DialogOpenOptions {
  title?: string;
  size?: DialogProps['size'];
  dirty?: boolean;
  scrollBehavior?: DialogProps['scrollBehavior'];
  /** Body: a node, or a function receiving `close` so the content can settle the promise. */
  content: ReactNode | ((api: DialogApi) => ReactNode);
  footer?: ReactNode | ((api: DialogApi) => ReactNode);
}

export interface DialogController {
  /** Opens a dialog on top of the stack and resolves once it closes (dialog.open, A12). */
  open: <T = unknown>(options: DialogOpenOptions) => Promise<T | undefined>;
}

interface Entry {
  id: number;
  options: DialogOpenOptions;
  resolve: (value: unknown) => void;
  /** Element focused when the dialog was requested; focus returns there when the entry is removed. */
  opener: HTMLElement | null;
}

const DialogContext = createContext<DialogController | null>(null);

/** Hosts the dialogs opened imperatively with `useDialog().open(...)`. */
export function DialogProvider({ children }: { children?: ReactNode }) {
  const [stack, setStack] = useState<Entry[]>([]);

  const stackRef = useRef<Entry[]>([]);
  stackRef.current = stack;

  const settle = useCallback((id: number, value?: unknown) => {
    // Side effects stay out of the state updater (React may replay it).
    const entry = stackRef.current.find((item) => item.id === id);
    if (!entry) return;
    stackRef.current = stackRef.current.filter((item) => item.id !== id);
    setStack(stackRef.current);
    entry.resolve(value);
    const opener = entry.opener;
    if (opener?.isConnected) queueMicrotask(() => opener.focus());
  }, []);

  // Unmounting the provider settles the dialogs that are still open, so no await hangs.
  useEffect(
    () => () => {
      for (const entry of stackRef.current) entry.resolve(undefined);
    },
    []
  );

  const controller = useMemo<DialogController>(() => {
    let next = 0;
    return {
      open: <T,>(options: DialogOpenOptions) =>
        new Promise<T | undefined>((resolve) => {
          next += 1;
          const id = next;
          const active = document.activeElement;
          const opener = active instanceof HTMLElement && active !== document.body ? active : null;
          setStack((current) => [...current, { id, options, opener, resolve: resolve as (value: unknown) => void }]);
        })
    };
  }, []);

  return (
    <DialogContext.Provider value={controller}>
      {children}
      {stack.map((entry) => {
        const api: DialogApi = { close: (result) => settle(entry.id, result) };
        const { content, footer, ...props } = entry.options;
        return (
          <Dialog
            key={entry.id}
            open
            onOpenChange={(open) => {
              if (!open) settle(entry.id);
            }}
            footer={typeof footer === 'function' ? footer(api) : footer}
            {...props}
          >
            {typeof content === 'function' ? content(api) : content}
          </Dialog>
        );
      })}
    </DialogContext.Provider>
  );
}

DialogProvider.displayName = 'DialogProvider';

/** `const dialog = useDialog(); await dialog.open({ ... })`. Needs a DialogProvider. */
export function useDialog(): DialogController {
  const context = useContext(DialogContext);
  if (!context) {
    if (process.env.NODE_ENV !== 'production') {
      console.error('[ForgeKC] useDialog requires a DialogProvider.');
    }
    return { open: () => Promise.resolve(undefined) };
  }
  return context;
}
