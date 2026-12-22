'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Dialog } from './Dialog';

export interface ConfirmOptions {
  title?: string;
  message: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'neutral' | 'danger';
}

export type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

interface ConfirmContextValue {
  confirm: ConfirmFn;
}

const ConfirmContext = createContext<ConfirmContextValue | null>(null);

interface PendingConfirm {
  options: ConfirmOptions;
  resolve: (value: boolean) => void;
  settled: boolean;
}

/**
 * Hosts the confirm alert dialog for `useConfirm` (spec: spec/components/Dialog.md,
 * rules 3 and 9). The promise settles exactly once: confirm → true, cancel,
 * Escape or unmount → false. A call made while a prompt is open waits in a
 * first-in-first-out queue instead of replacing the open one.
 */
export function ConfirmProvider({ children }: { children?: ReactNode }) {
  const [pending, setPending] = useState<PendingConfirm | null>(null);
  const currentRef = useRef<PendingConfirm | null>(null);
  const queueRef = useRef<PendingConfirm[]>([]);

  const confirm: ConfirmFn = (options) =>
    new Promise<boolean>((resolve) => {
      const item: PendingConfirm = { options, resolve, settled: false };
      if (currentRef.current) queueRef.current.push(item);
      else {
        currentRef.current = item;
        setPending(item);
      }
    });

  const settle = (value: boolean) => {
    const item = currentRef.current;
    if (!item || item.settled) return;
    item.settled = true;
    currentRef.current = null;
    item.resolve(value);
    setPending(null);
  };

  // Show the next queued call only after the closed dialog has left the screen,
  // so the trailing onOpenChange(false) of the settled one cannot cancel it.
  useEffect(() => {
    if (pending !== null || currentRef.current !== null) return;
    const next = queueRef.current.shift();
    if (!next) return;
    currentRef.current = next;
    setPending(next);
  }, [pending]);

  // Unmount answers every caller: a promise that never settles would hang the flow.
  useEffect(
    () => () => {
      const open = currentRef.current;
      const queued = queueRef.current;
      currentRef.current = null;
      queueRef.current = [];
      for (const item of open ? [open, ...queued] : queued) {
        if (item.settled) continue;
        item.settled = true;
        item.resolve(false);
      }
    },
    []
  );

  return (
    <ConfirmContext.Provider value={{ confirm }}>
      {children}
      <Dialog
        role="alertdialog"
        size="sm"
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open) settle(false);
        }}
        title={pending?.options.title}
        message={pending?.options.message ?? ''}
        confirmLabel={pending?.options.confirmLabel}
        cancelLabel={pending?.options.cancelLabel}
        tone={pending?.options.tone ?? 'danger'}
        onConfirm={() => settle(true)}
        onCancel={() => settle(false)}
      />
    </ConfirmContext.Provider>
  );
}

ConfirmProvider.displayName = 'ConfirmProvider';

/** Promise-based confirmation (spec rule 9). Needs a ConfirmProvider: the error is logged when it is
 *  called without one, not when the hook runs, so components that only confirm some actions stay quiet. */
export function useConfirm(): ConfirmFn {
  const context = useContext(ConfirmContext);
  if (context) return context.confirm;
  return () => {
    if (process.env.NODE_ENV !== 'production') {
      console.error('[ForgeKC] useConfirm requires a ConfirmProvider.');
    }
    return Promise.resolve(false);
  };
}
