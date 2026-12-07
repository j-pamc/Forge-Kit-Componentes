// Small demo-data module; imported only by the previews that use it.
import type { FilterField, FilterState } from '@forgekc/react';
import type { GanttTask } from '@forgekc/react/planning';

const GANTT_TASKS: GanttTask[] = [
  { id: 'research', name: 'Customer research', group: 'Discovery', start: '2026-11-02', end: '2026-11-06', progress: 100, color: 1, assignee: 'Maya Chen' },
  { id: 'interviews', name: 'User interviews', group: 'Discovery', start: '2026-11-09', end: '2026-11-20', progress: 90, color: 1, assignee: 'Maya Chen', dependsOn: ['research'] },
  { id: 'journey', name: 'Journey map', group: 'Design', start: '2026-11-16', end: '2026-11-20', progress: 80, color: 2, assignee: 'Leo Martins', dependsOn: ['interviews'] },
  { id: 'visual', name: 'Visual design', group: 'Design', start: '2026-11-18', end: '2026-11-25', progress: 75, color: 3, assignee: 'Leo Martins', dependsOn: ['journey'] },
  { id: 'prototype', name: 'Interactive prototype', group: 'Design', start: '2026-11-23', end: '2026-12-02', progress: 35, color: 4, assignee: 'Leo Martins', dependsOn: ['visual'] },
  { id: 'api', name: 'API contract', group: 'Delivery', start: '2026-11-16', end: '2026-11-20', progress: 40, color: 5, assignee: 'Priya Nair', dependsOn: ['journey'] },
  { id: 'frontend', name: 'Frontend build', group: 'Delivery', start: '2026-11-24', end: '2026-12-08', progress: 15, color: 6, assignee: 'Sam Okafor', dependsOn: ['prototype', 'api'] },
  { id: 'content', name: 'Help centre content', group: 'Delivery', start: '2026-11-23', end: '2026-12-04', progress: 20, color: 8, assignee: 'Noah Kim', dependsOn: ['interviews'] },
  { id: 'docs', name: 'Release notes', group: 'Delivery', start: '2026-12-07', end: '2026-12-11', progress: 0, color: 8, assignee: 'Noah Kim', dependsOn: ['api', 'content'] },
  { id: 'qa', name: 'QA and accessibility', group: 'Delivery', start: '2026-12-09', end: '2026-12-14', progress: 0, color: 7, assignee: 'Rina Sato', dependsOn: ['frontend', 'docs'] },
  { id: 'launch', name: 'Launch', group: 'Release', start: '2026-12-16', end: '2026-12-16', milestone: true, color: 'success', assignee: 'Maya Chen', dependsOn: ['qa'] },
  { id: 'retro', name: 'Retrospective', group: 'Release', start: '2026-12-18', end: '2026-12-18', color: 2, assignee: 'Sam Okafor', dependsOn: ['launch'] }
];

/** Each task links to its own page: the Open action of the details popover. */
const GANTT_PROJECT: GanttTask[] = GANTT_TASKS.map((task) => ({ ...task, href: `#${task.id}` }));

const GANTT_FILTER_FIELDS: FilterField[] = [
  { id: 'name', label: 'Task', type: 'text', get: (task: GanttTask) => task.name },
  {
    id: 'assignee',
    label: 'Assignee',
    type: 'select',
    get: (task: GanttTask) => task.assignee,
    options: [...new Set(GANTT_PROJECT.map((task) => task.assignee).filter((name): name is string => Boolean(name)))].map((name) => ({ value: name, label: name }))
  },
  {
    id: 'status',
    label: 'Status',
    type: 'select',
    get: (task: GanttTask) =>
      (task.progress ?? 0) >= 100 ? 'done' : task.end < '2026-11-27' ? 'overdue' : 'open',
    options: [
      { value: 'open', label: 'In progress' },
      { value: 'overdue', label: 'Overdue' },
      { value: 'done', label: 'Done' }
    ]
  }
];

const GANTT_FILTERS: FilterState = { search: '', filters: [] };


export { GANTT_PROJECT, GANTT_FILTER_FIELDS, GANTT_FILTERS };
