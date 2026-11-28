import type { DocsPageDef } from '../docs';

export const page: DocsPageDef = {
  slug: 'shortcuts',
  title: 'Keyboard shortcuts',
  intro:
    'Every configurable keyboard action has a stable id and a default chord. Remap actions for the whole application through the provider, or for one component instance through its shortcuts prop. Focus-scoped actions run only while focus is inside that instance; ARIA arrow navigation is never configurable.',
  sections: [
    {
      id: 'global',
      title: 'Remap globally',
      body: 'ForgeKCProvider builds the shortcut engine from config.shortcuts. Use overrides to change the chords of full ids, disabled to switch actions off, and profile/conflictStrategy for the engine itself. A false value in overrides also disables an id.',
      code: `<ForgeKCProvider
  config={{
    shortcuts: {
      profile: 'minimal',
      overrides: {
        'DataTable.selectAll': ['Mod+Shift+A'],
        'RichTextEditor.save': ['Mod+Shift+S'],
        'Command.open': false
      },
      disabled: ['DataTable.export']
    }
  }}
>
  <App />
</ForgeKCProvider>`
    },
    {
      id: 'instance',
      title: 'Remap or disable one instance',
      body: 'Components that own configurable actions accept a shortcuts prop keyed by action name. It takes precedence over the provider: pass a chord (or an array of alternative chords) to remap, or false to disable just that action in that instance.',
      code: `<RichTextEditor shortcuts={{ bold: false, save: 'Mod+Shift+S' }} label="Notes" />
<Tree shortcuts={{ expandAll: false }} nodes={nodes} label="Files" />`
    },
    {
      id: 'scope',
      title: 'Scopes and help panels',
      body: 'Component actions default to scope focus: they run only while focus is inside that component. Command.open, Sidebar.toggle and Toast.focus are global; every other action, including the FileExplorer rename and delete keys, only acts while focus is inside its component, so Delete and F2 keep their normal meaning elsewhere on the page. useComponentShortcuts registers actions as <Component>.<action> and reports conflicts; useShortcutList returns every registered action with its effective keys, including disabled ones, for a help panel such as ShortcutPanel.',
      bullets: [
        'Instance shortcuts win over config.shortcuts.overrides, which win over disabled, which win over the defaults.',
        'false disables an action; an empty string or empty array does too.',
        'Conflicts between two enabled actions in the same scope are reported by the hook and by the engine.',
        'Use Mod in bindings: it is Ctrl on Windows/Linux and Cmd on macOS.'
      ],
      code: `import { useComponentShortcuts, useShortcutList } from '@forgekc/react';

const { active, conflicts } = useComponentShortcuts(
  'DataTable',
  { selectAll: { keys: 'Mod+A', handler: toggleAll } },
  shortcuts
);`
    },
    {
      id: 'ids',
      title: 'Action ids and default keys',
      body: 'These are all configurable ids today. Arrow keys used by ARIA patterns (grids, trees, calendars and drag targets) are deliberately absent: they must keep working as specified.',
      code: `Component / action id                          Default keys          Scope
--------------------------------------------------------------------------
DataTable.selectAll                           Mod+A                 focus
DataTable.export                              Mod+Shift+E           focus
DataTable.focusSearch                         Mod+Shift+F           focus
DataTable.toggleDensity                       Mod+Shift+D           focus
Kanban.moveCardLeft                           Mod+Shift+ArrowLeft   focus
Kanban.moveCardRight                          Mod+Shift+ArrowRight  focus
Kanban.addCard                                Mod+Alt+N             focus
Scheduler.today                               Mod+Shift+T           focus
Scheduler.next                                Mod+Shift+ArrowDown   focus
Scheduler.previous                            Mod+Shift+ArrowUp     focus
Scheduler.viewDay                             Mod+Alt+1             focus
Scheduler.viewWeek                            Mod+Alt+2             focus
Scheduler.viewMonth                           Mod+Alt+3             focus
Gantt.today                                   Mod+Shift+G           focus
Gantt.zoomIn                                  Mod+Alt+=             focus
Gantt.zoomOut                                 Mod+Alt+-             focus
Tree.expandAll                                Mod+Alt+E             focus
Tree.collapseAll                              Mod+Alt+C             focus
RichTextEditor.bold                           Mod+B                 focus
RichTextEditor.italic                         Mod+I                 focus
RichTextEditor.underline                      Mod+U                 focus
RichTextEditor.link                           Mod+K                 focus
RichTextEditor.save                           Mod+S                 focus
RichTextEditor.source                         Mod+Shift+S           focus
FileExplorer.rename                           F2                    focus
FileExplorer.delete                           Delete                focus
FileExplorer.newFolder                        Mod+Alt+F             focus
Sidebar.toggle                                Mod+\\              global
Toast.focus                                   F8                    global
Command.open                                  Mod+K                 global`
    },
    {
      id: 'fixed',
      title: 'Navigation keys stay fixed',
      body: 'Keys that move focus or the selection inside a widget are part of its ARIA pattern: arrows, Home, End, PageUp and PageDown, Enter and Space on the focused item, Escape to close or dismiss, and Tab. Screen reader and keyboard users depend on them, so they are not listed above and cannot be remapped or disabled. Only the actions that do something beyond navigation (copy, move a card, rename, collapse the sidebar, focus a region) take a configurable chord.'
    }
  ]
};
