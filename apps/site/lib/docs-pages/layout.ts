import type { DocsPageDef } from '../docs';

export const page: DocsPageDef = {
  slug: 'layout',
  title: 'Layout',
  intro:
    'Stack, Grid, Container and Spacer each answer one layout question. This page states the difference in one line each, then the playground shows Stack and Grid live: change direction, gap, alignment, wrapping and columns, and the JSX below follows.',
  sections: [
    {
      id: 'one-job-each',
      title: 'One primitive, one job',
      body: 'Use one primitive per job and nest them from the outside in: Container caps the width, Grid divides it into columns and rows, Stack lines things up in one direction and Spacer pushes siblings apart. Reaching for a Grid when the content is a single row or column adds columns nobody needs.',
      bullets: [
        'Stack: one direction, row or column, with gap, alignment and optional wrapping.',
        'Grid: two dimensions; columns divide the width and the children flow into rows.',
        'Container: a maximum content width with side gutters; it does not arrange its children.',
        'Spacer: empty room that pushes items apart inside a Stack.'
      ]
    },
    {
      id: 'stack',
      title: 'Stack: one direction',
      body: 'Stack lays its children out in a single row or column. direction picks the axis, gap is a token, align sets the cross axis, justify sets the main axis and wrap lets a row break onto a new line. It never creates columns: when the content needs both axes, use Grid.',
      bullets: [
        'direction: column (default) or row.',
        'gap: none, xs, sm, md, lg or xl; md is the default.',
        'align: start, center, end, stretch or baseline. justify: start, center, end, between or around.',
        'wrap: false by default; set it on a row that must not overflow a narrow container.'
      ],
      code: `<Stack direction="row" gap="md" align="center" justify="between" wrap>
  <Text>3 selected</Text>
  <Stack direction="row" gap="sm">
    <Button variant="outline">Cancel</Button>
    <Button>Delete</Button>
  </Stack>
</Stack>`
    },
    {
      id: 'grid',
      title: 'Grid: two dimensions',
      body: 'Grid divides its own width into columns (1 to 12, default 12) and places the children into rows. GridItem adds spans, including the responsive spanSm, spanMd and spanLg steps; a plain child takes one column. A step you do not set inherits the previous one, and the breakpoints follow the Grid width, not the window.',
      code: `<Grid columns={12} gap="md">
  <GridItem span={12} spanMd={8}>Main</GridItem>
  <GridItem span={12} spanMd={4}>Side</GridItem>
</Grid>`
    },
    {
      id: 'container',
      title: 'Container: maximum width and gutters',
      body: 'Container centres its content, caps the width with size and adds side padding with padding. Sizes are sm (40rem), md (48rem), lg (64rem, default), xl (80rem) and full (no cap). Put a Stack or a Grid inside it to arrange the children.',
      code: `<Container size="md" padding="md">
  <Stack gap="lg">
    <Input label="Name" />
    <Input label="Email" />
    <Button type="submit">Save</Button>
  </Stack>
</Container>`
    },
    {
      id: 'spacer',
      title: 'Spacer: push items apart',
      body: 'Spacer is empty room with size sm, md or lg. In a row it grows and pushes the items on each side apart; in a column it adds a fixed block of space. Use it when a Stack has three or more groups; with two items, justify="between" is enough.',
      code: `<Stack direction="row" align="center">
  <Heading level={2}>Invoices</Heading>
  <Spacer />
  <Button>New invoice</Button>
</Stack>`
    },
    {
      id: 'playground',
      title: 'Live playground',
      body: 'Change the controls and the code below follows. The coloured boxes stand for any content: the colours are only here to make the layout visible. The Grid section starts with the same columns value, so you can compare one axis with two.'
    },
    {
      id: 'choosing',
      title: 'Use X when',
      bullets: [
        'Use Stack when the items line up in one row or one column, with a gap and an alignment.',
        'Use Grid when the items must line up in rows and columns, or when spans change with the width of the container.',
        'Use Container when a section needs a readable maximum width and side gutters.',
        'Use Spacer when one group must sit at the far end of a Stack, or when the space between two groups is fixed.',
        'Use a nested Stack for two groups that stay together; a Grid for a page made of cards.'
      ]
    }
  ]
};
