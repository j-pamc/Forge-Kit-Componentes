import type { DocsPageDef } from '../docs';

export const page: DocsPageDef = {
  slug: 'layout-breakpoints',
  title: 'Layout and breakpoints',
  intro:
    'Layout in ForgeKC belongs to the container, not the viewport. The shell builds the page frame, Grid and GridItem react to their own width, and DataTable measures itself and becomes a card list in a narrow panel. This page lists the real props, the widths at which each change happens and the 320px rule the end-to-end suite enforces.',
  sections: [
    {
      id: 'responsive-by-container',
      title: 'Components respond to their container',
      body: 'Every layout primitive sets min-inline-size: 0 and lets its parent decide the width; fixed sizes exist only for intrinsic elements such as icons, avatars and spinners. Grid is the explicit container-query context: packages/styles/src/components/grid.css sets container-type: inline-size on .fkc-grid, and GridItem spans change at 30rem, 48rem and 64rem of the Grid width. DataTable does not use a container query: packages/react/src/DataTableEngine.tsx measures its own box with a ResizeObserver inside useLayoutEffect, so it decides before the first paint, and converts 48rem and 64rem with the computed root font size. Viewport media queries are limited to the shell, Sidebar, Navbar, Dialog and preference queries. A table in a 400px panel on a 1920px monitor is narrow, whatever the window says.',
      code: '.fkc-grid {\n  display: grid;\n  grid-template-columns: repeat(var(--fkc-grid-columns, 12), minmax(0, 1fr));\n  container-type: inline-size;\n  container-name: fkc-grid;\n}'
    },
    {
      id: 'width-scale',
      title: 'The width scale',
      body: 'The reference scale runs from xs to 2xl. It is a naming convention, not a token tier: packages/tokens/src/tokens.json has no breakpoint group, and every threshold is a rem literal in component CSS. Three widths do the work: 30rem, 48rem and 64rem. A fourth, 40rem, caps Dialog and Pagination. The values are container widths where a container query or a measurement applies, and viewport widths in the shell and navigation rules.',
      bullets: [
        'xs: below 30rem, a very narrow panel.',
        'sm: 30 to 47.99rem, mobile or a narrow panel.',
        'md: 48 to 63.99rem, tablet or a medium panel.',
        'lg: 64 to 79.99rem, laptop.',
        'xl: 80 to 95.99rem, desktop.',
        '2xl: 96rem and more.'
      ]
    },
    {
      id: 'app-shell',
      title: 'AppShell',
      body: 'AppShell is the one component whose layout follows the viewport. packages/react/src/AppShell.tsx renders a 100dvh grid with three rows (header, body, footer); the body is itself a grid whose areas depend on the nodes you pass. A sidebar becomes a real column at 48rem and above, and an aside gets its own column at 64rem and above. Below those widths the sidebar and aside stack above and below main. Only the matching data attributes are rendered: data-fkc-sidebar, data-fkc-aside and data-fkc-sticky. A collapsed Sidebar shrinks the column to 4rem through a :has selector instead of keeping the full token width. The header is rendered only when header or navbar is passed, main always renders with mainId, and the skip links come first in DOM order.',
      code: '<AppShell\n  navbar={<Navbar brand="ForgeKC" />}\n  sidebar={<Sidebar items={items} persist="docs" />}\n  aside={<HelpPanel />}\n  footer={<Footer />}\n  skipLinks={[{ href: \'#main\', label: \'Skip to content\' }]}\n>\n  <Container size="xl">\n    <PageContent />\n  </Container>\n</AppShell>'
    },
    {
      id: 'container-grid-stack',
      title: 'Container, Grid, GridItem and Stack',
      body: 'Container is a centred maximum width: sm 40rem, md 48rem, lg 64rem (the default), xl 80rem, and full removes the cap; padding takes none, sm, md (default) or lg. Grid takes columns (default 12, forced to at least 1) and gap (none, xs, sm, md, lg or xl, default md); the gaps map to space tokens from zero to six. GridItem takes span, spanSm, spanMd and spanLg, each clamped to at least 1, and a step that is not given inherits the previous one. The breakpoints are the Grid container widths 30rem, 48rem and 64rem. Responsive columns and gap on Grid itself follow the nearest Container, Stack or outer Grid instead, since a container cannot query its own size: place a responsive Grid inside one of them. Stack is the one-dimensional equivalent: direction row or column (default column), the same gap scale, align start, center, end, stretch or baseline, justify start, center, end, between or around, and wrap.',
      code: '<Container size="xl" padding="lg">\n  <Grid columns={12} gap="lg">\n    <GridItem span={12} spanSm={6} spanLg={4}>\n      <Card header="Requests" />\n    </GridItem>\n    <GridItem span={12} spanSm={6} spanLg={8}>\n      <Card header="Activity" />\n    </GridItem>\n  </Grid>\n\n  <Stack direction="row" gap="sm" align="center" justify="between" wrap>\n    <Text>Last update</Text>\n    <Button size="sm">Refresh</Button>\n  </Stack>\n</Container>'
    },
    {
      id: 'data-table-layout',
      title: 'DataTable measures itself',
      body: 'DataTable compares its own width with 48rem and 64rem, so the same table is wide on a laptop and narrow in a side panel. Below 48rem it renders a list of cards and keeps only the columns whose priority is 3 or lower; 3 is also the default priority. A column with priority 1 becomes the card title, and when no column declares it the first card column does. In this layout the sort control becomes a select and the filter panel opens in a side-placed Dialog. Between 48rem and 64rem the table stays but priority 4 and 5 columns are hidden, and the filter panel opens inline. From 64rem every column is shown. The server always renders the wide table, which is a known limit.',
      code: 'const columns: DataTableColumn<Request>[] = [\n  { id: \'name\', header: \'Name\', cell: (row) => row.name, priority: 1, sortable: true },\n  { id: \'status\', header: \'Status\', cell: (row) => row.status, filterable: true },\n  { id: \'updated\', header: \'Updated\', cell: (row) => row.updated, priority: 4 }\n];\n\n<DataTable columns={columns} data={rows} getRowId={(row) => row.id} />;'
    },
    {
      id: 'no-horizontal-scroll',
      title: 'No horizontal scroll from 320px',
      body: 'A page never scrolls horizontally at 320px, the width of a 400% zoom on a 1280px screen. e2e/reflow-targets.spec.ts checks 320px and 360px on the demo showcase, the workspace, the login page and four site routes by comparing documentElement.scrollWidth with clientWidth, and e2e/media.spec.ts repeats the check at 320x256. The structure that makes it hold: every flex or grid container that receives components sets min-inline-size: 0 and min-block-size: 0, which AppShell, Grid and Stack do; text-like fields are capped by --fkc-field-max-w at 32rem unless fullWidth is set; and wide data moves to cards or a side-placed Dialog instead of a horizontal scroller.',
      code: 'const overflow = await page.evaluate(\n  () => document.documentElement.scrollWidth - document.documentElement.clientWidth\n);\nexpect(overflow).toBeLessThanOrEqual(0);'
    },
    {
      id: 'limits',
      title: 'Limits',
      body: 'The widths are literals, so changing the scale means editing component CSS, not a token. The end-to-end suite runs on Chromium and WebKit, configured in e2e/playwright.config.ts; Firefox is opt-in and not verified, and no real device is used. Reflow is checked on seven routes at two widths and at 320x256, not on every component page. The audit records the pre-hydration DataTable overflow as the remaining layout issue: the client measures before paint, but the server HTML always contains the wide table.'
    }
  ]
};
