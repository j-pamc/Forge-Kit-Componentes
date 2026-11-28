import type { DocsPageDef } from '../docs';

export const page: DocsPageDef = {
  slug: 'motion-and-rtl',
  title: 'Motion and RTL',
  intro:
    'Motion is a set of duration tokens, and reduced motion changes their values instead of every component. Direction is CSS: logical properties are enforced by lint, and dir="rtl" on any ancestor mirrors layout, arrow keys and popups. This page covers both and names what is not verified.',
  sections: [
    {
      id: 'duration-tokens',
      title: 'Duration and easing tokens',
      body: 'Motion uses three duration tokens and three easing curves from the generated tokens. Components reference them through a component token such as --fkc-button-transition, so a local override stays local. No component writes a literal duration.',
      code: ':root {\n  --fkc-duration-fast: 150ms;\n  --fkc-duration-normal: 250ms;\n  --fkc-duration-slow: 400ms;\n  --fkc-ease-standard: cubic-bezier(.4, 0, .2, 1);\n  --fkc-ease-out: cubic-bezier(0, 0, .2, 1);\n  --fkc-ease-in: cubic-bezier(.4, 0, 1, 1);\n}'
    },
    {
      id: 'reduced-motion',
      title: 'prefers-reduced-motion collapses the tokens',
      body: 'The generated tokens set all three durations to 1ms inside a prefers-reduced-motion: reduce media query, so components do not need their own media queries. The block is emitted after the closing brace of :root; nested inside it, CSS nesting turns the selector into :root :root[...] and it never matches. That was audit N19, and e2e/media.spec.ts guards it: it emulates reducedMotion: reduce and fails if any element with an fkc- class still has a transition or animation above 1ms.',
      code: '@media (prefers-reduced-motion: reduce) {\n  :root {\n    --fkc-duration-fast: 1ms;\n    --fkc-duration-normal: 1ms;\n    --fkc-duration-slow: 1ms;\n  }\n}'
    },
    {
      id: 'logical-properties',
      title: 'Logical properties only',
      body: 'Layout is written with logical CSS properties so one rule works in both directions. packages/styles/scripts/lint.mjs fails on left, right, physical margin, padding and inset properties, float: left or right, and text-align or clear with left or right values. Use margin-inline, padding-inline, inset-block-start and border-inline-end instead. Directional icons use the .fkc-icon--directional class, and Dialog placement takes start or end.',
      code: '.fkc-drawer {\n  inset-block: 0;\n  inset-inline-start: 0;\n  border-inline-end: 1px solid var(--fkc-color-border);\n  padding-inline: var(--fkc-space-4);\n}'
    },
    {
      id: 'direction-resolution',
      title: 'dir on any ancestor',
      body: 'isRtl(element) in packages/react/src/dir.ts reads the nearest [dir] ancestor first and falls back to the document element, so a wrapper can be right-to-left while the page stays left-to-right. The same rule is used in packages/core and the behaviours. Portal carries dir from its origin into the popup, because a portalled list leaves that ancestor. The provider does not set lang or dir on the document; the application owns the document, or the i18n engine does when it is enabled.',
      code: "export function isRtl(element?: Element | null): boolean {\n  if (typeof document === 'undefined') return false;\n  const attr = element?.closest('[dir]')?.getAttribute('dir') ?? document.documentElement.getAttribute('dir');\n  return attr === 'rtl';\n}"
    },
    {
      id: 'arrows-and-popups',
      title: 'Arrow keys and popups in RTL',
      body: 'Arrow keys follow the direction: ArrowLeft moves to the next item and ArrowRight to the previous one when the nearest ancestor is right-to-left. e2e/rtl.spec.ts sets dir="rtl" on the document after load and checks three things: no page scrolls horizontally at 360px and 1440px, a Select list lines up with its field within 2px, and Tabs move with the reversed arrow keys. Unit tests in packages/react/test/rtl.test.tsx cover the DatePicker inline mode, Tabs and DropdownMenu submenus with dir="rtl" on a wrapper.',
      code: "await page.evaluate(() => document.documentElement.setAttribute('dir', 'rtl'));\nawait first.focus();\nawait page.keyboard.press('ArrowLeft'); // RTL: left is \"next\"\nawait expect(tabs.nth(1)).toBeFocused();"
    },
    {
      id: 'limits',
      title: 'Limits',
      body: 'Firefox is not verified. The browser runs are Chromium and WebKit, the two projects enabled in e2e/playwright.config.ts; Firefox is opt-in and not part of the green runs, so its arrow-key and popup behaviour under dir="rtl" is unknown. There is no RTL locale pack: packages/core/src/locales/index.ts ships pt-AO, fr and es only, so the RTL structure is ready but no bundled locale activates it. The provider does not set dir, and a real right-to-left language needs its own pack and document setup. Reduced motion is checked on the showcase page, not on every route. Real devices, screen readers and visual regression remain unverified.'
    }
  ]
};
