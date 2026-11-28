'use client';

import { useState } from 'react';
import { Text } from '@forgekc/react';

export function Counter() {
  const [n, setN] = useState(0);
  return (
    <div className="demo-card">
      <Text as="span">
        <strong>Pinned views</strong>
      </Text>
      <Text size="sm" color="muted">
        Keep the views you use most one click away.
      </Text>
      <div className="demo-row">
        <button type="button" className="demo-toggle" onClick={() => setN((v) => v + 1)}>
          Saved views: {n}
        </button>
      </div>
    </div>
  );
}
