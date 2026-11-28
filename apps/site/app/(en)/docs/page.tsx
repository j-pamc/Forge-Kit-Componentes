import type { Metadata } from 'next';
import { DocsPage } from '@/components/docs-page';
import { docsPage } from '@/lib/docs';
import { languageAlternates } from '@/lib/locales';

export const metadata: Metadata = {
  title: 'Documentation',
  description: 'Tokens, CSS, components and guides for ForgeKC.',
  alternates: { languages: languageAlternates('/docs') }
};

export default function DocsHomePage() {
  return <DocsPage locale="en" slug="overview" page={docsPage('overview')!} />;
}
