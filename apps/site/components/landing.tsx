'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import type { IconName } from '@forgekc/core';
import { Badge, Heading, Icon, Text } from '@forgekc/react';
import { CodeBlock } from './code-block';
import type { Locale } from '@/lib/locale-utils';
import { componentCount } from '@/lib/component-list';
import { useSiteChrome } from '@/lib/site-chrome-context';
import '../app/landing.css';

const DemoFallback = () => <div className="landing-demo-fallback" />;

/* Heavy demos are separate chunks: the first paint is copy, not an editor or a diagram. */
const HeroDemo = dynamic(() => import('./landing-hero'), { ssr: false, loading: DemoFallback });
const ShowcaseDemo = dynamic(() => import('./landing-showcase'), { ssr: false, loading: DemoFallback });

const HERO_CODE = `<DataTable
  columns={columns}
  data={tasks}
  selection="multiple"
/>`;

const PRINCIPLE_ICONS: IconName[] = ['palette', 'check-circle', 'sun', 'download'];

/** Landing page: Forja identity, live library components and numbers read from the repository. */
export function Landing({ locale }: { locale: Locale }) {
  const { t, base } = useSiteChrome();
  const docsHref = `${base}/docs`;
  const componentsHref = `${docsHref}/components`;

  return (
    <article className="landing">
      <section className="landing-hero" id="top">
        <div className="landing-hero__copy">
          <p className="landing-eyebrow">
            <span className="landing-sigil" aria-hidden="true">
              F
            </span>
            {t.landing.eyebrow}
          </p>
          <Heading level={1} className="landing-hero__title">
            {t.landing.title}
          </Heading>
          <Text size="lg" color="muted" className="landing-hero__message">
            {t.landing.message}
          </Text>

          <p className="landing-actions">
            <Link className="landing-button" href={docsHref}>
              {t.landing.primaryCta}
              <Icon name="arrow-right" size="sm" />
            </Link>
            <Link className="landing-button landing-button--ghost" href={componentsHref}>
              {t.landing.secondaryCta}
            </Link>
          </p>
        </div>

        <div className="landing-hero__stage">
          <div className="landing-stage-bar">
            <Badge variant="success" size="sm">
              {t.landing.demo.live}
            </Badge>
            <Text as="span" size="xs" color="muted">
              @forgekc/react
            </Text>
          </div>
          <HeroDemo locale={locale} />
          <CodeBlock code={HERO_CODE} lang="tsx" className="landing-hero__code" />
        </div>
      </section>

      <section className="landing-strip" aria-label={t.landing.strip.count}>
        <p className="landing-strip__count">
          <strong>{componentCount}</strong>
          <span>{t.landing.strip.count}</span>
        </p>
        <ul className="landing-strip__items">
          {t.landing.strip.items.map((item) => (
            <li key={item.title}>
              <Heading level={3}>{item.title}</Heading>
              <Text size="sm" color="muted">
                {item.body}
              </Text>
            </li>
          ))}
        </ul>
      </section>

      <section className="landing-principles" aria-labelledby="principles-title">
        <header className="landing-section__head">
          <p className="landing-kicker">{t.landing.principles.kicker}</p>
          <Heading level={2} id="principles-title">
            {t.landing.principles.title}
          </Heading>
          <Text color="muted">{t.landing.principles.intro}</Text>
        </header>
        <ul className="landing-principles__grid">
          {t.landing.principles.items.map((item, index) => (
            <li className="landing-principle" key={item.title}>
              <span className="landing-principle__icon" aria-hidden="true">
                <Icon name={PRINCIPLE_ICONS[index] ?? 'check'} size="sm" />
              </span>
              <Heading level={3}>{item.title}</Heading>
              <Text size="sm" color="muted">
                {item.body}
              </Text>
            </li>
          ))}
        </ul>
      </section>


      <section className="landing-section" id="showcase" aria-labelledby="showcase-title">
        <header className="landing-section__head">
          <p className="landing-kicker">{t.landing.showcase.kicker}</p>
          <Heading level={2} id="showcase-title">
            {t.landing.showcase.title}
          </Heading>
          <Text size="lg" color="muted">
            {t.landing.showcase.intro}
          </Text>
        </header>
        <ShowcaseDemo locale={locale} />
      </section>

      <section className="landing-section" id="quickstart" aria-labelledby="quickstart-title">
        <header className="landing-section__head">
          <p className="landing-kicker">{t.landing.quickstart.kicker}</p>
          <Heading level={2} id="quickstart-title">
            {t.landing.quickstart.title}
          </Heading>
          <Text size="lg" color="muted">
            {t.landing.quickstart.intro}
          </Text>
        </header>
        <ol className="landing-steps">
          {t.landing.quickstart.steps.map((step, index) => (
            <li className="landing-step" key={step.title}>
              <span className="landing-step__number" aria-hidden="true">
                {index + 1}
              </span>
              <div className="landing-step__body">
                <Heading level={3}>{step.title}</Heading>
                <Text size="sm" color="muted">
                  {step.body}
                </Text>
                <CodeBlock code={step.code} />
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="landing-final" aria-labelledby="final-title">
        <div>
          <p className="landing-kicker">ForgeKC</p>
          <Heading level={2} id="final-title">
            {t.landing.ctaTitle}
          </Heading>
          <Text color="muted">{t.landing.ctaBody}</Text>
        </div>
        <p className="landing-actions">
          <Link className="landing-button" href={docsHref}>
            {t.landing.ctaPrimary}
            <Icon name="arrow-right" size="sm" />
          </Link>
          <Link className="landing-button landing-button--ghost" href={componentsHref}>
            {t.landing.ctaSecondary}
          </Link>
        </p>
      </section>
    </article>
  );
}
