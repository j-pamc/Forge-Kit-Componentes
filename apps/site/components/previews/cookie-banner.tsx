'use client';

import { useState } from 'react';
import { Button, CookieBanner, Text } from '@forgekc/react';
import { Preview, type PreviewProps } from './shell';

function CookieBannerDemo() {
  const [shown, setShown] = useState(false);
  const [choice, setChoice] = useState('No choice made yet.');
  return (
    <>
      <Button variant="outline" onClick={() => setShown(true)}>
        Show the banner
      </Button>
      <Text color="muted">{choice}</Text>
      {shown ? (
        <CookieBanner
          storageKey="site-preview-consent"
          categories={[
            { id: 'necessary', label: 'Necessary', description: 'Keeps the site working.', required: true },
            { id: 'analytics', label: 'Analytics', description: 'Counts visits without identifying anyone.' }
          ]}
          onConsent={(accepted) => {
            setChoice(`Accepted: ${accepted.join(', ') || 'none'}.`);
            setShown(false);
          }}
        />
      ) : null}
    </>
  );
}

export default function PreviewModule(props: PreviewProps) {
  const { name, variant, size, text, fallback } = props;
return (
        <Preview name={name}>
          <CookieBannerDemo />
        </Preview>
      );
}
