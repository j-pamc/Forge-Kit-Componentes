import type { Metadata } from 'next';
import { ComponentIndex } from '@/components/component-index';
import { languageAlternates } from '@/lib/locales';

export const metadata: Metadata = {
  title: 'Components',
  description: 'The ForgeKC component catalog with live examples and API metadata.',
  alternates: { languages: languageAlternates('/docs/components') }
};

export default function ComponentsPage() {
  return <ComponentIndex locale="en" />;
}
