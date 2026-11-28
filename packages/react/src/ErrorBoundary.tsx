'use client';

import { Component, useEffect, useRef, type ErrorInfo, type ReactNode } from 'react';
import { Button } from './Button';
import { useForgeKC } from './context';
import { messagesFor } from '@forgekc/core';
import { useDefaults, useParts, type PartsProps } from './shared/contract';

export type ErrorBoundaryPart = 'content' | 'title' | 'actions' | 'action';

export interface ErrorBoundaryTexts {
  title?: string;
  retry?: string;
  reload?: string;
}

export interface ErrorBoundaryProps extends PartsProps<ErrorBoundaryPart> {
  children?: ReactNode;
  /** Node as-is, or a function that receives the error and a reset. */
  fallback?: ReactNode | ((error: Error, reset: () => void) => ReactNode);
  /** Called with the error and React error info when a child throws. */
  onError?: (error: Error, info: ErrorInfo) => void;
  /** Called after the user retries, before the children render again. */
  onReset?: () => void;
  /** Replaces the default `window.location.reload()` action. */
  reload?: () => void;
  /** Overrides for the default fallback texts. */
  texts?: ErrorBoundaryTexts;
  /** Shallow change while errored → reset (spec rule 5). */
  resetKeys?: unknown[];
}

interface ErrorBoundaryState {
  error: Error | null;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('error');

function DefaultFallback({
  reset,
  reload,
  customization
}: {
  reset: () => void;
  reload: () => void;
  customization: ErrorBoundaryProps;
}) {
  // A class component cannot call hooks, so the fallback (a function component) resolves the
  // provider defaults and the parts for the whole boundary.
  const props = useDefaults('ErrorBoundary', customization);
  const part = useParts<ErrorBoundaryPart>('error-boundary', props);
  const { texts, unstyled } = props;
  const { texts: ctxTexts } = useForgeKC();
  const title = texts?.title ?? ctxTexts?.['error.title'] ?? DEFAULT_TEXTS.title;
  const retry = texts?.retry ?? ctxTexts?.['error.retry'] ?? DEFAULT_TEXTS.retry;
  const reloadText = texts?.reload ?? ctxTexts?.['error.reload'] ?? DEFAULT_TEXTS.reload;
  // The focused element was unmounted by the failure: move focus to the message so keyboard users start here.
  const contentRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const active = document.activeElement;
    if (!active || active === document.body) contentRef.current?.focus({ preventScroll: true });
  }, []);
  const root = part('root');
  const content = part('content');
  const titlePart = part('title');
  const actions = part('actions');
  const action = part('action');

  return (
    <div className={root.className} style={root.style} data-fkc-state="error" role="alert">
      <div className={content.className} style={content.style} ref={contentRef} tabIndex={-1}>
        <p className={titlePart.className} style={titlePart.style}>{title}</p>
        <div className={actions.className} style={actions.style}>
          <Button
            variant="secondary"
            className={action.className}
            style={action.style}
            unstyled={unstyled}
            data-fkc-action="retry"
            onClick={reset}
          >
            {retry}
          </Button>
          <Button
            variant="primary"
            className={action.className}
            style={action.style}
            unstyled={unstyled}
            data-fkc-action="reload"
            onClick={reload}
          >
            {reloadText}
          </Button>
        </div>
      </div>
    </div>
  );
}

const sameKeys = (a: unknown[] | undefined, b: unknown[] | undefined): boolean => {
  if (a === b) return true;
  if (!a || !b || a.length !== b.length) return false;
  return a.every((value, index) => Object.is(value, b[index]));
};

/**
 * Catches errors thrown while rendering its children and shows a fallback
 * instead of breaking the whole page. Only the subtree inside the boundary is
 * replaced; the rest of the page keeps rendering and stays interactive.
 *
 * - `fallback`: what to show in place of the broken children. A node renders as
 *   is; a function `(error, reset)` can show the error and a "Try again" button.
 *   `reset()` clears the error and renders the children again. Without a
 *   fallback, the default one offers "Try again" and "Reload".
 * - `onError(error, info)`: called once per failure with the error and React's
 *   component stack, so an app can log or report the crash to its error
 *   service. React logs the failure to the console too; this callback is for
 *   the app's own logging.
 * - `resetKeys`: values shallow-compared on every update. If they change while
 *   the boundary is showing a fallback, it resets automatically and retries
 *   the children — use ids or route keys whose change removes the cause.
 *
 * A class component is needed because React offers no hook for render errors.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  static displayName = 'ErrorBoundary';

  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    this.props.onError?.(error, info);
  }

  componentDidUpdate(previous: ErrorBoundaryProps): void {
    if (this.state.error && !sameKeys(previous.resetKeys, this.props.resetKeys)) {
      this.reset();
    }
  }

  reset = (): void => {
    this.props.onReset?.();
    this.setState({ error: null });
  };

  render(): ReactNode {
    const { error } = this.state;
    const { fallback, children, reload } = this.props;
    if (!error) return children;
    if (typeof fallback === 'function') return fallback(error, this.reset);
    if (fallback) return fallback;
    return (
      <DefaultFallback
        reset={this.reset}
        reload={reload ?? (() => window.location.reload())}
        customization={this.props}
      />
    );
  }
}
