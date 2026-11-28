import type { DocsPageDef } from '../docs';

export const page: DocsPageDef = {
  slug: 'helpers',
  title: 'Helpers',
  intro:
    'Small building blocks that make other surfaces accessible and robust: moving focus, announcing changes, skipping to the content, hiding text visually and rendering outside the parent. They have no look of their own; each has a component page with its API.',
  sections: [
    {
      id: 'focus-scope',
      title: 'FocusScope',
      body: 'Moves focus into a custom surface when it mounts, gives focus back when it unmounts and, with trap, keeps Tab and Shift+Tab inside it. The native dialog path (Dialog, including side placement) already traps focus, so FocusScope is for surfaces you build yourself. Props: autoFocus, restoreFocus, trap, initialFocus.',
      code: "import { FocusScope } from '@forgekc/react';\n\n<FocusScope trap>\n  <button>First</button>\n  <button>Second</button>\n</FocusScope>"
    },
    {
      id: 'live-region',
      title: 'LiveRegion',
      body: 'Announces a message politely or assertively. It is hidden unless visible is set, and the region must exist before the message changes: mount it once and update message. Props: politeness, message, busy, visible.',
      code: "import { LiveRegion } from '@forgekc/react';\n\n<LiveRegion politeness=\"polite\" message={`${count} results`} />"
    },
    {
      id: 'skip-link',
      title: 'SkipLink',
      body: 'The first focusable control of a page: it jumps to the main landmark. href defaults to #main; an empty label falls back to the localised text. AppShell already renders its own skip links, so use SkipLink on pages without it.',
      code: "import { SkipLink } from '@forgekc/react';\n\n<SkipLink href=\"#main\" />"
    },
    {
      id: 'visually-hidden',
      title: 'VisuallyHidden',
      body: 'Content for assistive technology only. The box is clipped, not removed, so it stays in the accessibility tree and never swallows a click. Use as to change the element.',
      code: "import { VisuallyHidden } from '@forgekc/react';\n\n<button>\n  <Icon name=\"x\" />\n  <VisuallyHidden>Close</VisuallyHidden>\n</button>"
    },
    {
      id: 'portal',
      title: 'Portal',
      body: 'Renders children into document.body, or into the container you give (an open dialog, for example, so the content is not inert). It renders nothing on the server and on the first client pass, so hydration matches. A container that is not connected to the document is ignored.',
      code: "import { Portal } from '@forgekc/react';\n\n<Portal>\n  <div role=\"status\">Saved</div>\n</Portal>"
    },
    {
      id: 'truncation',
      title: 'Truncation',
      body: 'Not a separate component: Text has truncate (one line with an ellipsis) and lines (several lines), both with the full text still in the DOM. The element must be able to shrink inside its parent for the ellipsis to show.',
      code: '<Text truncate>A very long file name that does not fit.pdf</Text>\n<Text lines={3}>{description}</Text>'
    }
  ]
};
