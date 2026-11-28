'use client';

import Link from 'next/link';
import { Badge, Button, Card, Heading, Icon, Stack, Text } from '@forgekc/react';
import data from '@forgekc/cli/templates.json';
import type { TemplateProject, TemplateScreen } from '@forgekc/cli/template-build';
import type { Locale } from '@/lib/locale-utils';
import { useSiteChrome } from '@/lib/site-chrome-context';
import { CodeBlock } from './code-block';
import { Preview } from './templates-previews';

const { catalog, projects } = data as { catalog: TemplateScreen[]; projects: TemplateProject[] };

/** The templates index: the admin starter first, then one card per screen. Each leads to its own page. */
export function TemplatesPage({ locale: _locale }: { locale: Locale }) {
  const { base } = useSiteChrome();
  const href = (id: string) => `${base}/docs/templates/${id}`;
  const starter = projects[0];

  return (
    <article className="site-docs-content site-templates">
      <header className="site-docs-header">
        <Text as="span" className="site-eyebrow">
          Documentation
        </Text>
        <Heading level={1}>Templates</Heading>
        <Text size="lg" color="muted">
          Ready-made screens and a complete admin site, built only with ForgeKC. Copy the code, run one command, or download a project.
        </Text>
      </header>

      {starter ? (
        <Card padding="lg" className="site-templates__starter">
          <Stack gap="md">
            <Stack direction="row" gap="sm" align="center" wrap>
              <Heading level={2} size="md">
                {starter.title}
              </Heading>
              <Badge variant="primary">Site</Badge>
            </Stack>
            <Text color="muted">{starter.description}</Text>
            <Preview id={starter.id} tall />
            <CodeBlock code={`npx @forgekc/cli add project ${starter.id} my-admin`} lang="bash" />
            <div>
              <Button asChild icon={<Icon name="arrow-right" size="sm" />}>
                <Link href={href(starter.id)}>Open the admin starter</Link>
              </Button>
            </div>
          </Stack>
        </Card>
      ) : null}

      <Heading level={2} size="md" className="site-templates__heading">
        Screens
      </Heading>
      <div className="site-templates__grid">
        {catalog.map((screen) => (
          <Card key={screen.id} padding="md" className="site-templates__card">
            <Stack gap="sm">
              <Heading level={3} size="sm">
                <Link href={href(screen.id)}>{screen.title}</Link>
              </Heading>
              <Text size="sm" color="muted">
                {screen.description}
              </Text>
              <Preview id={screen.id} />
              <Stack direction="row" gap="xs" wrap>
                {screen.components.map((name) => (
                  <Badge key={name} variant="neutral" size="sm">
                    {name}
                  </Badge>
                ))}
              </Stack>
              <div>
                <Button variant="secondary" asChild icon={<Icon name="arrow-right" size="sm" />}>
                  <Link href={href(screen.id)}>Code and commands</Link>
                </Button>
              </div>
            </Stack>
          </Card>
        ))}
      </div>
    </article>
  );
}
