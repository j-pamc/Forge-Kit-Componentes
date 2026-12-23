'use client';

import { useEffect, useState, type ComponentType } from 'react';
import Link from 'next/link';
import { Alert, Breadcrumb, Button, Heading, Icon, Scrollspy, Text } from '@forgekc/react';
import '../app/docs-content.css';
import type { Locale } from '@/lib/locale-utils';
import { componentSlug, groupOf } from '@/lib/component-list';
import { componentModes, type ComponentMode } from '@/lib/component-modes';
import type { ComponentDocText } from '@/lib/component-docs';
import { useSiteChrome } from '@/lib/site-chrome-context';
import type { ComponentContract } from '@/lib/contracts';
import type { ComponentApi } from '@/lib/api';
import { exampleCode, exampleId, exampleTitle, groupId } from '@/lib/example-code';
import { VIEW_PROPS } from '@/lib/functional';
import { ComponentExamples, visibleExamples } from './component-examples';
import { ComponentMatrix } from './component-matrix';
import { ApiChapters } from './api-tables';
import { ComponentPreview, ModePreview } from './component-preview';
import { ExampleCode } from './example-code';
import { A11yCallout, BuiltWith } from './component-meta';
import { InlineMd } from './inline-md';

interface TocItem {
  id: string;
  label: string;
  level?: 1 | 2 | 3;
}

/* The preview module owns its own prop contract; keep this page compiling when it changes. */
const Preview = ComponentPreview as unknown as ComponentType<{ name: string; fallback?: unknown }>;
const ModeView = ModePreview as unknown as ComponentType<{
  component: string;
  mode: ComponentMode;
  args?: unknown;
}>;

/** Spec-derived prose for one component page (TASK-063). */
export interface ComponentContent {
  purpose: string[];
  behaviour: string[];
  a11y: string[];
  words: number;
  spec: string | null;
}

/** What a page needs to document one component. */
export interface MemberDoc {
  name: string;
  description: string;
  code: string;
  contract: ComponentContract | null;
  /** The API record of this component only: read on the server so the whole generated JSON never reaches the browser. */
  api: ComponentApi | null;
  /** The guidance for this component, read on the server from the docs copy. */
  guidance: Pick<ComponentDocText, 'whenToUse' | 'comparison' | 'related'>;
  /** Purpose, behaviour and a11y extracted from the component spec. */
  content: ComponentContent;
}

export interface ComponentDocProps {
  locale: Locale;
  /** The one component this URL documents. */
  member: MemberDoc;
  previous?: string;
  next?: string;
}

export function ComponentDoc({ locale, member, previous, next }: ComponentDocProps) {
  const { name, description, code, contract, api, guidance, content } = member;
  // Keep the tab in sync when a client navigation changes the component.
  useEffect(() => {
    document.title = `${name} — ForgeKC`;
  }, [name]);
  const { t, base } = useSiteChrome();
  const pt = locale === 'pt-AO';
  const l = (en: string, ptText: string) => (pt ? ptText : en);
  const docs = `${base}/docs`;
  const group = groupOf(name);
  const componentHref = (item: string) => `${docs}/components/${componentSlug(item)}`;
  // Guidance arrived from the server with this component's props.
  const { whenToUse, comparison } = guidance;
  const related = guidance.related ?? [];
  // A functional component is shown once, working: the props that only pick its view get no copy of their own.
  const matrix = (api?.matrix ?? []).filter((group) => !VIEW_PROPS.has(group.prop));
  const viewMatrix = (api?.matrix ?? []).filter((group) => VIEW_PROPS.has(group.prop));
  const allModes = componentModes[name] ?? [];
  const modes = allModes.filter((mode) => mode.kind !== 'part');
  const parts = allModes.filter((mode) => mode.kind === 'part');
  const modeNames = new Set(allModes.map((mode) => mode.example).filter(Boolean));
  // Modes have their own section; keep them out of Variants and states so a merged form is not shown twice.
  const examples = (api?.examples ?? []).filter((example) => !modeNames.has(example.name));
  const firstExample = examples[0] ?? api?.examples[0];
  // Gantt is one functional component: the preview owns every view, so it has no per-view cards.
  const singleExample = name === 'Gantt';
  // With the configuration matrix the page goes Preview -> Variants..., so Usage and the examples list are redundant.
  const hasMatrix = Boolean(api && matrix.length > 0 && firstExample);
  const tocExamples =
    api && !hasMatrix && !singleExample
      ? visibleExamples(name, examples, [...matrix, ...viewMatrix], VIEW_PROPS)
      : [];
  const replacesOf = (items: ComponentMode[]) => [...new Set(items.flatMap((mode) => mode.replaces))];

  const [importCopied, setImportCopiado] = useState(false);
  const [activeMode, setActiveMode] = useState<string | null>(null);
  const importPath = api?.entry ?? '@forgekc/react';
  const primitives = api?.contract?.primitives ?? [];
  const copyImport = async () => {
    try {
      await navigator.clipboard.writeText(importPath);
      setImportCopiado(true);
      window.setTimeout(() => setImportCopiado(false), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };

  /** The mode/family pickers: only the selected form gets the solid brand surface. */
  const modeButtons = (items: ComponentMode[], label: string) => (
    <div className="site-family" role="group" aria-label={label}>
      <div className="site-family__forms">
        {items.map((mode, index) => {
          const selected = activeMode === mode.id || (activeMode === null && index === 0);
          return (
            <Button
              key={mode.id}
              size="sm"
              variant={selected ? 'primary' : 'outline'}
              className="site-mode-button"
              aria-pressed={selected}
              onClick={() => {
                setActiveMode(mode.id);
                document.getElementById(mode.id)?.scrollIntoView({ block: 'start' });
              }}
            >
              {mode.title}
            </Button>
          );
        })}
      </div>
    </div>
  );

  const modeList = (items: ComponentMode[]) => (
    <div className="site-examples">
      {items.map((mode) => (
        <article key={mode.id} id={mode.id} className="site-example">
          <Heading level={3} size="sm">
            {mode.title}
          </Heading>
          {mode.replaces.length > 0 ? (
            <Text size="sm" color="muted">
              {l('Replaces', 'Substitui')}: {mode.replaces.join(', ')}
            </Text>
          ) : null}
          {(() => {
            // Snippets carry no imports, so a mode that comes from another entry says where.
            const entries = [...new Set([...mode.migration.matchAll(/from '(@forgekc\/[^']+)'/g)].map((match) => match[1]))];
            return entries.length > 0 ? (
              <Text size="sm" color="muted">
                Import from{' '}
                {entries.map((entry, index) => (
                  <span key={entry}>
                    {index > 0 ? ', ' : ''}
                    <code>{entry}</code>
                  </span>
                ))}
              </Text>
            ) : null;
          })()}
          <div className="site-example__preview">
            <ModeView
              component={name}
              mode={mode}
              args={mode.example ? api?.examples.find((example) => example.name === mode.example)?.args : undefined}
            />
          </div>
          <ExampleCode component={name} code={mode.migration} />
        </article>
      ))}
    </div>
  );

  /** The same sections, in document order, as library Scrollspy items. */
  const tocItems: TocItem[] = [];
  if (content.purpose.length > 0) tocItems.push({ id: 'about', label: l('About', 'Sobre') });
  if (whenToUse) tocItems.push({ id: 'when-to-use', label: l('When to use', 'Quando usar') });
  tocItems.push({ id: 'preview', label: l('Preview', 'Pré-visualização') });
  if (modes.length > 0) {
    tocItems.push({ id: 'modes', label: l('Modes', 'Modos') });
    for (const mode of modes) tocItems.push({ id: mode.id, label: mode.title, level: 2 });
  }
  if (parts.length > 0) {
    tocItems.push({ id: 'sections', label: l('Sections', 'Secções') });
    for (const part of parts) tocItems.push({ id: part.id, label: part.title, level: 2 });
  }
  if (!hasMatrix) tocItems.push({ id: 'usage', label: l('Usage', 'Utilização') });
  if (tocExamples.length > 0) {
    tocItems.push({ id: 'examples', label: l('Variants and states', 'Variantes e estados') });
    for (const example of tocExamples) {
      tocItems.push({ id: exampleId(example.name), label: exampleTitle(example.name), level: 2 });
    }
  }
  for (const group of api?.examples[0] ? matrix : []) {
    tocItems.push({ id: groupId(group.group), label: group.group });
  }
  if (content.behaviour.length > 0) tocItems.push({ id: 'behaviour', label: l('Behaviour', 'Comportamento') });
  if (content.a11y.length > 0) tocItems.push({ id: 'a11y', label: l('Accessibility', 'Acessibilidade') });
  tocItems.push({ id: 'api', label: l('API', 'API') });

  return (
    <>
      <article className="site-docs-content">
        <Breadcrumb
          className="site-docs-crumbs"
          linkComponent={Link}
          items={[
            { label: t.nav.home, href: base || '/' },
            { label: t.docs.title, href: docs },
            { label: t.docs.componentsTitle, href: `${docs}/components` },
            { label: name }
          ]}
        />

        <header className="site-docs-header">
          <Text as="span" className="site-eyebrow">
            {group}
          </Text>
          <Heading level={1}>{name}</Heading>
          <Text size="lg" color="muted">
            {description}
            {name === 'Form' || name === 'FormField' ? (
              <>
                {' '}
                <Link href={`${docs}/forms`}>
                  {l(
                    'Read the Forms guide: fields, Form and FormField explained.',
                    'Leia o guia de Formulários: campos, Form e FormField explicados.'
                  )}
                </Link>
              </>
            ) : null}
          </Text>
          {contract?.stability === 'experimental' ? (
            <Alert
              variant="inline"
              tone="warning"
              title={l('Experimental', 'Experimental')}
              description={l(
                'The props and the behaviour of this component may change in any release, without a major version.',
                'As propriedades e o comportamento deste componente podem mudar em qualquer versão, sem versão principal nova.'
              )}
            />
          ) : null}
          <dl className="site-meta site-meta--import" aria-label="Component import">
            <div>
              <dt>Import</dt>
              <dd>
                <code>{importPath}</code>
                <Button
                  variant="ghost"
                  size="sm"
                  className="site-import__copy"
                  icon={<Icon name={importCopied ? 'check' : 'copy'} size="sm" />}
                  onClick={() => void copyImport()}
                >
                  {importCopied ? l('Copied', 'Copiado') : l('Copy', 'Copiar')}
                </Button>
                <span className="fkc-visually-hidden" role="status">
                  {importCopied ? l('Copied', 'Copiado') : ''}
                </span>
              </dd>
            </div>
          </dl>
        </header>

        {content.purpose.length > 0 ? (
          <section id="about" className="site-docs-section">
            <Heading level={2}>{l('About', 'Sobre')} {name}</Heading>
            {content.purpose.map((paragraph, index) => (
              <Text key={index}>
                <InlineMd text={paragraph} />
              </Text>
            ))}
            {content.spec ? (
              <Text size="sm" color="muted">
                {l('Full contract', 'Contrato completo')}: <code>{content.spec}</code>
              </Text>
            ) : null}
          </section>
        ) : null}

        {whenToUse || comparison || related.length > 0 ? (
          <section id="when-to-use" className="site-docs-section">
            <Heading level={2}>{l('When to use', 'Quando usar')}</Heading>
            {whenToUse ? <Text>{whenToUse}</Text> : null}
            {comparison ? (
              <div
                className="site-api-scroll"
                role="region"
                aria-label={l('When to use', 'Quando usar')}
                tabIndex={0}
              >
                <table className="site-api-table">
                  <thead>
                    <tr>
                      <th scope="col">{l('Question', 'Pergunta')}</th>
                      <th scope="col">{comparison.headers[0]}</th>
                      <th scope="col">{comparison.headers[1]}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {comparison.rows.map(([question, first, second]) => (
                      <tr key={question}>
                        <th scope="row">{question}</th>
                        <td>{first}</td>
                        <td>{second}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
            {related.length > 0 ? (
              <Text size="sm" color="muted">
                {l('Related', 'Relacionados')}:{' '}
                {related.map((item, index) => (
                  <span key={item}>
                    {index > 0 ? ', ' : ''}
                    <Link href={componentHref(item)}>{item}</Link>
                  </span>
                ))}
              </Text>
            ) : null}
          </section>
        ) : null}

        <section id="preview" className="site-docs-section">
          <Heading level={2}>{l('Preview', 'Pré-visualização')}</Heading>
          <Preview name={name} fallback={firstExample?.args} />
        </section>

        {modes.length > 0 ? (
          <section id="modes" className="site-docs-section">
            <Heading level={2}>{l('Modes', 'Modos')}</Heading>
            <Text color="muted">
              One component covers every form below, so there is one page and one import to learn.
            </Text>
            {replacesOf(modes).length > 0 ? (
              <Text size="sm">
                <strong>Replaces:</strong> {replacesOf(modes).join(', ')}
              </Text>
            ) : null}
            {modeButtons(modes, `${name} modes`)}
            {modeList(modes)}
          </section>
        ) : null}

        {parts.length > 0 ? (
          <section id="sections" className="site-docs-section">
            <Heading level={2}>{l('Sections', 'Secções')}</Heading>
            <Text color="muted">
              {l(
                'These parts ship with the component and are documented here instead of on a page of their own.',
                'Estas partes acompanham o componente e são documentadas aqui em vez de terem uma página própria.'
              )}
            </Text>
            <Text size="sm">
              <strong>{l('Replaces', 'Substitui')}:</strong> {replacesOf(parts).join(', ')}
            </Text>
            {modeButtons(parts, `${name} ${l('sections', 'secções')}`)}
            {modeList(parts)}
          </section>
        ) : null}

        {hasMatrix ? null : (
          <section id="usage" className="site-docs-section">
            <Heading level={2}>{l('Usage', 'Utilização')}</Heading>
            <Text color="muted">
              {l(
                'Copy this snippet into your app and change the props you need.',
                'Copie este exemplo para a sua aplicação e altere as props de que precisa.'
              )}
            </Text>
            <ExampleCode
              component={name}
              code={singleExample ? code : firstExample ? exampleCode(name, firstExample.args) : code}
            />
          </section>
        )}

        {api && !hasMatrix && !singleExample && examples.length > 0 ? (
          <ComponentExamples component={name} examples={examples} matrix={matrix} viewProps={VIEW_PROPS} />
        ) : null}

        {api && matrix.length > 0 && firstExample ? (
          <ComponentMatrix component={name} groups={matrix} base={firstExample.args} />
        ) : null}

        {content.behaviour.length > 0 ? (
          <section id="behaviour" className="site-docs-section">
            <Heading level={2}>{l('Behaviour', 'Comportamento')}</Heading>
            <Text color="muted">
              {l(
                'The testable rules from the component contract.',
                'As regras testáveis do contrato do componente.'
              )}
            </Text>
            <ul className="site-docs-list">
              {content.behaviour.map((rule, index) => (
                <li key={index}>
                  <Text>
                    <InlineMd text={rule} />
                  </Text>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {content.a11y.length > 0 ? (
          <section id="a11y" className="site-docs-section">
            <Heading level={2}>{l('Accessibility', 'Acessibilidade')}</Heading>
            <ul className="site-docs-list">
              {content.a11y.map((item, index) => (
                <li key={index}>
                  <Text>
                    <InlineMd text={item} />
                  </Text>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section id="api" className="site-docs-section">
          <Heading level={2}>API</Heading>
          <div className="site-technical">
            <Heading level={3} size="sm">
              {l('Technical details', 'Detalhes técnicos')}
            </Heading>
            <dl className="site-meta" aria-label={l('Technical details', 'Detalhes técnicos')}>
              <div>
                <dt>{l('CSS layer', 'Camada CSS')}</dt>
                <dd>
                  <code>fkc.components</code>
                </dd>
              </div>
              <div>
                <dt>{l('Primitives', 'Primitivas')}</dt>
                <dd>{primitives.length === 0 ? 'none' : `${primitives.length}: ${primitives.join(', ')}`}</dd>
              </div>
            </dl>
            <A11yCallout api={api} />
          </div>
          <ApiChapters component={name} api={api} contract={contract} baseKeys={Object.keys(firstExample?.args ?? {})} />
        </section>

        <nav
          className="site-docs-pager"
          aria-label={l('Component navigation', 'Navegação de componentes')}
        >
          {previous ? (
            <Link className="site-docs-pager__item" href={componentHref(previous)}>
              <Text as="span" size="xs" color="muted">
                {l('Previous', 'Anterior')}
              </Text>
              <span className="site-docs-pager__label">
                <Icon name="arrow-left" size="sm" />
                <Text as="span">{previous}</Text>
              </span>
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link className="site-docs-pager__item site-docs-pager__item--end" href={componentHref(next)}>
              <Text as="span" size="xs" color="muted">
                {l('Next', 'Seguinte')}
              </Text>
              <span className="site-docs-pager__label">
                <Text as="span">{next}</Text>
                <Icon name="arrow-right" size="sm" />
              </span>
            </Link>
          ) : null}
        </nav>

        <BuiltWith
          locale={locale}
          names={['Breadcrumb', 'Scrollspy', 'Code', 'Tabs', 'Sidebar', 'Navbar', 'Command']}
        />
      </article>

      <Scrollspy
        className="site-on-this-page"
        label={l('On this page', 'Nesta página')}
        title={l('On this page', 'Nesta página')}
        items={tocItems}
        sticky
        collapsible
      />
    </>
  );
}
