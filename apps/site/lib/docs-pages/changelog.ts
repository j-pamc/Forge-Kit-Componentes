import type { DocsPageDef } from '../docs';

export const page: DocsPageDef = {
  slug: 'changelog',
  title: 'Changelog',
  intro:
    'ForgeKC has not been published to npm yet, so there is no released version and no release notes to read. This page says how changes will be recorded once a release exists and summarises what the repository contains today, by area, taken from the commit history of the first weeks of work.',
  sections: [
    {
      id: 'status',
      title: 'No release yet',
      body: 'The five packages (@forgekc/tokens, styles, core, behaviors and react) are at version 0.0.0 in the repository and are versioned together. The first npm release is pending the trademark and domain checks listed on the Status page. Until then, everything below is unreleased, and nothing in it carries a compatibility promise beyond the pre-1.0 rule: a 0.x minor version may include breaking changes.'
    },
    {
      id: 'how-changes-are-recorded',
      title: 'How changes will be recorded',
      body: 'Each pull request that changes a package adds a short Markdown changeset that names the packages and the bump (patch, minor or major) and describes the change for users. On release, the changesets are turned into the version bump and the per-package CHANGELOG files. The packages are released together and published with provenance.',
      code: '---\n"@forgekc/react": minor\n"@forgekc/styles": minor\n---\n\nAdd the `orientation` prop to Menubar.'
    },
    {
      id: 'what-counts-as-breaking',
      title: 'What counts as breaking',
      body: 'The public contract is the component props, the CSS classes, parts and state attributes, and the token names. Renaming or removing any of them is a major change after 1.0, and it is listed with a migration note. See the Migration page for the rules.'
    },
    {
      id: 'unreleased',
      title: 'Unreleased: what exists today',
      bullets: [
        'Foundations (7 to 8 November): DTCG tokens with light, dark, high contrast and density; the layered CSS bundle; the Provider and the pre-paint theme script; Button and Input built from specs; the Playwright, axe and Storybook setup; four site locales.',
        'Overlays and navigation (8 to 9 November): Dialog with its alert and side-placement modes, Tabs, Accordion, Breadcrumb, Pagination and the roving-focus and typeahead primitives.',
        'Data and layout (9 to 11 November): DataTable with sorting, pagination, selection, grid keyboard, expansion and bulk actions; Stack, Grid, GridItem and Container; the Resizable splitter.',
        'Internationalisation and shortcuts (12 November): the message registry, language packs for Portuguese (Angola), French and Spanish, and the shortcut engine with profiles and conflict checks.',
        'Documentation (12 to 14 November): the generated API tables, live examples and configuration matrix for every component, the guides for Next.js, Vite and webpack, and the layout chapter.',
        'Levels B and C (13 to 14 November): the Level B and Level C components of the inventory, from Chip, Slider and Stepper to Kanban, Scheduler, Gantt, RichTextEditor and ShortcutPanel.',
        'API consolidation (15 November): DataTable moved to a smaller props API (data as an array or a loader, one query object, actions that return promises and reload the table, grouped options); shared hint, error and required props for the form controls are being added; the work is tracked in the backlog.',
        'Visual lot, V1 (17 November): Charts was rebuilt on a table of rows (data, x, y, series, axes) with Scale for ticks and sampling, new donut, scatter and combo types, loading and error states and CSV and SVG export, and the compact chart mode was added; Charts now ships in the @forgekc/react/charts entry and left the main entry, which is a breaking change before any release.',
        'Visual lot, V4a (17 November): the read-only Flow modes were added to the diagrams entry, with a shared model, JSON and BPMN 2.0 XML import and export, a validation panel, and the state of a run drawn on the nodes and lines. The diagram core gained node shapes, outlines and line states, and its focus and selection outline now has a real thickness (it used a token that did not exist). The diagrams entry is budgeted separately.',
        'Visual lot, V4b (19 November): the editable Flow mode was added, in its own flow-editor entry, to edit a flow model, with undo and redo, live validation and a keyboard alternative for every pointer action; the diagram core can now move its nodes (onNodeMove) and refit only on demand (fitKey).',
        'Visual lot, V2 (17 November): Kanban gained swimlanes, DragSession drags with a drop index, optimistic moves with Undo, readOnly and renderCard, and Gantt gained a working-day calendar, the critical path with slack, conflict and cycle reporting, a splitter and DragSession bar drags; both now ship in the @forgekc/react/planning entry and left the main entry, which is a breaking change before any release.',
        'Visual lot, V3 (17 November): the diagram core (GraphLayout, PanZoom, orthogonal routing, minimap, SVG, PNG and JSON export, a text alternative) was added and the hierarchy modes were rebuilt on it, with the mind-map mode new; they ship in the @forgekc/react/diagrams entry and the old hierarchy names left the main entry, which is a breaking change before any release.',
        'Package builds (14 November): relative imports in dist now carry file extensions, so webpack 5 and Node can import the packages directly.'
      ]
    },
    {
      id: 'audit',
      title: 'The November quality audit',
      body: 'The audit of November 2026 is recorded in the changelog. It fixed the density, coarse-pointer and reduced-motion tokens, the focus ring in forced colors, the scroll lock of modal dialogs and several keyboard details, and it added fullWidth on fields, virtual lists and the DialogProvider, among others.'
    },
    {
      id: 'limits',
      title: 'Limits',
      body: 'This summary groups the work by area and date; it is not a list of every change, and the dates are those of the commits. Per-version notes will exist only after the first release. The full history is the git log of the repository.'
    }
  ]
};
