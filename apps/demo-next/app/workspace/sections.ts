export const WORKSPACE_SECTIONS = ['overview', 'tasks', 'team', 'settings'] as const;

export type WorkspaceSection = (typeof WORKSPACE_SECTIONS)[number];

export const WORKSPACE_SECTION_LABELS: Record<WorkspaceSection, string> = {
  overview: 'Overview',
  tasks: 'Tasks',
  team: 'Team',
  settings: 'Settings'
};

export const WORKSPACE_ROUTES = [
  { path: '/workspace', label: 'Workspace' },
  { path: '/workspace/tasks', label: 'Tasks' },
  { path: '/workspace/team', label: 'Team' },
  { path: '/workspace/settings', label: 'Settings' }
];

export function isWorkspaceSection(value: string): value is WorkspaceSection {
  return (WORKSPACE_SECTIONS as readonly string[]).includes(value);
}
