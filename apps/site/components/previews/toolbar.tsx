'use client';

import { Button, Toolbar } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
return (
        <Preview name={name}>
          <Toolbar label="Text formatting">
            <Button variant="ghost" aria-label="Bold">
              B
            </Button>
            <Button variant="ghost" aria-label="Italic">
              I
            </Button>
            <Button variant="ghost" aria-label="Underline">
              U
            </Button>
          </Toolbar>
        </Preview>
      );
}
