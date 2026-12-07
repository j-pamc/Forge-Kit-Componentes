'use client';

import { useState } from 'react';
import { Button, ErrorBoundary, Text } from '@forgekc/react';

/** A child that fails on render, so the boundary has something real to catch. */
function BrokenWidget(): never {
  throw new Error('This widget failed while rendering.');
}

/**
 * Only the widget inside the boundary is replaced; the counter outside it keeps
 * working. "Try again" clears the error and renders the healthy widget again.
 */
export function ErrorBoundaryDemo() {
  const [broken, setBroken] = useState(false);
  const [pings, setPings] = useState(0);

  return (
    <div
      className="site-preview__card"
      style={{ display: 'grid', gap: 'var(--fkc-space-2)', minInlineSize: 0, inlineSize: 'min(100%, 18rem)' }}
    >
      <Button variant="danger" onClick={() => setBroken(true)}>
        Break this widget
      </Button>
      <ErrorBoundary
        resetKeys={[broken]}
        onError={(error) => console.error('[ErrorBoundary demo]', error)}
        fallback={(error, reset) => (
          <div role="alert" style={{ display: 'grid', gap: 'var(--fkc-space-2)' }}>
            <Text size="sm" color="muted">
              {error.message}
            </Text>
            <Button
              onClick={() => {
                setBroken(false);
                reset();
              }}
            >
              Try again
            </Button>
          </div>
        )}
      >
        {broken ? <BrokenWidget /> : <Text>This widget is healthy.</Text>}
      </ErrorBoundary>
      <Text size="sm" color="muted">
        The rest of the page still works: {pings} ping{pings === 1 ? '' : 's'}.
      </Text>
      <Button variant="secondary" onClick={() => setPings((count) => count + 1)}>
        Ping the page
      </Button>
    </div>
  );
}
