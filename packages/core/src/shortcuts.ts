/**
 * Default shortcut catalogue and reserved keys.
 * Metadata only — the app or component supplies the action.
 */

import type { ShortcutProfile, ShortcutScope } from './shortcut-engine';

export interface ShortcutDefault {
  id: string;
  keys: readonly string[];
  scope: ShortcutScope;
  profile: ShortcutProfile;
  description: string;
}

export const RESERVED_KEYS: readonly string[] = [
  'Mod+C',
  'Mod+X',
  'Mod+V',
  'Mod+A',
  'Mod+S',
  'Mod+Z',
  'Mod+Shift+Z',
  'Mod+Y',
  'Mod+P',
  'Mod+F',
  'Mod+R',
  'Mod+W',
  'Mod+T',
  'Mod+N',
  'Mod+Shift+N',
  'Mod+L',
  'Mod+D',
  'Mod+Q',
  'Mod+Tab',
  'F1',
  'F5',
  'F6',
  'F11',
  'F12',
  'Tab',
  'Shift+Tab',
  'Alt+ArrowLeft',
  'Alt+ArrowRight',
  'Alt+ArrowUp',
  'Alt+ArrowDown',
  'Alt+Tab',
  'Alt+F4',
  'Alt+1',
  'Alt+2',
  'Control+PageUp',
  'Control+PageDown',
  'Meta+Space'
];

export const MINIMAL_SHORTCUTS: readonly ShortcutDefault[] = [
  {
    id: 'command.open',
    keys: ['Mod+K'],
    scope: 'global',
    profile: 'minimal',
    description: 'Open the command palette'
  },
  {
    id: 'page.search',
    keys: ['/'],
    scope: 'global',
    profile: 'minimal',
    description: 'Focus page search (outside editable fields)'
  },
  {
    id: 'shortcuts.panel',
    keys: ['?'],
    scope: 'global',
    profile: 'minimal',
    description: 'Open the shortcuts panel (outside editable fields)'
  },
  {
    id: 'sidebar.toggle',
    keys: ['Mod+\\'],
    scope: 'global',
    profile: 'minimal',
    description: 'Toggle the sidebar'
  },
  {
    id: 'overlay.close',
    keys: ['Escape'],
    scope: 'component',
    profile: 'minimal',
    description: 'Close the topmost overlay'
  },
  {
    id: 'toast.focus',
    keys: ['F8'],
    scope: 'global',
    profile: 'minimal',
    description: 'Focus the toast region'
  }
];

export const POWER_USER_SHORTCUTS: readonly ShortcutDefault[] = [
  {
    id: 'nav.dashboard',
    keys: ['g d'],
    scope: 'global',
    profile: 'power-user',
    description: 'Go to the dashboard'
  },
  {
    id: 'nav.settings',
    keys: ['g s'],
    scope: 'global',
    profile: 'power-user',
    description: 'Go to settings'
  },
  {
    id: 'nav.home',
    keys: ['g h'],
    scope: 'global',
    profile: 'power-user',
    description: 'Go home'
  },
  {
    id: 'row.next',
    keys: ['j'],
    scope: 'component',
    profile: 'power-user',
    description: 'Next row'
  },
  {
    id: 'row.previous',
    keys: ['k'],
    scope: 'component',
    profile: 'power-user',
    description: 'Previous row'
  },
  {
    id: 'item.new',
    keys: ['n'],
    scope: 'global',
    profile: 'power-user',
    description: 'Create a new item'
  },
  {
    id: 'item.edit',
    keys: ['e'],
    scope: 'component',
    profile: 'power-user',
    description: 'Edit the current item'
  },
  {
    id: 'calendar.today',
    keys: ['t'],
    scope: 'component',
    profile: 'power-user',
    description: 'Today in the scheduler'
  },
  {
    id: 'calendar.day',
    keys: ['d'],
    scope: 'component',
    profile: 'power-user',
    description: 'Day view in the scheduler'
  },
  {
    id: 'calendar.week',
    keys: ['w'],
    scope: 'component',
    profile: 'power-user',
    description: 'Week view in the scheduler'
  },
  {
    id: 'calendar.month',
    keys: ['m'],
    scope: 'component',
    profile: 'power-user',
    description: 'Month view in the scheduler'
  }
];
