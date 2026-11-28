import type { Metadata } from 'next';
import { IconsPage } from '@/components/icons-page';
import { languageAlternates } from '@/lib/locales';

export const metadata: Metadata = {
  title: 'Icons',
  description: 'The icons that ship with ForgeKC and how to register your own.',
  alternates: { languages: languageAlternates('/docs/icons') }
};

export default function IconsRoute() {
  return <IconsPage locale="en" />;
}
