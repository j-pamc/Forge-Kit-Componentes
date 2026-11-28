import type { DocsPageDef } from '../docs';

export const page: DocsPageDef = {
  slug: 'accessibility',
  title: 'Accessibility',
  intro:
    'Accessibility here is a set of checks that run, not a promise: axe on pages and stories, keyboard flows in a real browser, reduced motion, forced colors, target sizes and RTL. This page lists those checks and, at the end, what has not been verified yet.',
  sections: [
    {
      id: 'what-is-enforced',
      title: 'What is enforced',
      body: 'The rules are written once and each one names the test that proves it, so the documentation cannot claim more than the repository does. The automated gates are:',
      bullets: [
        'axe-core with the WCAG 2.2 AA tags on the demo pages, in the open Dialog, DropdownMenu and Toast states, and over every built Storybook story.',
        'Real-browser keyboard flows for Radio, Checkbox, Switch, FormField, Tabs, Accordion, Dialog and DropdownMenu.',
        'Reduced motion and forced colors media emulation, target sizes, 400% zoom reflow and RTL.',
        'Every visible built-in text resolves through the texts registry; English literals in components fail a unit test.'
      ]
    },
    {
      id: 'automated-axe',
      title: 'axe on pages and stories',
      body: 'e2e/axe.spec.ts runs the same tag set on the home, About, showcase, workspace, login and error routes, light and dark. e2e/axe-states.spec.ts repeats the scan while overlays are open. Both fail on any violation. Every built story is scanned separately by scripts/audit-stories.mjs (pnpm audit:stories); the last recorded run had zero violations.',
      code: "import AxeBuilder from '@axe-core/playwright';\n\nconst TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];\n\nconst results = await new AxeBuilder({ page }).withTags(TAGS).analyze();\nexpect(results.violations.map((v) => ({ id: v.id, impact: v.impact }))).toEqual([]);"
    },
    {
      id: 'keyboard',
      title: 'Keyboard and focus',
      body: 'Composite widgets follow the APG pattern named in their spec, using roving tabindex or aria-activedescendant. e2e/keyboard.spec.ts asserts selection, disabled options, focus containment and focus return in Chromium and WebKit. Overlays share one layer stack, so Escape closes the top layer only and focus goes back to the opener.',
      code: "await trigger.focus();\nawait page.keyboard.press('ArrowDown');\n\nconst menu = page.getByRole('menu');\nawait expect(page.getByRole('menuitem', { name: /Edit project/ })).toBeFocused();\n\nawait page.keyboard.press('Escape');\nawait expect(menu).toBeHidden();\nawait expect(trigger).toBeFocused();"
    },
    {
      id: 'targets',
      title: 'Target sizes: 24 px and 44 px',
      body: 'Interactive targets are at least --fkc-hit-min, which the generated tokens set to 1.5rem (24 px) and raise to 2.75rem (44 px) under a coarse pointer. e2e/reflow-targets.spec.ts measures every interactive element and fails below 24 px; e2e/media.spec.ts reads --fkc-hit-min with touch emulation and expects 2.75rem. The value is generated, so a component cannot lower it.',
      code: "@media (pointer: coarse) {\n  :root { --fkc-hit-min: 2.75rem; }\n}"
    },
    {
      id: 'motion-and-forced-colors',
      title: 'Reduced motion and forced colors',
      body: 'The generated tokens set the fast, normal and slow durations to 1ms under prefers-reduced-motion: reduce, and e2e/media.spec.ts fails if any element with an fkc- class keeps a transition or animation above 1ms. Under forced-colors: active, packages/styles/src/base.css maps borders and the focus ring to CanvasText, ButtonBorder and Highlight, and re-adds a 2 px outline because components draw the ring with box-shadow.',
      code: "@media (forced-colors: active) {\n  :focus-visible {\n    outline: 2px solid Highlight;\n    outline-offset: 2px;\n  }\n}"
    },
    {
      id: 'rtl',
      title: 'Right-to-left',
      body: 'Layout uses logical CSS properties only, which the style lint enforces. Setting dir="rtl" on any ancestor mirrors layout, arrow keys and popups; e2e/rtl.spec.ts sets the attribute after load and checks that no page scrolls horizontally at 360 px and 1440 px, that a Select list lines up with its field, and that Tabs follow the reversed arrow keys. The direction helper is isRtl(element) in packages/react/src/dir.ts. The provider does not set lang or dir on the document; the application owns it.',
      bullets: [
        'Verified in Chromium and WebKit, the two projects enabled in e2e/playwright.config.ts.',
        'Firefox is opt-in (FKC_FIREFOX=1) and is not part of the green runs.'
      ]
    },
    {
      id: 'not-verified',
      title: 'What has not been verified',
      body: 'These are open items, stated as such in the repository. Treat them as unknown, not as passing.',
      bullets: [
        'Screen readers: the manual screen-reader script has not been run, so spoken names, order, verbosity and announcement quality are unchecked.',
        'Firefox: not verified. The Playwright project exists but is not enabled by default.',
        'Real devices and mobile assistive technology (TalkBack, VoiceOver on iOS) are not tested.',
        'Visual regression and INP in the field are not measured.',
        'Offline and partial-data states are not implemented, so their announcements are not tested either.'
      ]
    }
  ]
};
