import type { DocsPageDef } from '../docs';

export const page: DocsPageDef = {
  slug: 'contribute',
  title: 'Contribute',
  intro:
    'ForgeKC is written from scratch and its main guarantee is code provenance, so the contribution rules are part of the product. The full text is CONTRIBUTING.md in the repository; this page is the short version.',
  sections: [
    {
      id: 'license',
      title: 'License and sign-off',
      body: 'The project is MIT licensed. Contributions use the Developer Certificate of Origin: no CLA, and every commit carries a Signed-off-by line, added with git commit -s. A pull request without it fails in CI.',
      code: 'git commit -s -m "feat(button): add loading state"'
    },
    {
      id: 'clean-room',
      title: 'Clean-room rules',
      body: 'Read legal/clean-room.md before writing code. The rules that get a pull request rejected:',
      bullets: [
        'Never copy, paste or paraphrase code, CSS or tests from other design systems or component libraries.',
        'The specification comes before the code: write what the component must do, from public sources such as the W3C APG, WCAG, WHATWG and MDN.',
        'The hard components (Select editable mode, DatePicker, DataTable in grid mode, menus, Tree, drag and drop, Positioner, VirtualWindow) are implemented only from the approved spec.',
        'Code produced with an assistant is recorded in the provenance block (assistedBy), reviewed line by line, and never includes third-party code pasted into a prompt.'
      ]
    },
    {
      id: 'checklist',
      title: 'Pull request checklist',
      bullets: [
        'Signed-off-by is present.',
        'The spec was created or approved before the code, in that order of commits.',
        'The provenance block of the component.json and the spec is complete.',
        'The definition of done is met: tests, accessibility checks and size budgets all pass.',
        'Conformance is green (forgekc doctor --components) and the snippet scan finds nothing.',
        'No new runtime dependency.',
        'Tests cover unit behaviour, keyboard, ARIA with axe and the shared end-to-end cases.',
        'No loose strings; only tokens and CSS logical properties (the lint checks it).'
      ]
    },
    {
      id: 'where',
      title: 'Where things are',
      bullets: [
        'Getting started explains the packages and how they fit together.',
        'Approach explains the principles.',
        'Customizing components lists the ways to change a component.',
        'CSS variables explains the token grammar.',
        'Guides cover each framework.',
        'The Changelog records every decision that changed behaviour.'
      ]
    }
  ]
};
