/**
 * The deterministic data behind the DataTable showcase.
 *
 * A fixed seed and a fixed day keep the server and the client in agreement, so the
 * table renders the same 200 rows and the same relative due dates on both sides.
 */

export const TASK_STATUSES = ['Todo', 'In progress', 'Review', 'Done'] as const;
export const TASK_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'] as const;
export const TASK_TEAMS = ['Platform', 'Design', 'Growth', 'Operations', 'Data'] as const;
export const TASK_TAGS = [
  'api',
  'a11y',
  'analytics',
  'billing',
  'design-system',
  'frontend',
  'infrastructure',
  'mobile',
  'security',
  'testing'
] as const;

export type ProjectStatus = (typeof TASK_STATUSES)[number];
export type ProjectPriority = (typeof TASK_PRIORITIES)[number];
export type ProjectTeam = (typeof TASK_TEAMS)[number];

export interface TaskOwner {
  name: string;
  initials: string;
}

export interface ProjectTask {
  id: string;
  title: string;
  owner: TaskOwner;
  team: ProjectTeam;
  status: ProjectStatus;
  priority: ProjectPriority;
  /** ISO calendar day, for sorting and for the date filter. */
  due: string;
  points: number;
  progress: number;
  tags: string[];
  active: boolean;
  description: string;
}

export const TASK_OWNERS: readonly TaskOwner[] = [
  { name: 'Maya Chen', initials: 'MC' },
  { name: 'Jonas Weber', initials: 'JW' },
  { name: 'Priya Nair', initials: 'PN' },
  { name: 'Lucas Moreau', initials: 'LM' },
  { name: 'Sofia Rossi', initials: 'SR' },
  { name: 'Ethan Brooks', initials: 'EB' },
  { name: 'Amara Okafor', initials: 'AO' },
  { name: 'Noah Kim', initials: 'NK' }
];

/** The person the "My tasks" quick filter follows. */
export const CURRENT_OWNER = TASK_OWNERS[0]!;

/** The showcase's "today": a constant so the markup does not change between renders. */
export const PROJECT_TODAY = '2026-11-26';

const DAY_MS = 24 * 60 * 60 * 1000;
const ACTIONS = [
  'Ship',
  'Refine',
  'Audit',
  'Polish',
  'Plan',
  'Migrate',
  'Document',
  'Test',
  'Redesign',
  'Instrument',
  'Harden',
  'Automate'
];
const OBJECTS = [
  'the onboarding flow',
  'the billing export',
  'the mobile navigation',
  'search filters',
  'API tokens',
  'empty states',
  'the design tokens',
  'the audit log',
  'the invites flow',
  'the analytics dashboard',
  'the notification centre',
  'the import pipeline'
];
const CONTEXTS = [
  'for the launch',
  'before the sprint review',
  'for enterprise accounts',
  'across all workspaces',
  'in the new shell',
  'for the mobile app',
  'for the admin console',
  'for the public API'
];

/** Mulberry32: tiny, seeded and repeatable, so no Math.random runs while rendering. */
function seedRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

const isoFromOffset = (offset: number): string =>
  new Date(Date.UTC(2026, 10, 26) + offset * DAY_MS).toISOString().slice(0, 10);

/** Calendar-day difference between a row's due date and the showcase's today. */
export function dueInfo(iso: string): { label: string; overdue: boolean; days: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return { label: iso, overdue: false, days: 0 };
  const due = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const today = Date.UTC(2026, 10, 26);
  const days = Math.round((due - today) / DAY_MS);
  if (days === 0) return { label: 'today', overdue: false, days };
  if (days === 1) return { label: 'tomorrow', overdue: false, days };
  if (days === -1) return { label: 'yesterday', overdue: true, days };
  if (days > 1) return { label: `in ${days} days`, overdue: false, days };
  return { label: `${Math.abs(days)} days overdue`, overdue: true, days };
}

const roundToFive = (value: number): number => Math.min(100, Math.max(0, Math.round(value / 5) * 5));

function buildTasks(count: number): ProjectTask[] {
  const random = seedRandom(0x5eed_2026);
  const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)]!;

  return Array.from({ length: count }, (_, index) => {
    const action = ACTIONS[index % ACTIONS.length]!;
    const object = OBJECTS[Math.floor(index / ACTIONS.length) % OBJECTS.length]!;
    const context = CONTEXTS[Math.floor(index / (ACTIONS.length * OBJECTS.length)) % CONTEXTS.length]!;
    const title = `${action} ${object} ${context}`;
    const owner = pick(TASK_OWNERS);
    const team = pick(TASK_TEAMS);
    const status = pick(TASK_STATUSES);
    const priority = pick(TASK_PRIORITIES);
    const points = pick([1, 2, 3, 5, 8, 13] as const);
    const progress =
      status === 'Done'
        ? 100
        : status === 'Review'
          ? roundToFive(70 + random() * 30)
          : status === 'In progress'
            ? roundToFive(25 + random() * 60)
            : roundToFive(random() * 15);
    const tagCount = 1 + Math.floor(random() * 3);
    const tags: string[] = [];
    while (tags.length < tagCount) {
      const tag = pick(TASK_TAGS);
      if (!tags.includes(tag)) tags.push(tag);
    }
    const due = isoFromOffset(-18 + Math.floor(random() * 70));
    const active = random() > 0.14;

    return {
      id: `TASK-${String(index + 1).padStart(3, '0')}`,
      title,
      owner,
      team,
      status,
      priority,
      due,
      points,
      progress,
      tags,
      active,
      description: `${owner.name} is coordinating ${object.replace(/^the /, '')} with the ${team} team. The task is ${status.toLowerCase()} at ${progress}% and touches ${tags.join(', ')}. It is due ${dueInfo(due).label} and is ${active ? 'active' : 'paused'}.`
    };
  });
}

/** 200 project tasks, always the same 200 tasks. */
export const projectTasks: readonly ProjectTask[] = buildTasks(200);

/** Priority order for sorting and for the showcase's sort comparator. */
export const PRIORITY_RANK: Record<ProjectPriority, number> = {
  Low: 0,
  Medium: 1,
  High: 2,
  Urgent: 3
};

/** Status order for sorting; the table's filter still works with the readable strings. */
export const STATUS_RANK: Record<ProjectStatus, number> = {
  Todo: 0,
  'In progress': 1,
  Review: 2,
  Done: 3
};
