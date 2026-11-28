'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { resolveOverlayContainer, subscribeOverlays } from './shared/overlay-stack';

/**
 * Portal (utility A40) — renders into the right overlay container, safe in SSR: on the
 * server (and on the first hydration pass) it renders nothing but a hidden anchor.
 *
 * The container is resolved automatically (OV1): an explicit `container` wins; otherwise the
 * nearest open `<dialog>` ancestor of the anchor, then the innermost open modal dialog from the
 * overlay stack, then `document.body`. Modal dialogs live in the browser top layer and make the
 * rest of the page inert, so a popup that stayed in `<body>` could not be hovered or clicked.
 * Resolution runs again when the anchor's dialog opens/closes or the overlay stack changes.
 *
 * The text direction of the origin is carried over: a `dir` on a wrapper (not on <html>)
 * would otherwise be lost for popups rendered at the end of <body>.
 */
export function Portal({
  children,
  container,
  anchorNode
}: {
  children?: ReactNode;
  container?: Element | null;
  /** Resolve the container from this element instead of the hidden internal anchor. */
  anchorNode?: Element | null;
}) {
  const anchor = useRef<HTMLSpanElement>(null);
  const explicitRef = useRef(container);
  explicitRef.current = container;
  const [state, setState] = useState<{
    mounted: boolean;
    dir?: string;
    target?: Element | null;
  }>({ mounted: false });

  useEffect(() => {
    const node = anchorNode ?? anchor.current;
    const own = node?.closest('[dir]')?.getAttribute('dir') ?? undefined;
    const root = document.documentElement.getAttribute('dir') ?? undefined;
    const dir = own && own !== root ? own : undefined;

    const resolve = () => {
      const target = resolveOverlayContainer(node, explicitRef.current);
      setState((current) =>
        current.mounted && current.target === target && current.dir === dir
          ? current
          : { mounted: true, dir, target }
      );
    };

    resolve();
    const unsubscribe = subscribeOverlays(resolve);

    // Native dialog `open` toggles (showModal/close) also change the top layer; observe the
    // nearest dialog even when it is closed, so opening it later moves the portal inside.
    let observer: MutationObserver | null = null;
    if (typeof MutationObserver !== 'undefined' && node) {
      const dialog = node.closest('dialog');
      if (dialog) {
        observer = new MutationObserver(resolve);
        observer.observe(dialog, { attributes: true, attributeFilter: ['open'] });
      }
    }

    return () => {
      unsubscribe();
      observer?.disconnect();
    };
  }, [container, anchorNode]);

  const target =
    state.target?.isConnected && typeof document !== 'undefined' ? state.target : null;

  return (
    <>
      <span ref={anchor} hidden data-fkc-portal-anchor="" />
      {state.mounted && typeof document !== 'undefined'
        ? createPortal(
            state.dir ? (
              <div dir={state.dir} style={{ display: 'contents' }}>
                {children}
              </div>
            ) : (
              children
            ),
            // A detached container would put the content outside the document, where it vanishes:
            // use <body> instead.
            target ?? document.body
          )
        : null}
    </>
  );
}

Portal.displayName = 'Portal';
