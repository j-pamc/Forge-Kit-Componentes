import type { Metadata } from 'next';
import { Landing } from '@/components/landing';
import { languageAlternates } from '@/lib/locales';

export const metadata: Metadata = {
  description: 'One design system, one look, three frameworks — written from scratch, zero runtime dependencies.',
  alternates: { languages: languageAlternates() }
};

export default function HomePage() {
  return <Landing locale="en" />;
}
