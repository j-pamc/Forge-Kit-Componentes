import type { DocsPageDef } from '../docs';

export const page: DocsPageDef = {
  slug: 'typography',
  title: 'Typography',
  intro:
    'Text for sentences, Heading for titles, and one shared set of sizes, weights and colours for both. Every sample below is live and follows the current light or dark theme.',
  sections: [
    {
      id: 'scale',
      title: 'The type scale',
      body: 'One scale covers everything from small labels to large display text. Each row shows the same sentence at a real size, with the size in rem and pixels and its line height. The numbers are read from the browser, so they always match what you see.'
    },
    {
      id: 'text',
      title: 'Text or Heading',
      body: 'Use Text for sentences, captions and labels. Use Heading for the title of a section. The element says what the words are; the size only says how much attention they should get.',
      code: '<Text size="sm" color="muted">Updated 3 minutes ago</Text>\n<Heading level={2}>Project settings</Heading>'
    },
    {
      id: 'heading',
      title: 'Level and size',
      body: 'A heading has a level, its place in the page, and a size, how big it looks. When a section should look smaller, keep its level and change only the size.',
      code: '<Heading level={3}>Settings</Heading>\n<Heading level={3} size="sm">Advanced</Heading>'
    },
    {
      id: 'heading-order',
      title: 'Heading order',
      body: 'Choose the level from the page outline, not from the font size.',
      bullets: [
        'One h1 per page; start sections at h2 and nest from there.',
        'Do not skip levels: an h2 may contain an h3, not an h4.',
        'size changes appearance only; the element still exposes its level to assistive technology.',
        'The default scale is h1 4xl, h2 3xl, h3 2xl, h4 xl, h5 lg and h6 md.'
      ]
    },
    {
      id: 'code',
      title: 'Code',
      body: 'Use Code for a command, a value or a short piece of text inside a sentence.',
      code: '<Text as="span">Run <Code>pnpm build</Code> before the release.</Text>'
    },
    {
      id: 'kbd',
      title: 'Keyboard shortcuts',
      body: 'Use Kbd to show a shortcut. Mod appears as ⌘ on a Mac and as Ctrl everywhere else.',
      code:
        "<Kbd keys={['Mod', 'K']} />\n<Kbd keys={['Mod', 'K']} platform=\"mac\" />\n<Kbd keys={['Shift', 'Enter']} />"
    },
    {
      id: 'links',
      title: 'Links',
      body: 'Use Link for navigation. An external link opens in a new tab and gets an arrow. A link you already have can keep its own behaviour.',
      code:
        '<Link href="#scale">Jump to the scale</Link>\n<Link href="https://example.com" external>Example</Link>\n<Link href="#scale" asChild>\n  <RouterLink href="#scale">Projects</RouterLink>\n</Link>'
    }
  ]
};
