'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Heading, Text } from '@forgekc/react';
import { basePath, isLocale, type Locale } from '@/lib/locales';

const copy: Record<Locale, { title: string; body: string; home: string; docs: string; components: string }> = {
  en: { title: 'Page not found', body: 'The page you opened does not exist or has moved.', home: 'Back to the home page', docs: 'Documentation', components: 'Component catalog' },
  'pt-AO': { title: 'Página não encontrada', body: 'A página que abriu não existe ou mudou de sítio.', home: 'Voltar à página inicial', docs: 'Documentação', components: 'Catálogo de componentes' }
};

/** Branded 404: keeps the site chrome and offers a way back. */
export default function NotFound() {
  const first = (usePathname() ?? '/').split('/')[1] ?? '';
  const locale: Locale = isLocale(first) ? first : 'en';
  const t = copy[locale];
  const base = basePath(locale);

  return (
    <section className="site-not-found">
      <p className="site-not-found__code" aria-hidden="true">
        404
      </p>
      <Heading level={1}>{t.title}</Heading>
      <Text>{t.body}</Text>
      <nav className="site-not-found__links" aria-label={t.title}>
        <Link href={base || '/'}>{t.home}</Link>
        <Link href={`${base}/docs`}>{t.docs}</Link>
        <Link href={`${base}/docs/components`}>{t.components}</Link>
      </nav>
    </section>
  );
}
