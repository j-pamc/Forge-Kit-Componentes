import type { DocsPageDef } from '../docs';

export const page: DocsPageDef = {
  slug: 'z-index-layers',
  title: 'Layers and z-index',
  intro:
    'Stacking in ForgeKC has three parts: the CSS cascade layers, the z-index tokens for portalled popups, and the native top layer used by modal dialogs. Overlay behaviour on top of that is coordinated by one layer stack.',
  sections: [
    {
      id: 'css-layer-order',
      title: 'CSS layer order',
      body: 'Every stylesheet is layered. The order is declared once, before any rule, in packages/styles/src/layers.css: reset, tokens, base, components and states. Later layers win, and CSS outside any layer wins over all of them, so application overrides do not need !important. With Tailwind v4, declare the fkc layers before the Tailwind layers.',
      code: "@layer fkc.reset, fkc.tokens, fkc.base, fkc.components, fkc.states;"
    },
    {
      id: 'z-index-tokens',
      title: 'z-index tokens',
      body: 'Only surfaces that stay outside the top layer use a z-index. The semantic tokens are --fkc-z-sticky (1100), --fkc-z-dropdown (1200) and --fkc-z-toast (1400). Popover, Tooltip, DropdownMenu and both modes of Select use --fkc-z-dropdown; the Toast region uses --fkc-z-toast. The values are checked by packages/tokens/test/tokens.test.ts.',
      code: ".fkc-popover { z-index: var(--fkc-z-dropdown); }\n.fkc-toast-region { z-index: var(--fkc-z-toast); }"
    },
    {
      id: 'top-layer',
      title: 'The top layer for dialogs',
      body: 'Dialog renders a native <dialog> and opens it with showModal(), which promotes it to the browser top layer. That layer is painted above every z-index, so Dialog sets no z-index of its own. The native cancel event is prevented in packages/react/src/dialog-frame.tsx, because the layer stack, not the browser, decides when Escape closes the dialog. Side-placed Dialog uses the same frame and is modal by default, so it also enters the top layer; passing modal={false} turns both the top layer and the stack off.',
      code: 'if (modal && typeof element.showModal === \'function\') element.showModal();\nelse element.setAttribute(\'open\', \'\');'
    },
    {
      id: 'layer-stack',
      title: 'The overlay layer stack',
      body: 'layerStack in packages/behaviors/src/layer-stack.ts keeps an ordered list of open overlays and installs one keydown listener and one capture pointerdown listener while the list is not empty. Escape and outside clicks act on the top entry only, so a Select list inside a side-placed Dialog closes first and a second Escape closes the Dialog. Entries can opt out with dismissibleByEscape or closeOnOutside; modal dialogs set closeOnOutside: false. A layer registers while it is open and is removed by the returned close function.',
      bullets: [
        'open(options) registers a layer and returns an idempotent close function that does not fire onClose.',
        'closeTop(reason) pops the top layer and calls its onClose with escape, outside or api.',
        'top() and size() read the current stack; subscribe(listener) notifies on every change.'
      ],
      code: "import { layerStack } from '@forgekc/behaviors';\n\nconst close = layerStack.open({\n  onClose: (reason) => {\n    if (reason === 'escape') setOpen(false);\n  },\n  contains: (target) => panelRef.current?.contains(target) ?? false,\n  closeOnOutside: false\n});\n\n// later, when the overlay unmounts\nclose();"
    },
    {
      id: 'focus-return',
      title: 'Focus return',
      body: 'Focus goes into an overlay when it opens and returns to the opener when it closes. NativeDialog records the opener before showModal() and focuses it again on close; it uses lastPointerTarget() from packages/react/src/last-pointer.ts because WebKit does not focus a button on click and document.activeElement is then body. createFocusScope in packages/behaviors/src/focus-scope.ts provides the same contract for non-native surfaces: focusInitial() picks the initial element and restore() returns focus to returnFocus or to the element focused at open time. Popover restores focus directly and repeats the focus call on the next frame.',
      code: "const scope = createFocusScope(panel, { trap: true });\nscope.focusInitial();\n// on close\nscope.restore();\nscope.destroy();"
    },
    {
      id: 'scroll-lock',
      title: 'Scroll lock',
      body: 'The page behind a modal overlay is locked by CSS, not by script. The rule html:has(dialog:modal) in packages/styles/src/base.css sets overflow: hidden together with scrollbar-gutter: stable, so the background cannot scroll and the layout does not shift when the scrollbar disappears. Because it keys on dialog:modal, it applies exactly while a native modal dialog is open, including one placed at a side.',
      code: 'html:has(dialog:modal) {\n  overflow: hidden;\n  scrollbar-gutter: stable;\n}'
    },
    {
      id: 'translate-none',
      title: 'Why translate is none on an open dialog',
      body: 'An open dialog must have translate: none. Any other translate value, including 0 0, makes the element a containing block for position: fixed descendants, so a portalled list or tooltip would be positioned against the dialog instead of the viewport. The closed state animates from translate: 0 6px, and .fkc-dialog[open] resets it in packages/styles/src/components/dialog.css. The comment in that file records the rule, and e2e/overlays.spec.ts is the browser proof.',
      code: '.fkc-dialog {\n  translate: 0 6px;\n}\n\n.fkc-dialog[open] {\n  translate: none;\n}'
    }
  ]
};
