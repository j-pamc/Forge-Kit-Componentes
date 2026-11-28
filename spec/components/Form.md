# Spec: Form and FieldGroup

- Tier: A (Core) · configKey: `components.defaults.Form`
- Spec source: SPA: never navigate (ADR-0004)
- Status: approved for implementation (2026-11-07)
- Contracts: `packages/react/src/Form/component.json` and `packages/react/src/FieldGroup/component.json`

## 1. Purpose

- **Form:** SPA submission (no reload), value collection by `name`, aggregated validation via registered fields and `validate()`, focus on the first error, error summary with links, defaults/controlled values, double-submit protection, dirty and confirmOnLeave.
- **FieldGroup:** `fieldset` with `legend` to group controls under a shared label (with or without FormField).

Every named native control joins automatically (`new FormData(form)`); custom controls join through `useFormField`.

## 2. DOM structure

```html
<form class="fkc-form" data-fkc-dirty data-fkc-invalid>
  <div class="fkc-form__summary" role="alert" tabindex="-1">
    <p class="fkc-form__summary-title">2 errors to fix</p>
    <ul><li><a href="#id-field">Email — Invalid</a></li>…</ul>
  </div>
  …fields…
</form>

<fieldset class="fkc-field-group" data-fkc-invalid>
  <legend class="fkc-field-group__legend">Address</legend>
  …
  <span class="fkc-field-group__error" id="…">…</span>
</fieldset>
```

Form parts: `root`, `summary`. FieldGroup parts: `root`, `legend`, `error`.
Attributes: Form `data-fkc-dirty`, `data-fkc-invalid`; FieldGroup `data-fkc-invalid`.

## 3. Props

**Form:** `onSubmit?(values, helpers)` (may return a Promise; `values` is the collected object and `helpers` is `{ reset, setError, setValues }`), `defaultValues?`, `values?`, `onValuesChange?`, `validate?(values)`, `preventDoubleSubmit?` (**true** by default, aligned with `security.forms.preventDoubleSubmit`), `confirmOnLeave?`, `children`, `texts?`.
**FieldGroup:** `label?` (legend), `error?`, `children`.

**Value collection**

1. Every native control with a `name` is read through `new FormData(form)` — Input, Select (native and combobox hidden inputs), Checkbox, Textarea and plain controls need no extra wiring.
2. Checkbox groups and multi-selects become arrays (an unchecked group submits `[]`). A checkbox group is several boxes with the same name, or boxes inside a `CheckboxGroup`; a multi-select is a native `multiple` select or Select's `data-fkc-multiple` combobox path.
3. Values stay strings (like `FormData`) unless the control declares `data-fkc-value-type="number"` on the control or on its component root; non-empty numeric values are then numbers.
4. Dotted names build nested objects (`address.city`); indexed names build arrays (`items[0].qty` → `{ items: [{ qty: … }] }`).
5. Custom controls registered with `useFormField` are merged last and win on a name clash.

**useFormField**

```ts
const field = useFormField({ name, value, onChange, label?, id? });
// field: { id, name, error, invalid, errorId, describedBy }
```

It registers the current value (read through a ref) for submit, allows `defaultValues`/`values`/`reset()`/`setValues()` to write the control through `onChange`, and subscribes to `validate()`/`setError()` messages. `id`/`errorId`/`describedBy` are applied to the custom control so the error summary can focus it.

**Helpers**

- `reset()`: clears every named control (or restores `defaultValues`) and drops validation errors.
- `setError(name, message?)`: sets or clears one validation error; a message also opens the summary.
- `setValues(values)`: merges values into native and custom controls and emits `onValuesChange`.

## 4. Behavior

1. **Submission always calls `preventDefault`** — SPA by principle: no submit reloads the page (ADR-0004, rule 3).
2. **Values are collected on submit** (see section 3) and passed to `validate(values)` and `onSubmit(values, helpers)`. The old `onSubmit()` shape remains valid: extra arguments are ignored by a zero-argument handler.
3. **`validate(values)`** returns `{ [name]: message }`. Non-empty messages mark the matching FormField/custom field invalid, block the submit, open the summary and focus the first invalid field. Returning nothing clears previous validation errors.
4. **With registered errors** (FormField fields with `error`, or errors set by `validate`/`setError`): `onSubmit` does **not** run; focus goes to the first invalid field; the summary appears (`role=alert`, focusable), with links that focus the field.
5. **No errors:** `onSubmit` runs once with the collected values and helpers.
6. **`defaultValues`** are written into fields by `name` after mount. `reset()` clears the form first and then writes `defaultValues` again (native controls and `useFormField` controls alike).
7. **Controlled use:** `values` re-syncs the fields whenever its content changes; every field change emits the collected values through `onValuesChange`. `setValues()` is the imperative equivalent.
8. **preventDoubleSubmit:** while the `onSubmit` Promise is pending, subsequent submissions are ignored (`submitting` in the context).
9. **dirty:** any user `change` in the form sets `data-fkc-dirty` (capture); programmatic defaults/reset do not.
10. **confirmOnLeave:** when dirty, the `beforeunload` handler calls `preventDefault()` (the browser shows the confirmation). The `form.unsaved` text is the browser's/app's responsibility.
11. **FieldGroup:** the legend provides the name (1.3.1); `error` → `aria-invalid` + `aria-describedby` + `data-fkc-invalid`.
12. A successful submit (sync or resolved promise) clears the dirty flag and a stale server failure; validation errors set by the consumer during the submit stay visible. While a promise runs the form carries `aria-busy`.

## 5. A11y

- Summary with `role="alert"` announced on submit; links focus the field (3.3.1 error identification).
- Focus visible and never hidden (2.4.11).
- No loose strings: `form.errorSummary`, `form.required` (FormField) in messages.en.json.

## 6. Required tests

Form: preventDefault (no navigation), blocking with errors + focus + summary + link, no errors calls onSubmit, preventDoubleSubmit with a pending Promise, dirty, confirmOnLeave (beforeunload), nested value collection from named native controls (Input/Select/Checkbox-like), checkbox group and multi-select arrays, numbers only with `data-fkc-value-type="number"`, `defaultValues` fill and `reset()`, `validate()` errors + focus + summary, `values`/`onValuesChange` controlled use, custom control through `useFormField`, and the backward-compatible zero-argument `onSubmit`. FieldGroup: legend, error/aria.

## 7. Complete example

```tsx
import { useState } from 'react';
import { Button, Form, FormField, Input, useFormField } from '@forgekc/react';
import type { FormValues } from '@forgekc/react';

function FavoriteColor({ name, label }: { name: string; label: string }) {
  const [color, setColor] = useState('#2563eb');
  const field = useFormField({ name, value: color, onChange: setColor, label });
  return (
    <div>
      <label htmlFor={field.id}>{label}</label>
      <input
        id={field.id}
        type="color"
        value={color}
        aria-invalid={field.invalid || undefined}
        aria-describedby={field.describedBy}
        onChange={(event) => setColor(event.target.value)}
      />
      {field.error ? <span id={field.errorId}>{field.error}</span> : null}
    </div>
  );
}

export function ProfileForm() {
  const [values, setValues] = useState<FormValues>({
    name: '',
    address: { city: '' },
    items: [{ qty: 1 }],
    tags: ['news'],
    color: '#2563eb'
  });

  return (
    <Form
      values={values}
      onValuesChange={setValues}
      validate={(current) => {
        const errors: Record<string, string> = {};
        if (!String(current.name ?? '').trim()) errors.name = 'Name is required';
        if (!String((current.address as FormValues | undefined)?.city ?? '').trim()) {
          errors['address.city'] = 'City is required';
        }
        return errors;
      }}
      onSubmit={async (current, helpers) => {
        try {
          await saveProfile(current); // values: { name, address: { city }, items: [{ qty }], tags, color }
        } catch {
          helpers.setError('name', 'Could not save — try again');
        }
      }}
    >
      <FormField label="Name" name="name">
        <Input />
      </FormField>
      <FormField label="City" name="address.city">
        <Input />
      </FormField>
      <FormField label="Quantity" name="items[0].qty">
        <Input data-fkc-value-type="number" />
      </FormField>
      <FormField label="Tags" name="tags">
        <select multiple>
          <option value="news">News</option>
          <option value="offers">Offers</option>
        </select>
      </FormField>
      <FavoriteColor name="color" label="Favorite color" />
      <Button type="submit">Save</Button>
      <Button type="button" onClick={() => setValues({ name: '', address: { city: '' } })}>
        Clear
      </Button>
    </Form>
  );
}

async function saveProfile(_values: FormValues): Promise<void> {}
```

## 8. Provenance

```json
{
  "authors": ["j-pamc"],
  "date": "2026-11-07",
  "declaration": "No third-party source code consulted or copied",
  "referencesConsulted": [
    "https://www.w3.org/WAI/WCAG22/Understanding/error-suggestion.html",
    "https://html.spec.whatwg.org/multipage/form-control-infrastructure.html"
  ],
  "assistedBy": null
}
```
