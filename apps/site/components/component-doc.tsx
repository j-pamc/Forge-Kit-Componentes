'use client';

import { useEffect, useState, type ComponentType } from 'react';
import Link from 'next/link';
import { Breadcrumb, Button, Heading, Icon, Scrollspy, Text } from '@forgekc/react';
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
}

export interface ComponentDocProps {
  locale: Locale;
  /** The one component this URL documents. */
  member: MemberDoc;
  previous?: string;
  next?: string;
}

export function ComponentDoc({ locale, member, previous, next }: ComponentDocProps) {
  const { name, description, code, contract, api, guidance } = member;
  // Keep the tab in sync when a client navigation changes the component.
  useEffect(() => {
    document.title = `${name} — ForgeKC`;
  }, [name]);
  const { t, base } = useSiteChrome();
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

  const [importCopied, setImportCopied] = useState(false);
  const [activeMode, setActiveMode] = useState<string | null>(null);
  const importPath = api?.entry ?? '@forgekc/react';
  const primitives = api?.contract?.primitives ?? [];
  const copyImport = async () => {
    try {
      await navigator.clipboard.writeText(importPath);
      setImportCopied(true);
      window.setTimeout(() => setImportCopied(false), 1500);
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
              Replaces: {mode.replaces.join(', ')}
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
  if (whenToUse) tocItems.push({ id: 'when-to-use', label: 'When to use' });
  tocItems.push({ id: 'preview', label: 'Preview' });
  if (modes.length > 0) {
    tocItems.push({ id: 'modes', label: 'Modes' });
    for (const mode of modes) tocItems.push({ id: mode.id, label: mode.title, level: 2 });
  }
  if (parts.length > 0) {
    tocItems.push({ id: 'sections', label: 'Sections' });
    for (const part of parts) tocItems.push({ id: part.id, label: part.title, level: 2 });
  }
  if (!hasMatrix) tocItems.push({ id: 'usage', label: 'Usage' });
  if (tocExamples.length > 0) {
    tocItems.push({ id: 'examples', label: 'Variants and states' });
    for (const example of tocExamples) {
      tocItems.push({ id: exampleId(example.name), label: exampleTitle(example.name), level: 2 });
    }
  }
  for (const group of api?.examples[0] ? matrix : []) {
    tocItems.push({ id: groupId(group.group), label: group.group });
  }
  tocItems.push({ id: 'api', label: 'API' });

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
                <Link href={`${docs}/forms`}>Read the Forms guide: fields, Form and FormField explained.</Link>
              </>
            ) : null}
          </Text>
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
                  {importCopied ? 'Copied' : 'Copy'}
                </Button>
                <span className="fkc-visually-hidden" role="status">
                  {importCopied ? 'Copied' : ''}
                </span>
              </dd>
            </div>
          </dl>
        </header>

        {whenToUse || comparison || related.length > 0 ? (
          <section id="when-to-use" className="site-docs-section">
            <Heading level={2}>When to use</Heading>
            {whenToUse ? <Text>{whenToUse}</Text> : null}
            {comparison ? (
              <div className="site-api-scroll" role="region" aria-label="When to use" tabIndex={0}>
                <table className="site-api-table">
                  <thead>
                    <tr>
                      <th scope="col">Question</th>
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
                Related:{' '}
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
          <Heading level={2}>Preview</Heading>
          <Preview name={name} fallback={firstExample?.args} />
        </section>

        {modes.length > 0 ? (
          <section id="modes" className="site-docs-section">
            <Heading level={2}>Modes</Heading>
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
            <Heading level={2}>Sections</Heading>
            <Text color="muted">
              These parts ship with the component and are documented here instead of on a page of their own.
            </Text>
            <Text size="sm">
              <strong>Replaces:</strong> {replacesOf(parts).join(', ')}
            </Text>
            {modeButtons(parts, `${name} sections`)}
            {modeList(parts)}
          </section>
        ) : null}

        {hasMatrix ? null : (
          <section id="usage" className="site-docs-section">
            <Heading level={2}>Usage</Heading>
            <Text color="muted">Copy this snippet into your app and change the props you need.</Text>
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

        <section id="api" className="site-docs-section">
          <Heading level={2}>API</Heading>
          <div className="site-technical">
            <Heading level={3} size="sm">
              Technical details
            </Heading>
            <dl className="site-meta" aria-label="Technical details">
              <div>
                <dt>CSS layer</dt>
                <dd>
                  <code>fkc.components</code>
                </dd>
              </div>
              <div>
                <dt>Primitives</dt>
                <dd>{primitives.length === 0 ? 'none' : `${primitives.length}: ${primitives.join(', ')}`}</dd>
              </div>
            </dl>
            <A11yCallout api={api} />
          </div>
          <ApiChapters component={name} api={api} contract={contract} baseKeys={Object.keys(firstExample?.args ?? {})} />
        </section>

        <nav className="site-docs-pager" aria-label="Component navigation">
          {previous ? (
            <Link className="site-docs-pager__item" href={componentHref(previous)}>
              <Text as="span" size="xs" color="muted">
                Previous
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
                Next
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
        label="On this page"
        title="On this page"
        items={tocItems}
        sticky
        collapsible
      />
    </>
  );
}
