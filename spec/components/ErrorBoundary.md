# Spec: ErrorBoundary

- Tier: A (Núcleo) · configKey: `components.defaults.ErrorBoundary`
- Spec source: own conventions
- Status: approved for implementation (2026-11-08)
- Contract: `packages/react/src/ErrorBoundary/component.json`

## 1. Purpose

Catches errors thrown while rendering a part of the page and shows a fallback instead of breaking the whole page. Only the children inside the boundary are replaced; the rest of the page keeps working. `fallback` decides what readers see, `onError` is the hook for logging the failure, and `resetKeys` retries the subtree when the values behind it change.

## 2. Structure DOM (default fallback)

```html
<div class="fkc-error-boundary" data-fkc-state="error" role="alert">
  <div class="fkc-error-boundary__content">
    <p class="fkc-error-boundary__title">Something went wrong</p>   <!-- error.title -->
    <div class="fkc-error-boundary__actions">
      <button class="fkc-error-boundary__action">Try again</button>  <!-- error.retry → reset() -->
      <button class="fkc-error-boundary__action" data-fkc-action="reload">Reload</button>  <!-- error.reload -->
    </div>
  </div>
</div>
```

Parts: `root`, `content`, `title`, `actions`, `action`.
Attributes: `data-fkc-state` (`error`), `data-fkc-action` (`reload`).

## 3. Props

- `children`: the subtree protected by the boundary.
- `fallback?: ReactNode | ((error: Error, reset: () => void) => ReactNode)`: what replaces the broken subtree. A node renders as-is; a function receives the error and `reset()` (clear the error and render the children again), so it can offer a "Try again" button. Without one, the default fallback shows the title and the Try again / Reload buttons.
- `onError?: (error: Error, info: ErrorInfo) => void`: called once per failure with the error and React's component stack. It is the app's logging/reporting hook (React also logs to the console).
- `resetKeys?: unknown[]`: shallow-compared values. A change while errored resets the boundary automatically, useful when an id or route key changes and the cause of the failure is gone.
- `onReset?`, `reload?`, `texts?`: called on retry, replaces the reload action, and overrides the default fallback labels.

## 4. Behaviour (testable rules)

1. **Class component** (`getDerivedStateFromError` + `componentDidCatch`) — React only offers this hook for render failures (A33).
2. **Normal path:** children render untouched; the boundary adds nothing to the DOM.
3. **Error path:** state holds the error → the `fallback` renders: function form receives `(error, reset)`, node form renders as-is; **without a fallback** the default one renders (title from `error.title`, Retry calls `reset`, Reload calls `location.reload()`).
4. **`onError(error, info)`** fires once per failure with the component stack; it is the app's logging/reporting hook (React logs to the console independently).
5. **`resetKeys`:** a shallow change while errored calls `reset()` (children re-render; a child that now succeeds recovers).
6. **Retry** clears the error and re-renders the children.
7. **No loose strings** beyond `error.title`, `error.retry`, `error.reload`.
8. When the default fallback mounts and nothing holds focus (the failed subtree took it), focus moves to the fallback content so keyboard users start at the message.

## 5. A11y

- The default fallback is `role="alert"` (the failure is announced) with real buttons; a custom fallback is the consumer's responsibility.
- Never renders the broken subtree (no half-rendered content).

## 6. Required tests

children render when healthy; a throwing child swaps to the default fallback (with the context texts) and logs through `onError`; custom node fallback; function fallback gets the error and its `reset` recovers a once-throwing child; `resetKeys` change recovers; `role="alert"` and the two default buttons.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-08",
  "declaration": "No third-party source code consulted or copied; implemented from the A33 contract and the React error boundary API",
  "referencesConsulted": ["https://react.dev/reference/react/Component#componentdidcatch"],
  "assistedBy": null
}
```
