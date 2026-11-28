import type { DocsPageDef } from '../docs';

export const page: DocsPageDef = {
  slug: 'browsers-devices',
  title: 'Browsers and devices',
  intro:
    'What the suite actually runs on: Chromium and WebKit in Playwright, Firefox only by opt-in and never verified, no real devices. Also the modern CSS the bundle depends on, how touch targets are sized, and how to report a defect.',
  sections: [
    {
      id: 'tested-browsers',
      title: 'Chromium and WebKit',
      body: 'The shared suite in e2e/playwright.config.ts defines two projects that run everywhere: chromium and webkit. Both point at the demo on port 3100 and the site on port 3200, which the config starts as web servers. The recorded audit runs the suite on both engines, with a few documented skips, so every behaviour described elsewhere in this documentation is verified on those two engines only. Specs adapt where the engines differ: the Popover Escape test refocuses the trigger on WebKit because Safari does not focus buttons on click, and the skip-link test is skipped on WebKit because Tab does not reach links under default Safari settings.',
      code: "// e2e/playwright.config.ts\nprojects: [\n  { name: 'chromium', use: { browserName: 'chromium' } },\n  { name: 'webkit', use: { browserName: 'webkit' } }\n]"
    },
    {
      id: 'not-verified',
      title: 'Firefox, devices and everything else not verified',
      body: 'A firefox project is added only when FKC_FIREFOX is set or CI is running, and FKC_FIREFOX_PATH can point at another executable. No Firefox run has been recorded: the Playwright Firefox build is blocked by security software on the audit machine, so the audit lists Firefox as never executed. Treat any Firefox behaviour as untested. There are no real devices either: touch, coarse pointer and small screens are emulated, and the 44 px target check runs with hasTouch and isMobile in Chromium because that combination is browser-dependent. Windows high contrast is emulated in Chromium only, because the emulation is reliable there.',
      bullets: [
        'Screen readers: the manual script was written and never run, so support is not claimed as verified.',
        'Visual regression: no tooling; the visual comparisons were manual in the browser.',
        'Native review of the pt-AO, fr and es message packs: not done. The site itself ships only English and pt-AO.'
      ],
      code: '# Opt in explicitly; nothing guarantees this passes today\nFKC_FIREFOX=1 pnpm test:e2e\nFKC_FIREFOX=1 FKC_FIREFOX_PATH="C:\\Program Files\\Mozilla Firefox\\firefox.exe" pnpm test:e2e'
    },
    {
      id: 'cascade-layers',
      title: 'Cascade layers',
      body: 'The bundle depends on cascade layers. The order is declared once, before any rule, in packages/styles/src/layers.css: reset, tokens, base, components, states. Layers give the system a stable priority without !important, and they let your own styles win: CSS you write outside any layer beats every layer regardless of specificity. That is why an override in your application CSS does not need a heavier selector.',
      code: "/* packages/styles/src/layers.css */\n@layer fkc.reset, fkc.tokens, fkc.base, fkc.components, fkc.states;\n\n/* Your CSS, unlayered: wins over the bundle. */\n.hero .fkc-button {\n  --fkc-button-radius: var(--fkc-radius-lg);\n}"
    },
    {
      id: 'has-and-logical-properties',
      title: ':has and logical properties',
      body: 'Two more selectors are load-bearing. The scroll lock uses :has to reach the root element from the open dialog: while a modal dialog is open the page behind does not scroll, and scrollbar-gutter keeps the layout from shifting. Spacing, sizing and positioning in the component CSS use logical properties, so the same rules follow dir="rtl" without a second stylesheet; the styles lint rejects physical properties. Broadcast media is capped with max-inline-size, and the base reset sits in the lowest layer so unlayered user CSS always wins.',
      code: "/* packages/styles/src/base.css */\nhtml:has(dialog:modal) {\n  overflow: hidden;\n  scrollbar-gutter: stable;\n}\n\nimg,\npicture,\nvideo,\ncanvas,\nsvg {\n  display: block;\n  max-inline-size: 100%;\n}"
    },
    {
      id: 'container-sizing',
      title: 'Container sizing',
      body: 'Responsive layout inside a component uses measurement, not the viewport. DataTable measures its own width with a ResizeObserver in a layout effect, before the first paint, so a narrow container never flashes the table: under 48rem it renders the narrow layout, under 64rem the medium one, otherwise the wide table. The Grid component uses real CSS container queries instead, with container-type inline-size and thresholds at 30rem, 48rem and 64rem in packages/styles/src/components/grid.css. Neither approach depends on a media query, so a component behaves the same in a sidebar as in a full-width page.',
      code: '// packages/react/src/DataTableEngine.tsx\nconst apply = (width: number) =>\n  setLayout(width < 48 * rootFontSize ? \'narrow\' : width < 64 * rootFontSize ? \'medium\' : \'wide\');\nconst observer = new ResizeObserver((entries) => {\n  apply(entries[0]?.contentRect.width ?? element.getBoundingClientRect().width);\n});\nobserver.observe(element);'
    },
    {
      id: 'touch-targets',
      title: 'Touch target sizing',
      body: 'Interactive targets are sized by --fkc-hit-min, generated by packages/tokens/scripts/build.mjs: 1.5rem (24 px) for fine pointers and 2.75rem (44 px) under pointer: coarse. Component minimums are composed with it, so a control never falls below the hit area even when its own size token is smaller. Two guards run: e2e/reflow-targets.spec.ts fails if any button, input, tab, checkbox, radio or navigation link measures under 24 px at 1440 px, and e2e/media.spec.ts checks that --fkc-hit-min is 2.75rem on a touch viewport in Chromium. Reflow is covered separately at 320 and 360 px and at 320x256, the equivalent of 1280x1024 at 400% zoom.',
      code: '.fkc-button {\n  min-block-size: max(var(--fkc-button-min-h), var(--fkc-hit-min));\n}\n\n@media (pointer: coarse) {\n  :root { --fkc-hit-min: 2.75rem; }\n}'
    },
    {
      id: 'report-an-issue',
      title: 'Reporting an issue',
      body: 'The repository has no issue templates and no public tracker configured, so send a report to the maintainer that names the browser project (chromium, webkit or the opt-in firefox), the viewport width and whether the pointer is fine or coarse. If you have the repository, the fastest report is a failing Playwright spec in e2e/ that reproduces the defect, together with the command that runs it. Contributions follow CONTRIBUTING.md: a spec before the code, signed commits for the DCO, and no third-party code pasted in.',
      bullets: [
        'State the project and viewport; a desktop-only defect may be a container-width defect.',
        'Include the command and the failing assertion, not only a screenshot.',
        'Report Firefox and real-device findings as observations, since neither is covered by the suite.'
      ]
    }
  ]
};
