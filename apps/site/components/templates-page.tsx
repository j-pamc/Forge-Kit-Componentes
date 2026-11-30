'use client';

import Link from 'next/link';
import { Badge, Button, Card, Heading, Icon, Stack, Text } from '@forgekc/react';
import data from '@forgekc/cli/templates.json';
import type { TemplateProject, TemplateScreen } from '@forgekc/cli/template-build';
import type { Locale } from '@/lib/locale-utils';
import { useSiteChrome } from '@/lib/site-chrome-context';
import { CodeBlock } from './code-block';
import { Preview, Thumbnail } from './templates-previews';

const { catalog, projects } = data as { catalog: TemplateScreen[]; projects: TemplateProject[] };

/** Gallery sections, in reading order. A screen missing from every group lands in the last one. */
const GROUPS: Array<{ id: string; title: string; description: string; screens: string[] }> = [
  {
    id: 'workspace',
    title: 'Workspace',
    description: 'The pages people spend their day in.',
    screens: ['dashboard', 'crud-list', 'record-detail', 'kanban', 'agenda', 'inbox', 'file-manager', 'wizard']
  },
  {
    id: 'account',
    title: 'Account',
    description: 'Profile and preferences.',
    screens: ['profile', 'settings']
  },
  {
    id: 'access',
    title: 'Sign in and access',
    description: 'Before the app: sign in, sign up and password reset.',
    screens: ['login', 'register', 'forgot-password']
  },
  {
    id: 'states',
    title: 'System states',
    description: 'When something is missing or down.',
    screens: ['error', 'maintenance']
  }
];

function grouped(): Array<{ id: string; title: string; description: string; items: TemplateScreen[] }> {
  const placed = new Set(GROUPS.flatMap((group) => group.screens));
  return GROUPS.map((group, index) => ({
    ...group,
    items: [
      ...group.screens.map((id) => catalog.find((screen) => screen.id === id)).filter((screen): screen is TemplateScreen => !!screen),
      ...(index === GROUPS.length - 1 ? catalog.filter((screen) => !placed.has(screen.id)) : [])
    ]
  })).filter((group) => group.items.length > 0);
}

/** Shows the first few components a screen is built from, then a count. */
function ComponentBadges({ names, max = 3 }: { names: string[]; max?: number }) {
  const shown = names.slice(0, max);
  const rest = names.length - shown.length;
  return (
    <Stack direction="row" gap="xs" wrap>
      {shown.map((name) => (
        <Badge key={name} variant="neutral" size="sm">
          {name}
        </Badge>
      ))}
      {rest > 0 ? (
        <Badge variant="neutral" size="sm">
          +{rest}
        </Badge>
      ) : null}
    </Stack>
  );
}

/** The templates index: the admin starter first, then a gallery of screens grouped by purpose. */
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
          Ready-made screens and a complete admin site, built only with ForgeKC. Open one to copy its code, run one command, or download it.
        </Text>
      </header>

      {starter ? (
        <Card padding="lg" className="site-templates__starter">
          <Stack gap="md">
            <Stack direction="row" gap="sm" align="center" wrap>
              <Heading level={2} size="md">
                {starter.title}
              </Heading>
              <Badge variant="primary">Full site</Badge>
              <Badge variant="neutral">{starter.screens.length} screens</Badge>
            </Stack>
            <Text color="muted">{starter.description}</Text>
            <Text size="sm" color="muted">
              The preview below is the real site: use its sidebar to move between pages.
            </Text>
            <Preview id={starter.id} tall />
            <CodeBlock code={`npx @forgekc/cli add project ${starter.id} my-admin`} lang="bash" />
            <div>
              <Button asChild icon={<Icon name="arrow-right" size="sm" />}>
                <Link href={href(starter.id)}>Code, options and download</Link>
              </Button>
            </div>
          </Stack>
        </Card>
      ) : null}

      {grouped().map((group) => (
        <section key={group.id} className="site-templates__group" aria-labelledby={`templates-${group.id}`}>
          <Stack gap="xs">
            <Heading level={2} size="md" id={`templates-${group.id}`}>
              {group.title}
            </Heading>
            <Text color="muted">{group.description}</Text>
          </Stack>
          <ul className="site-templates__grid">
            {group.items.map((screen) => (
              <li key={screen.id}>
                <Card padding="none" className="site-templates__card">
                  <Thumbnail id={screen.id} />
                  <Stack gap="xs" className="site-templates__card-body">
                    <Heading level={3} size="sm">
                      <Link href={href(screen.id)} className="site-templates__card-link">
                        {screen.title}
                      </Link>
                    </Heading>
                    <Text size="sm" color="muted" className="site-templates__card-text">
                      {screen.description}
                    </Text>
                    <ComponentBadges names={screen.components} />
                  </Stack>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </article>
  );
}
