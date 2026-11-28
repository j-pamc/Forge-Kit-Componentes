# Spec: TagsInput

- Tier: A (Núcleo) · configKey: `components.defaults.TagsInput`
- Spec source: WAI-ARIA combobox with a listbox popup; file 05 A41
- Status: approved for implementation (2026-11-13)
- Contract: `packages/react/src/TagsInput/component.json`

## 1. Purpose

Chip input: the user types text and confirms it into removable chips (tags).

## When to use

Use TagsInput when the user types free text and each entry becomes a tag — emails, keywords or labels. Suggestions are optional.

| Question | TagsInput | Select `multiple` |
| --- | --- | --- |
| Free text? | Yes — the typed text becomes a tag | No — picks from the options |
| List of options? | Optional suggestions only | Yes — a known list of options |
| Validation per tag? | Yes — `validate` checks each tag | No — the options are already known |

See [Select](./Select.md) with `multiple` when the user picks from a known list; add `creatable` for the occasional new value.

## 2. Structure DOM

```html
<div class="fkc-tags-input" data-fkc-size="md">
  <label class="fkc-tags-input__label" for="tags-field">Labels</label>
  <div class="fkc-tags-input__control">
    <ul class="fkc-tags-input__list">
      <li class="fkc-tags-input__chip">
        <span>design</span>
        <button type="button" class="fkc-tags-input__remove" aria-label="Remove design">×</button>
      </li>
    </ul>
    <input id="tags-field" class="fkc-tags-input__input" role="combobox" aria-expanded="false" />
  </div>
  <div class="fkc-tags-input__suggestions" role="listbox">
    <div class="fkc-tags-input__option" role="option" aria-selected="false">api</div>
  </div>
  <span class="fkc-tags-input__hint" id="tags-hint"></span>
  <span class="fkc-tags-input__error" id="tags-error"></span>
  <span class="fkc-tags-input__live fkc-visually-hidden" role="status" aria-live="polite"></span>
</div>
```

Parts: `root`, `label`, `control`, `list`, `chip`, `remove`, `input`, `suggestions`, `option`, `hint`, `error`. Attributes: `data-fkc-size`, `data-fkc-full`, `data-fkc-invalid`, `data-fkc-disabled`, `data-fkc-readonly`, `data-fkc-active`.

## 3. Props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| value / defaultValue | string[] | — | Controlled / uncontrolled |
| onChange | (value: string[]) => void | — | **Receives the list, not the event** |
| label | string | — | Visible field label |
| placeholder | string | — | Placeholder for the text input |
| hint | string | — | Help text below the control |
| error | boolean \| string | — | Invalid; a string is also the message |
| errorMessage | string | — | Visible error message; takes precedence over the `error` string |
| disabled | boolean | false | Disables the input and the chip remove buttons |
| required | boolean | false | `aria-required="true"` plus the shared required marker on the label |
| fullWidth | boolean | false | `data-fkc-full` on the root; fills the container inline size |
| readOnly | boolean | false | Read, focus and copy only; native `readOnly`, `data-fkc-readonly`, no change handlers |
| name | string | — | Form field name for the hidden value input |
| separators | string[] | `[',', 'Enter']` | Characters or keys that confirm the typed text |
| allowDuplicates | boolean | false | Allows the same tag more than once |
| maxTags | number | — | Upper bound of tags; further additions are rejected |
| validate | (tag: string) => boolean \| string | — | Returns false or a reason string to reject a tag |
| suggestions | string[] | — | Local suggestion list; no network requests |
| size | sm \| md \| lg | md | Control height token |
| texts | { remove?; added?; removed?; duplicate?; limit? } | — | Provider context overrides |

The `texts` keys carry English defaults (`Remove`, `Added {tag}`, `Removed {tag}`, `Tag already added`, `Maximum number of tags reached`) and accept a `ForgeKCProvider` override under the `tagsInput.*` namespace.

## 4. Behaviour (testable rules)

1. Chips are rendered in a list before the text input; each chip has a remove button with the accessible name `Remove <tag>` (`texts.remove` + the tag).
2. Typing a separator or pressing Enter adds the trimmed text as a chip unless it is empty, a duplicate (when not allowed), over `maxTags`, or rejected by `validate`; a rejected tag keeps the text and shows the reason through the error convention.
3. Backspace in an empty input removes the last chip; with focus on a chip's remove button, Enter/Space removes it and focus moves to the input.
4. Pasting text with separators adds several chips at once.
5. Additions and removals are announced through a polite live region (`texts.added` / `texts.removed`).
6. `suggestions` are shown as a list the user can pick from with ArrowUp/ArrowDown and Enter (`role="listbox"`, `aria-activedescendant`); no network.
7. `required` sets `aria-required="true"` on the field and renders the shared `fkc-form-field__required` marker inside the label.
8. `readOnly` keeps the field focusable and copyable but rejects additions, removals and suggestion picks; the root carries `data-fkc-readonly` and the field is natively read-only.
9. Disabling or making the field read-only closes the suggestions, and re-enabling does not reopen them.

## 5. A11y

The text field is a combobox only while suggestions exist (`aria-expanded`, `aria-controls`, `aria-autocomplete`, `aria-activedescendant`). The chip list is semantic (`ul`/`li`), each remove control is a real button with an accessible name built from `texts.remove`, and removals return focus to the field. Rejections use the same hint/error and `aria-invalid`/`aria-describedby` convention as Input. Additions and removals are announced once through the polite status region; the live region is visually hidden, never `display: none`.

## 6. Required tests

Chips before the input and remove names; separator and Enter additions; duplicate, `maxTags` and `validate` rejection with the reason shown and text kept; Backspace removal; remove-button Enter/Space removal plus focus return; multi-chip paste; polite live region for additions and removals; suggestion listbox keyboard selection with `aria-activedescendant`.

## 7. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-13",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": ["https://www.w3.org/WAI/ARIA/apg/patterns/combobox/"],
  "assistedBy": null
}
```
