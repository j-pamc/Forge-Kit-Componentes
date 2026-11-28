'use client';

import dynamic from 'next/dynamic';
import { useState, type ReactNode } from 'react';
import { Button, Icon, Input, Select, Tabs, Text } from '@forgekc/react';
import { Kanban, type KanbanCard, type KanbanMove } from '@forgekc/react/planning';
import { CodeBlock } from './code-block';
import { useSiteChrome } from '@/lib/site-chrome-context';
import type { Locale } from '@/lib/locale-utils';

const DataTableDemo = dynamic(() => import('./landing-datatable'), { ssr: false });

const CODE = {
  dataTable: `<DataTable
  columns={columns}
  data={tasks}
  selection="multiple"
/>`,
  forms: `<Input
  label="Project name"
  error={name ? undefined : 'Enter a name'}
  value={name}
  onChange={setName}
/>
<Button loading={saving}>Save</Button>`,
  buttons: `<Button>Save</Button>
<Button variant="secondary">Cancel</Button>
<Button variant="danger" icon={<Icon name="trash" />}>Delete</Button>
<Button loading>Saving</Button>`,
  planning: `<Kanban
  columns={columns}
  cards={cards}
  onMove={(move) => setCards(apply(cards, move))}
/>`
};

const COLUMNS = [
  { id: 'todo', title: 'To do' },
  { id: 'doing', title: 'Doing' },
  { id: 'done', title: 'Done' }
];

const INITIAL: KanbanCard[] = [
  { id: 'a', columnId: 'todo', title: 'Polish tokens' },
  { id: 'b', columnId: 'todo', title: 'Review the chart' },
  { id: 'c', columnId: 'doing', title: 'Wire DataTable' },
  { id: 'd', columnId: 'done', title: 'Publish the guide' }
];

/** Applies a Kanban move to the card list: leaves the old column, enters the new one at `index`. */
function applyMove(cards: KanbanCard[], move: KanbanMove): KanbanCard[] {
  const card = cards.find((item) => item.id === move.cardId);
  if (!card) return cards;
  const rest = cards.filter((item) => item.id !== move.cardId);
  const target = rest.filter((item) => item.columnId === move.toColumnId);
  const before = target[move.index];
  const moved = { ...card, columnId: move.toColumnId };
  const at = before ? rest.indexOf(before) : rest.length;
  return [...rest.slice(0, at), moved, ...rest.slice(at)];
}

function FormsDemo() {
  const [name, setName] = useState('');
  const [team, setTeam] = useState('platform');
  const [saving, setSaving] = useState(false);
  const [touched, setTouched] = useState(false);
  const save = () => {
    setTouched(true);
    if (!name) return;
    setSaving(true);
    window.setTimeout(() => setSaving(false), 900);
  };
  return (
    <div className="landing-showcase__form">
      <Input
        label="Project name"
        value={name}
        onChange={setName}
        error={touched && !name ? 'Enter a name' : undefined}
      />
      <Select
        label="Team"
        value={team}
        onChange={(value) => setTeam(value ?? 'platform')}
        options={[
          { value: 'platform', label: 'Platform' },
          { value: 'growth', label: 'Growth' },
          { value: 'design', label: 'Design' }
        ]}
      />
      <Button loading={saving} onClick={save}>
        Save
      </Button>
    </div>
  );
}

function ButtonsDemo() {
  const [loading, setLoading] = useState(false);
  return (
    <div className="landing-showcase__buttons">
      <Button>Save</Button>
      <Button variant="secondary">Cancel</Button>
      <Button variant="danger" icon={<Icon name="trash" size="sm" />}>
        Delete
      </Button>
      <Button
        loading={loading}
        onClick={() => {
          setLoading(true);
          window.setTimeout(() => setLoading(false), 1200);
        }}
      >
        Run
      </Button>
    </div>
  );
}

function PlanningDemo() {
  const [cards, setCards] = useState(INITIAL);
  return (
    <Kanban label="Sprint board" columns={COLUMNS} cards={cards} onMove={(move) => setCards((all) => applyMove(all, move))} />
  );
}

function Pane({ demo, code, hint }: { demo: ReactNode; code: string; hint: string }) {
  return (
    <div className="landing-showcase__pane">
      <div className="landing-showcase__demo">{demo}</div>
      <div className="landing-showcase__code">
        <CodeBlock code={code} lang="tsx" />
        <Text size="xs" color="muted">
          {hint}
        </Text>
      </div>
    </div>
  );
}

/** The tabbed showcase: each tab is the live component next to the code that produces it. */
export default function LandingShowcase({ locale }: { locale: Locale }) {
  const { t } = useSiteChrome();
  const tabs = t.landing.showcase.tabs;
  const panes: Array<{ id: string; demo: ReactNode; code: string }> = [
    { id: 'datatable', demo: <DataTableDemo locale={locale} />, code: CODE.dataTable },
    { id: 'forms', demo: <FormsDemo />, code: CODE.forms },
    { id: 'buttons', demo: <ButtonsDemo />, code: CODE.buttons },
    { id: 'planning', demo: <PlanningDemo />, code: CODE.planning }
  ];
  return (
    <Tabs
      aria-label={t.landing.showcase.title}
      defaultValue="datatable"
      items={panes.map((pane, index) => ({
        id: pane.id,
        label: tabs[index]!.label,
        content: (
          <>
            <Text size="sm" color="muted" className="landing-showcase__benefit">
              {tabs[index]!.benefit}
            </Text>
            <Pane demo={pane.demo} code={pane.code} hint={tabs[index]!.hint} />
          </>
        )
      }))}
    />
  );
}
