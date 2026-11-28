'use client';

import Link from 'next/link';
import { Button, EmptyState } from '@forgekc/react';

export function ErrorScreen() {
  return (
    <div className="demo-center">
      <EmptyState
        variant="error"
        title="This page crashed"
        description="Something went wrong. Reload the page or go back to the workspace."
        action={<Button onClick={() => window.location.reload()}>Reload the page</Button>}
        secondaryAction={
          <Button asChild variant="ghost">
            <Link href="/">Go to the workspace</Link>
          </Button>
        }
      />
    </div>
  );
}
