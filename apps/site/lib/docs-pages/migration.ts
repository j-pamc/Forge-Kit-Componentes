import type { DocsPageDef } from '../docs';

export const page: DocsPageDef = {
  slug: 'migration',
  title: 'Migration',
  intro:
    'There is nothing to migrate from yet: ForgeKC has no published release, so no version has been replaced. This page records the compatibility rules that will govern future upgrades, what is specified but not built yet, and what you can do today to make an upgrade easy.',
  sections: [
    {
      id: 'current-state',
      title: 'Where things stand',
      body: 'The packages are at version 0.0.0 in the repository, and a 0.x release may break between minor versions. Nothing has been released, so no upgrade path, codemod or deprecation notice exists. When the first release is published, this page will list each breaking change with its fix.'
    },
    {
      id: 'rules',
      title: 'The compatibility rules',
      body: 'After 1.0 the project follows semantic versioning with a broad definition of the public contract. A major version is needed for any breaking change in the API or in the classes, attributes and tokens, and a minor version adds components and props.',
      bullets: [
        'Component props, events and slots are public.',
        'CSS class names, parts and state attributes (data-fkc-*) are public.',
        'Token names (--fkc-*) are public; token values may change in a minor version.',
        'Every breaking change gets a description, a changelog entry and, where a rename can be automated, a codemod.'
      ]
    },
    {
      id: 'planned-tooling',
      title: 'Planned tooling, not built yet',
      body: 'A planned CLI would describe an update command that plans a change, shows a diff, applies it with a three-way merge and runs codemods when crossing a major version. That CLI is not part of the repository packages yet, so the Guides page describes it as the intended workflow. Until it exists, an upgrade is a manual step: read the changesets between your version and the new one and apply the notes by hand.'
    },
    {
      id: 'prepare-today',
      title: 'Make a future upgrade easy',
      body: 'These habits cost little now and remove most of the work later.',
      bullets: [
        'Pin the exact version of every @forgekc package and upgrade all of them together; they are released as one group.',
        'Style through tokens and the documented component props, not through internal class names or DOM structure.',
        'Import from the package entry points only; deep imports into dist are not public.',
        'Keep your overrides in one place, for example a wrapper that sets component tokens, so a renamed token is one edit.',
        'Run your own end-to-end and accessibility checks after each upgrade; the project runs its own with Playwright and axe, but not against your screens.'
      ],
      code: '/* one place for overrides */\n.brand {\n  --fkc-color-primary: #0b5fff;\n  --fkc-button-radius: var(--fkc-radius-lg);\n}'
    },
    {
      id: 'limits',
      title: 'Limits',
      body: 'No upgrade has been performed with this system yet, so the rules above are commitments and not experience. The update command and the codemods are specified, not implemented. See the Changelog page for how releases will be recorded.'
    }
  ]
};
