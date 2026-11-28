# Spec: SessionTimeout

- Tier: B (Composição) · configKey: `components.defaults.SessionTimeout`
- Spec source: WAI-ARIA alertdialog and live region semantics; WCAG 2.2.1 and 2.1.1
- Status: approved for implementation (2026-11-14)
- Contract: `packages/react/src/SessionTimeout/component.json`
- Composes: AlertDialog (A row above), core message registry

## 1. Purpose

Warns the user before an inactive session expires, with a countdown and a way to stay signed in. It is only a user warning: the real expiry is enforced by the server.

## 2. Structure DOM

```html
<div class="fkc-session-timeout">
  <dialog class="fkc-alert-dialog" role="alertdialog" aria-modal="true">
    <div class="fkc-alert-dialog__header"><h2>Session expiring</h2></div>
    <div class="fkc-alert-dialog__body">
      <div class="fkc-session-timeout__message">
        <span>You will be signed out in</span>
        <span class="fkc-session-timeout__countdown" aria-hidden="true">02:00</span>
        <span class="fkc-session-timeout__live fkc-visually-hidden" role="status" aria-live="polite"></span>
      </div>
    </div>
    <div class="fkc-alert-dialog__footer">
      <button type="button" data-fkc-action="cancel">Sign out</button>
      <button type="button" data-fkc-action="confirm">Stay signed in</button>
    </div>
  </dialog>
</div>
```

Parts: `root`, `message`, `countdown`, `live`.

## 3. Props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| timeoutMinutes | number | — | Required: total inactivity before expiry |
| warnMinutes | number | 2 | How long before expiry the warning appears |
| onExtend | () => void | — | Stay signed in |
| onExpire | () => void | — | Called once at zero or on sign out |
| active | boolean | true | The timer runs only while true |
| texts | { title?, message?, extend?, signOut? } | — | As in Button (provider context overrides) |

## 4. Behaviour (testable rules)

1. `pointerdown`, `keydown`, `scroll` and `touchstart` reset the inactivity timer while the warning is not shown; the timer is cleared on unmount and when `active` becomes false.
2. At `timeoutMinutes` minus `warnMinutes` the AlertDialog (`role="alertdialog"`) opens with an mm:ss countdown that updates every second. The countdown is announced politely only every 30 seconds and at 10 seconds, never on every tick.
3. Stay signed in calls `onExtend` and restarts the timer. At zero `onExpire` is called once and the dialog closes; sign out closes the dialog and also ends the session through `onExpire`. The real expiry remains server-enforced.
4. Every text comes from the message registry (`sessionTimeout.*`) and the initial focus is on the Stay signed in button.
5. The final second (00:00) is announced before the dialog closes.

## 5. A11y

- The countdown itself is a visual aid (`aria-hidden`); the polite live region announces at 30-second milestones and at 10 seconds.
- The warning is an alert dialog with an accessible title and description; initial focus lands on the safe action (Stay signed in).
- Keyboard: native buttons, Tab and Enter/Space; Escape closes the warning while the countdown continues.

## 6. Required tests

Activity resets the timer; timers cleared on unmount and when inactive; warning opens at the threshold; countdown updates every second; announcements only at milestones; extend restarts; expiry calls `onExpire` once and closes; sign out runs `onExpire`; texts from the registry and initial focus.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-14",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/",
    "https://www.w3.org/TR/WCAG22/#timing-adjustable"
  ],
  "assistedBy": null
}
```
