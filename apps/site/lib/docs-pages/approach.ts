import type { DocsPageDef } from '../docs';

export const page: DocsPageDef = {
  slug: 'approach',
  title: 'Approach',
  intro:
    'The design decisions behind ForgeKC and what each one changes in your own code: tokens first, layered CSS, logical properties, no runtime dependencies, single-page navigation, accessibility as a requirement and no utility classes.',
  sections: [
    {
      id: 'tokens-first',
      title: 'Tokens first',
      body: 'Every color, size, space, radius and duration comes from a token, and the tokens come from one DTCG file that generates the CSS variables and the TypeScript constants. Components reference semantic names such as --fkc-color-primary and --fkc-space-3, never literal values. A component custom property that holds a literal size other than the 1px border fails the styles lint, so overriding a token is the supported way to change a value. That is what makes themes, density and contrast possible without per-theme component CSS.',
      code: ':root {\n  --fkc-radius-base: .25rem;\n  --fkc-button-bg: var(--fkc-color-secondary);\n}\n\n.brand .fkc-button {\n  --fkc-button-bg: var(--fkc-color-info);\n  --fkc-button-bg-hover: var(--fkc-color-info-hover);\n}'
    },
    {
      id: 'css-layers',
      title: 'CSS layers',
      body: 'The bundle declares its cascade order before any rule: reset, tokens, base, components and states. Your own CSS is unlayered, and unlayered rules beat every layer without !important, so a local override wins on specificity alone. The layer order is declared once in packages/styles/src/layers.css, and packages/styles/scripts/lint.mjs rejects literal sizes, literal colors and physical properties in the component CSS, so the bundle stays token-driven.',
      code: "import '@forgekc/styles';\n\n/* Your CSS, outside any layer, wins over the bundle. */\n.hero .fkc-button {\n  --fkc-button-radius: var(--fkc-radius-lg);\n}"
    },
    {
      id: 'logical-properties',
      title: 'Logical properties',
      body: 'Spacing and positioning use logical properties only: margin-inline, inset-block-start, border-inline-end. The styles lint rejects physical properties, so the same CSS works when an ancestor sets dir="rtl". Arrow keys are mirrored through isRtl in packages/react/src/dir.ts, and the overlay positioner receives the direction from its origin. Right-to-left behavior is verified in Chromium and WebKit by e2e/rtl.spec.ts; Firefox is not verified.',
      code: '<div dir="rtl">\n  <Button>Save</Button>\n</div>\n\n/* packages/styles/src/components/*.css */\n.fkc-button {\n  padding-inline: var(--fkc-space-4);\n  border-inline-end: 1px solid var(--fkc-color-border);\n}'
    },
    {
      id: 'zero-runtime-dependencies',
      title: 'Zero runtime dependencies',
      body: 'The published packages declare no runtime dependencies. @forgekc/react lists @forgekc/behaviors, @forgekc/core, react and react-dom as peers, and the dev dependencies stay in the repository. Behavior lives in framework-free controllers in packages/behaviors/src, such as layerStack in packages/behaviors/src/layer-stack.ts and createRovingFocus in packages/behaviors/src/roving-focus.ts, so React, Angular and Blazor can share the same logic. The cost is ours: edge cases in focus, positioning and keyboard handling are written and tested here instead of being delegated.',
      code: "import { createRovingFocus } from '@forgekc/behaviors';\n\nconst roving = createRovingFocus(list, { orientation: 'vertical' });\n// React calls it from a hook, Angular from a directive, Blazor from forgekc.js.\nroving.destroy();"
    },
    {
      id: 'single-page-navigation',
      title: 'Single-page navigation',
      body: 'Internal navigation never reloads the document, by design. ForgeKC components do not call window.location or render internal anchors: a link is passed through asChild so the host router keeps ownership, and Form always calls preventDefault before running your submit handler. The invariant is tested by e2e/spa-invariant.spec.ts, which fails if a click on an internal link increments the unload counter.',
      code: "import Link from 'next/link';\nimport { Button, Form } from '@forgekc/react';\n\n<Button asChild>\n  <Link href=\"/new\">New project</Link>\n</Button>\n\n<Form onSubmit={save}>{/* no page reload; preventDoubleSubmit is on by default */}</Form>"
    },
    {
      id: 'accessibility-is-a-requirement',
      title: 'Accessibility is a requirement',
      body: 'WCAG 2.2 AA is part of the definition of done, not an enhancement. Keyboard behavior follows the APG pattern named in each component spec, interactive targets use --fkc-hit-min, durations collapse under prefers-reduced-motion, and forced colors switch borders and the focus ring to system colors in packages/styles/src/base.css. axe runs over components and their states in e2e/axe.spec.ts and e2e/axe-states.spec.ts, and keyboard behavior is covered by e2e/keyboard.spec.ts. The manual screen-reader script has not been run, so screen-reader support is not claimed as verified.',
      bullets: [
        'Focus moves into an overlay and returns to the opener; Escape closes only the top layer.',
        'Errors are tied to fields with aria-invalid and aria-describedby, and the summary focuses the first invalid field.',
        'Hover, focus and disabled states are not communicated by color alone.'
      ]
    },
    {
      id: 'no-utility-classes',
      title: 'No utility classes',
      body: 'ForgeKC ships no utility layer. The style contract is the component class and its part, fkc-component and fkc-component__part, plus data attributes for state and variant. Layout comes from Container, Grid, GridItem, Stack and AppShell, spacing from tokens, and variation from documented props. The alternative, a padding or margin helper per case, would put layout decisions in class strings and break the per-component eject and update path. If you need a one-off change, override a token or a component variable in your own unlayered CSS.',
      code: '/* Supported: component variable, scoped to your selector. */\n.checkout .fkc-button {\n  --fkc-button-min-h: var(--fkc-size-40);\n}\n\n/* Not provided: .fkc-mt-4, .fkc-flex, .fkc-text-center. */'
    }
  ]
};
