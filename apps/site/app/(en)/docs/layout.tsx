import type { ReactNode } from 'react';
import { DocsFrame } from '@/components/docs-sidebar';

export default function EnglishDocsLayout({ children }: { children: ReactNode }) {
  return <DocsFrame locale="en">{children}</DocsFrame>;
}
