'use client';

import { useMemo, useState } from 'react';
import { iconNames } from '@forgekc/core';
import { iconAliases } from '@forgekc/core/icons';
import {
  extendedCategories,
  extendedIcons,
  iconCategories,
  type ExtendedIconName
} from '@forgekc/core/icons/extended';
import { Chip, ForgeKCProvider, Heading, Icon, Input, Tabs, Text, type IconProps } from '@forgekc/react';
import { CodeBlock } from './code-block';
import type { Locale } from '@/lib/locale-utils';
import '../app/icons.css';

const REGISTER = `import { ForgeKCProvider, Icon } from '@forgekc/react';

// SVG path data for a 24x24 box (stroke style). Paste the "d" of any icon whose licence you may use.
const myIcons = {
  rocket: { d: 'M12 3c3 2 5 5 5 9l-2 4H9l-2-4c0-4 2-7 5-9zM9 16l-2 4M15 16l2 4M12 10v.01' }
};

<ForgeKCProvider icons={myIcons}>
  <Icon name="rocket" label="Launch" />
</ForgeKCProvider>`;

const EXTENDED = `import { ForgeKCProvider, Icon } from '@forgekc/react';
import { extendedIcons } from '@forgekc/core/icons/extended';

<ForgeKCProvider icons={extendedIcons}>
  <Icon name="cloud" label="Cloud" />
</ForgeKCProvider>`;

const COLOR = `<Icon name="check" color="--brand" />
<Icon name="alert-triangle" color="var(--fkc-color-danger)" />`;

const SIZES: Array<NonNullable<IconProps['size']>> = ['sm', 'md', 'lg'];

const CATEGORY_LABEL: Record<string, string> = {
  core: 'Core',
  arrows: 'Arrows and navigation',
  actions: 'Actions',
  files: 'Files and folders',
  communication: 'Communication',
  data: 'Data and charts',
  media: 'Media',
  status: 'Status',
  people: 'People',
  commerce: 'Commerce',
  devices: 'Devices',
  editor: 'Editor',
  places: 'Map and places'
};

interface Entry {
  name: string;
  category: string;
  extended: boolean;
}

const ENTRIES: Entry[] = [
  ...iconNames.map((name) => ({ name, category: 'core', extended: false })),
  ...(Object.keys(extendedIcons) as ExtendedIconName[]).map((name) => ({
    name,
    category: iconCategories[name],
    extended: true
  }))
];

const CATEGORIES = ['all', 'core', ...extendedCategories];

function Catalogue() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [copied, setCopied] = useState<string | null>(null);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ENTRIES.filter(
      (entry) =>
        (category === 'all' || entry.category === category) &&
        (!q || entry.name.includes(q) || (CATEGORY_LABEL[entry.category] ?? '').toLowerCase().includes(q))
    );
  }, [query, category]);

  async function copy(name: string) {
    try {
      await navigator.clipboard.writeText(`<Icon name="${name}" />`);
      setCopied(name);
    } catch {
      setCopied(null);
    }
  }

  return (
    <div className="icons-panel">
      <Input
        type="search"
        aria-label="Search icons"
        placeholder="Search by name or category"
        value={query}
        onChange={setQuery}
        prefix={<Icon name="search" size="sm" />}
      />
      <div className="icons-chips" role="group" aria-label="Category">
        {CATEGORIES.map((id) => (
          <Chip
            key={id}
            size="sm"
            label={id === 'all' ? 'All' : (CATEGORY_LABEL[id] ?? id)}
            selected={category === id}
            onSelectedChange={() => setCategory(id)}
          />
        ))}
      </div>
      <p className="icons-count" aria-live="polite">
        {shown.length} icons
      </p>
      <ul className="icons-grid">
        {shown.map((entry) => (
          <li key={entry.name}>
            <button type="button" className="icons-card" onClick={() => copy(entry.name)}>
              <Icon name={entry.name} size="lg" />
              <span className="icons-card__name" title={entry.name}>
                {entry.name}
              </span>
              {entry.extended && <span className="icons-card__badge">extended</span>}
            </button>
          </li>
        ))}
      </ul>
      <p className="icons-status" role="status">
        {copied ? `Copied <Icon name="${copied}" />` : ''}
      </p>
    </div>
  );
}

function HowToUse() {
  return (
    <div className="icons-panel">
      <section>
        <Heading level={2}>Sizes and labels</Heading>
        <Text color="muted">
          Sizes are tokens: sm 16 px, md 20 px (default), lg 24 px. Without a label the icon is decorative and
          hidden from assistive technology; with a label it is announced as an image.
        </Text>
        <div className="site-example">
          <div className="site-example__preview site-example__row">
            {SIZES.map((size) => (
              <Icon key={size} name="check" size={size} />
            ))}
            <Icon name="search" label="Search" />
          </div>
          <CodeBlock
            code={[
              '{/* size="sm" */}',
              '<Icon name="check" size="sm" />',
              '{/* size="md" (default) */}',
              '<Icon name="check" size="md" />',
              '{/* size="lg" */}',
              '<Icon name="check" size="lg" />',
              '{/* with an accessible name */}',
              '<Icon name="search" label="Search" />'
            ].join('\n')}
          />
        </div>
      </section>

      <section>
        <Heading level={2}>Colour</Heading>
        <Text color="muted">
          Icons stroke with currentColor, so they take the text colour. Pass a token name, var(--token) or any
          CSS colour with the color prop.
        </Text>
        <CodeBlock code={COLOR} />
      </section>

      <section>
        <Heading level={2}>Extended set</Heading>
        <Text color="muted">
          The base set ships in every bundle. The extended set is a separate entry point with about 120 more
          icons, grouped by category. Register it with the provider to use its names.
        </Text>
        <CodeBlock code={EXTENDED} />
      </section>

      <section>
        <Heading level={2}>Add your own icons</Heading>
        <Text color="muted">
          ForgeKC does not bundle third-party icon sets and adds no dependency. Register the icons you want
          with the provider: each entry is the SVG path data of a 24x24 icon, and a registered name wins over a
          core icon with the same name.
        </Text>
        <ForgeKCProvider icons={{ rocket: { d: 'M12 3c3 2 5 5 5 9l-2 4H9l-2-4c0-4 2-7 5-9zM9 16l-2 4M15 16l2 4M12 10v.01' } }} manageTheme={false}>
          <div className="site-example">
            <div className="site-example__preview site-example__row">
              <Icon name="rocket" size="lg" label="Launch" />
            </div>
            <CodeBlock code={REGISTER} />
          </div>
        </ForgeKCProvider>
        <Text color="muted">
          Check the licence of every icon you copy. Filled glyphs can be registered too, but prefer stroke-style
          sets so they match the rest of the set.
        </Text>
      </section>

      <section>
        <Heading level={2}>Renamed icons</Heading>
        <Text color="muted">
          Names are kebab-case. The former camelCase names keep working and draw the same icon.
        </Text>
        <div className="icons-table-wrap">
          <table className="icons-table">
            <thead>
              <tr>
                <th scope="col">Former name</th>
                <th scope="col">Current name</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(iconAliases).map(([alias, name]) => (
                <tr key={alias}>
                  <td>
                    <code>{alias}</code>
                  </td>
                  <td>
                    <code>{name}</code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

/** The icons that really exist in @forgekc/core, how to use them and how to register more. */
export function IconsPage({ locale: _locale }: { locale: Locale }) {
  return (
    <article className="site-docs-content">
      <header className="site-docs-header">
        <Text as="span" className="site-eyebrow">
          Documentation
        </Text>
        <Heading level={1}>Icons</Heading>
        <Text size="lg" color="muted">
          {iconNames.length} icons ship with ForgeKC, and {Object.keys(extendedIcons).length} more are available
          as an extended set. They are original 24x24 stroke drawings that inherit the text colour.
        </Text>
      </header>

      <ForgeKCProvider icons={extendedIcons} manageTheme={false}>
        <Tabs
          aria-label="Icons"
          defaultValue="catalogue"
          items={[
            { id: 'catalogue', label: 'Catalogue', content: <Catalogue /> },
            { id: 'how-to-use', label: 'How to use', content: <HowToUse /> }
          ]}
        />
      </ForgeKCProvider>
    </article>
  );
}
