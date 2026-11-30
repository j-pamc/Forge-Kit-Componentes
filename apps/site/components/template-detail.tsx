'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Badge, Button, ButtonGroup, Card, Heading, Icon, Select, Stack, Switch, Tabs, Text, Toggler } from '@forgekc/react';
import data from '@forgekc/cli/templates.json';
import { buildTemplate, englishOnly, type TemplateFramework, type TemplateProject, type TemplateScreen } from '@forgekc/cli/template-build';
import { zip } from '@/lib/zip';
import type { Locale } from '@/lib/locale-utils';
import { useSiteChrome } from '@/lib/site-chrome-context';
import { CodeBlock } from './code-block';
import { Preview, type PreviewViewport } from './templates-previews';

const VIEWPORTS: Array<{ id: PreviewViewport; label: string }> = [
  { id: 'desktop', label: 'Desktop' },
  { id: 'tablet', label: 'Tablet' },
  { id: 'mobile', label: 'Mobile' }
];

const { catalog, projects, sources, versions } = data as {
  catalog: TemplateScreen[];
  projects: TemplateProject[];
  sources: Record<string, string>;
  versions: Record<string, string>;
};

function download(name: string, files: Record<string, string>) {
  const url = URL.createObjectURL(new Blob([zip(files) as BlobPart], { type: 'application/zip' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

/** One template on its own page: live preview, the command, the code to copy and the download. */
export function TemplateDetail({ id, locale: _locale }: { id: string; locale: Locale }) {
  const { base } = useSiteChrome();
  const [framework, setFramework] = useState<TemplateFramework>('next');
  const [i18n, setI18n] = useState(false);
  const [viewport, setViewport] = useState<PreviewViewport>('desktop');

  const project = projects.find((item) => item.id === id);
  const screen = catalog.find((item) => item.id === id);
  const item = project ?? screen;
  if (!item) return null;

  const flags = `${framework === 'vite' ? ' --framework vite' : ''}${i18n ? ' --i18n' : ''}`;
  const command = project
    ? `npx @forgekc/cli add project ${project.id} my-${project.id}${flags}`
    : `npx @forgekc/cli add screen ${id}${flags}`;
  const filesOf = project ? [`${project.id}/AdminApp.tsx`, `${project.id}/texts.ts`] : [`screens/${id}/Screen.tsx`, `screens/${id}/texts.ts`];
  const code = (file: string) => (file.endsWith('texts.ts') && !i18n ? englishOnly(sources[file]!) : sources[file]!);
  const suffix = `${framework}${i18n ? '-i18n' : ''}`;

  const save = () => {
    const files = buildTemplate(
      project ? { screens: [], starter: project.id, framework, i18n, project: true } : { screens: [id], framework, i18n, project: false },
      sources,
      catalog,
      versions,
      projects
    );
    download(`forgekc-${id}-${suffix}.zip`, files);
  };

  const screenLink = (screenId: string) => catalog.find((entry) => entry.id === screenId);

  return (
    <article className="site-docs-content site-templates">
      <header className="site-docs-header">
        <Text as="span" className="site-eyebrow">
          <Link href={`${base}/docs/templates`}>Templates</Link>
        </Text>
        <Heading level={1}>{item.title}</Heading>
        <Text size="lg" color="muted">
          {item.description}
        </Text>
        {screen ? (
          <Stack direction="row" gap="xs" wrap>
            {screen.components.map((name) => (
              <Badge key={name} variant="neutral" size="sm">
                {name}
              </Badge>
            ))}
          </Stack>
        ) : null}
      </header>

      <Stack direction="row" gap="sm" align="center" justify="between" wrap className="site-templates__toolbar">
        <Text size="sm" color="muted">
          Live preview: it runs the same code you copy below.
        </Text>
        <ButtonGroup label="Preview width" size="sm">
          {VIEWPORTS.map((option) => (
            <Toggler key={option.id} size="sm" variant="outline" pressed={viewport === option.id} onPressedChange={() => setViewport(option.id)}>
              {option.label}
            </Toggler>
          ))}
        </ButtonGroup>
      </Stack>
      <Preview id={id} tall viewport={viewport} />

      <Card padding="md" className="site-templates__options">
        <Stack direction="row" gap="lg" align="end" wrap>
          <Select
            label="Framework"
            value={framework}
            onChange={(value) => setFramework(value === 'vite' ? 'vite' : 'next')}
            options={[
              { value: 'next', label: 'Next.js' },
              { value: 'vite', label: 'Vite' }
            ]}
          />
          <Switch label="Include English and Portuguese (i18n)" checked={i18n} onChange={setI18n} />
        </Stack>
      </Card>

      <Tabs
        aria-label="Use this template"
        defaultValue="command"
        items={[
          {
            id: 'command',
            label: 'Command',
            content: (
              <Stack gap="sm">
                <Text color="muted">
                  {project
                    ? 'Creates a complete, runnable site in a new folder.'
                    : 'Copies the screen and its texts into src/screens, and prints the line to wire it.'}
                </Text>
                <CodeBlock code={command} lang="bash" />
                {project ? <CodeBlock code={`cd my-${project.id}\nnpm install\nnpm run dev`} lang="bash" /> : null}
              </Stack>
            )
          },
          {
            id: 'code',
            label: 'Code',
            content: (
              <Stack gap="sm">
                <Text color="muted">The implemented source, ready to copy and paste.</Text>
                <Tabs
                  aria-label="Files"
                  defaultValue={filesOf[0]}
                  items={filesOf.map((file) => ({
                    id: file,
                    label: file.split('/').pop()!,
                    content: <CodeBlock code={code(file)} lang="tsx" />
                  }))}
                />
              </Stack>
            )
          },
          {
            id: 'download',
            label: 'Download',
            content: (
              <Stack gap="sm" align="start">
                <Text color="muted">
                  {project ? 'A zip with the whole site.' : 'A zip with the screen, its texts and the route.'}
                </Text>
                <Button onClick={save} icon={<Icon name="download" size="sm" />}>
                  Download {item.title}
                </Button>
              </Stack>
            )
          }
        ]}
      />

      {project ? (
        <section>
          <Heading level={2} size="md">
            Made of these screens
          </Heading>
          <ul className="site-templates__list">
            {project.screens.map((screenId) => (
              <li key={screenId}>
                <Link href={`${base}/docs/templates/${screenId}`}>{screenLink(screenId)?.title ?? screenId}</Link>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <Text>
          <Link href={`${base}/docs/templates/admin`}>The admin starter</Link> uses this screen.
        </Text>
      )}
    </article>
  );
}
