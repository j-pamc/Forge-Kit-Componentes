import type { DocsPageDef } from '../docs';

export const page: DocsPageDef = {
  slug: 'layout-grid',
  title: 'Layout: grid, columns, gutters and spacing',
  intro:
    'A practical chapter on laying out a page with Container, Grid, GridItem, Stack and Spacer: how many columns to use, how wide the gutters are, how spacing maps to tokens and which recipe fits which job. Every recipe below uses only the real props of those components, and none of them needs custom CSS.',
  sections: [
    {
      id: 'pick-the-primitive',
      title: 'Pick the right primitive',
      body: 'Use one primitive per job and nest them from the outside in: Container caps the width, Grid divides it into columns, Stack lines things up in one direction and Spacer pushes siblings apart. Reaching for a Grid when the content is a single row or column adds columns nobody needs.',
      bullets: [
        'Container: a centred maximum width with side padding. Sizes sm (40rem), md (48rem), lg (64rem, default), xl (80rem) and full (no cap).',
        'Grid and GridItem: two-dimensional layout with a 12-column default and spans that change with the Grid width.',
        'Stack: one dimension, row or column, with gap, alignment and optional wrapping.',
        'Spacer: empty room. In a row it grows and pushes the items on each side apart; in a column it adds a fixed block of space (sm, md or lg).'
      ]
    },
    {
      id: 'columns-and-spans',
      title: 'Columns and spans',
      body: 'Grid has 12 columns unless you pass columns. A GridItem takes span (the default, used from the first width), spanSm, spanMd and spanLg, which apply from 30rem, 48rem and 64rem of the Grid itself, not of the window. A step you do not set inherits the previous one, so you only write the widths where something changes. Twelve divides evenly by 2, 3, 4 and 6, which is why it is the default.',
      code: '// Full width on narrow, two across from 30rem, three across from 64rem\n<Grid>\n  <GridItem span={12} spanSm={6} spanLg={4}><Card header="Requests">…</Card></GridItem>\n  <GridItem span={12} spanSm={6} spanLg={4}><Card header="Errors">…</Card></GridItem>\n  <GridItem span={12} spanSm={12} spanLg={4}><Card header="Latency">…</Card></GridItem>\n</Grid>'
    },
    {
      id: 'recipes',
      title: 'Recipes',
      body: 'Four layouts cover most screens. Copy the one that matches and change the content, not the structure.',
      code: '// 1. Main content and a side panel (8 + 4)\n<Grid>\n  <GridItem span={12} spanMd={8}><Article /></GridItem>\n  <GridItem span={12} spanMd={4}><Summary /></GridItem>\n</Grid>\n\n// 2. Four equal cards (1, 2 then 4 across)\n<Grid>\n  {stats.map((stat) => (\n    <GridItem key={stat.id} span={12} spanSm={6} spanLg={3}>\n      <StatCard {...stat} />\n    </GridItem>\n  ))}\n</Grid>\n\n// 3. A toolbar: title on the start side, actions on the end side\n<Stack direction="row" align="center" wrap>\n  <Heading level={2}>Invoices</Heading>\n  <Spacer />\n  <Button>Export</Button>\n  <Button>New invoice</Button>\n</Stack>\n\n// 4. A form column with a readable width\n<Container size="sm">\n  <Stack gap="lg">\n    <Input label="Name" />\n    <Input label="Email" />\n    <Button type="submit">Save</Button>\n  </Stack>\n</Container>'
    },
    {
      id: 'gutters-and-spacing',
      title: 'Gutters and spacing',
      body: 'Grid and Stack share one gap scale that maps to the space tokens, so a gutter is always a token and never a pixel value. Pick the gap by how related the items are: closer for things that belong together, wider for separate blocks. Container padding is separate and only affects the sides.',
      bullets: [
        'none: 0. Items touch; use it for joined controls.',
        'xs: 0.25rem (--fkc-space-1). Icon and label.',
        'sm: 0.5rem (--fkc-space-2). Buttons in a row.',
        'md: 0.75rem (--fkc-space-3). The default for Grid and Stack: cards and fields.',
        'lg: 1rem (--fkc-space-4). Sections of a form.',
        'xl: 1.5rem (--fkc-space-6). Large page blocks.'
      ],
      code: '<Stack gap="xs" direction="row" align="center">\n  <Icon name="info" />\n  <Text>Saved</Text>\n</Stack>\n\n<Grid gap="xl">\n  <GridItem span={12} spanMd={6}><Panel /></GridItem>\n  <GridItem span={12} spanMd={6}><Panel /></GridItem>\n</Grid>'
    },
    {
      id: 'alignment',
      title: 'Alignment and wrapping',
      body: 'Stack aligns across the axis with align (start, center, end, stretch, baseline) and along it with justify (start, center, end, between, around). Set wrap on a row so that it breaks onto a second line in a narrow container instead of overflowing; the page must never scroll sideways. Use justify="between" for two items and a Spacer when there are three or more groups.',
      code: '<Stack direction="row" gap="sm" align="baseline" justify="between" wrap>\n  <Text>3 selected</Text>\n  <Stack direction="row" gap="sm">\n    <Button variant="outline">Cancel</Button>\n    <Button>Delete</Button>\n  </Stack>\n</Stack>'
    },
    {
      id: 'common-mistakes',
      title: 'Common mistakes',
      bullets: [
        'Spans that do not add up to the columns: a row of 6 + 5 leaves a hole, and 6 + 8 wraps. Count the spans of each row.',
        'Using spanMd to react to the window: the spans follow the Grid width, so a Grid inside a narrow panel on a wide screen stays in its one-column layout.',
        'Wrapping every block in a Container: use one Container per page section; nested ones only add padding.',
        'A fixed width on a child: it breaks the 320px rule. Let the parent decide, and cap long text with a Container size instead.',
        'Spacer in a row without align: the pushed items stay at the top when their heights differ; add align="center".'
      ]
    },
    {
      id: 'limits',
      title: 'Limits',
      body: 'The Grid breakpoints (30rem, 48rem and 64rem) are fixed in the component CSS and cannot be changed per instance. Grid has no automatic placement by minimum card width; you choose the spans. Spacer takes only three sizes, and anything between them is a Stack gap. See Layout and breakpoints for how the shell, Sidebar and DataTable react to width.'
    }
  ]
};
