import type { DocsPageDef } from '../docs';

export const page: DocsPageDef = {
  slug: 'forms-validation',
  title: 'Forms and validation',
  intro:
    'Form, FormField and FieldGroup cover the form shell and the accessibility wiring, not the validation rules themselves. This page shows what each part does, how errors are linked and summarised, how a second submit is ignored, and how a complete form is assembled.',
  sections: [
    {
      id: 'three-parts',
      title: 'Three parts, three jobs',
      body: 'The form components split the work. Form owns submission, the error registry, the summary and the page-leave guard. FormField owns the label, the hint, the error message and the ARIA wiring for one control. FieldGroup owns a fieldset and its legend for a set of controls. Validation rules stay in your code: FormField renders the error string it receives and never computes one, and Form only reads the error props that are present when a submit happens.',
      bullets: [
        'Form: onSubmit is called with no arguments and may return a Promise; the native submit is always prevented and the form is rendered with noValidate.',
        'FormField: id, hint id, error id, aria-describedby, aria-invalid and required are produced for you, from a child element or from a render-prop.',
        'FieldGroup: fieldset with legend, plus an error message linked by aria-describedby on the fieldset.',
        'Because FormField reports its own error, validation has to run before the submit for Form to block it. Validating inside onSubmit means onSubmit runs; the convention is to validate on blur the first time and on every change afterwards.'
      ]
    },
    {
      id: 'linking-errors',
      title: 'Linking labels, hints and errors',
      body: 'FormField generates three ids with useId and points the control at them. describedBy joins the hint id and the error id, so a field with both has aria-describedby="hint error" and a field with only an error has just the error id. invalid is true when error is a non-empty string. The visible label uses the control id, which is the id you passed to the child element or the generated one. Hints and errors render as separate spans below the control, so the screen reader reads them in that order.',
      code: "<FormField label=\"Owner email\" hint=\"We only use it for receipts\" error={emailError} required>\n  <Input type=\"email\" value={email} onChange={setEmail} />\n</FormField>\n\n// rendered for emailError = 'Enter an email with @':\n// <label for=...-field>Owner email *<span class=\"fkc-visually-hidden\">(required)</span></label>\n// <input id=...-field aria-describedby=\"...-hint ...-error\" aria-invalid=\"true\" required />\n// <span class=\"fkc-form-field__hint\" id=...-hint>We only use it for receipts</span>\n// <span class=\"fkc-form-field__error\" id=...-error>Enter an email with @</span>"
    },
    {
      id: 'render-prop',
      title: 'Custom controls with the render-prop',
      body: 'For a control that FormField cannot clone, pass a function as children. It receives the ids, the combined describedBy, invalid and required, and you apply them to your own element. In this mode the generated id is both the control id and the registered id, so the label click and the focus on the first error land on the same element. The render-prop is also the safer choice when wrapping a component that forwards only some props to its inner input.',
      code: "<FormField label=\"Phone\" hint=\"Include the country code\" error={phoneError} required>\n  {(field) => (\n    <input\n      id={field.id}\n      type=\"tel\"\n      aria-describedby={field.describedBy}\n      aria-invalid={field.invalid || undefined}\n      required={field.required}\n    />\n  )}\n</FormField>\n\n// A single element child is cloned instead, and its own id and aria-describedby win when set:\n<FormField label=\"Reference\">\n  <Input id=\"ref-code\" />\n</FormField>"
    },
    {
      id: 'summary-and-focus',
      title: 'Submit with errors: summary and focus',
      body: 'On submit, Form collects the registered fields whose error is set. When there is at least one, onSubmit is not called: focus moves to the first registered invalid field, the form gets data-fkc-invalid, and a summary with role="alert" appears above the fields. The summary lists one link per error, labelled with the field label or, without a label, its id, followed by the message; clicking a link focuses that field instead of navigating. The summary itself has tabIndex -1 but Form does not focus it. The summary is not rendered before a blocked submit, so nothing is announced on first paint. FieldGroup errors are not registered with Form, so a group error alone neither blocks the submit nor appears in the summary.',
      bullets: [
        'Text key form.errorSummary defaults to "{count} errors to fix"; override it per instance with texts.errorSummary, or for the app with ForgeKCProvider texts.',
        'The default text does not pluralise: one invalid field produces "1 errors to fix".',
        'The first invalid field is the first one in registration order, which follows the order the FormFields mount, not the DOM order after a reorder.',
        'Form also renders data-fkc-dirty after the first change event and data-fkc-busy while an async submit is pending.'
      ],
      code: "<Form\n  onSubmit={save}\n  texts={{ errorSummary: '{count} fields need attention' }}\n>\n  <FormField label=\"Project name\" error={nameError}>\n    <Input value={name} onChange={setName} />\n  </FormField>\n  <Button type=\"submit\">Create project</Button>\n</Form>"
    },
    {
      id: 'double-submit',
      title: 'preventDoubleSubmit and async onSubmit',
      body: 'preventDoubleSubmit defaults to true. When onSubmit returns a thenable, Form sets a ref guard synchronously, before React re-renders, and ignores further submits until that Promise settles. That is what stops two clicks or two Enter presses dispatched in the same tick, which a state flag alone would miss because the state is still stale. The guard is released in a finally, so a successful and a rejected submit both unlock the form. A synchronous onSubmit returns nothing, so there is nothing to wait for and the guard is not engaged. Form does not disable the submit button: track your own pending state if the button must show a spinner or be disabled.',
      code: "// the promise is what arms the same-tick guard\nconst save = async () => {\n  await api.createProject({ name, email });\n};\n\n<Form onSubmit={save}>\n  <Button type=\"submit\">Save</Button>\n</Form>\n\n// fire and forget returns undefined, so every submit reaches the handler\n<Form onSubmit={() => { void api.createProject({ name, email }); }}>...</Form>\n\n// preventDoubleSubmit={false} also accepts every submit\n<Form preventDoubleSubmit={false} onSubmit={save}>...</Form>"
    },
    {
      id: 'ime-and-leave',
      title: 'IME safety and leaving the page',
      body: 'Form and FormField install no key handlers; the IME rule lives in the widgets that act on Enter, Escape or arrows. isComposing in packages/react/src/ime.ts returns true when nativeEvent.isComposing is set or keyCode is 229, and the editable mode of Select and the DataTable inline edit return early on it, so confirming a Japanese, Chinese or Korean candidate does not pick an option or commit an edit. The Select editable behaviour has a unit test in packages/react/test/combobox.test.tsx; the DataTable inline edit uses the same helper without a dedicated test. confirmOnLeave adds a beforeunload listener while the form is dirty and calls preventDefault, so the browser shows its own confirmation; the repository does not set the message and has no form.unsaved key in the English message registry. The dirty flag is only ever set, never cleared: Form has no prop to reset it.',
      code: "import { isComposing } from './ime';\n\n// inside a keydown handler, before acting on the key\nif (isComposing(event)) return;\n\n<Form onSubmit={save} confirmOnLeave>\n  <FormField label=\"Notes\">\n    <Input value={notes} onChange={setNotes} />\n  </FormField>\n</Form>"
    },
    {
      id: 'complete-example',
      title: 'A complete form',
      body: 'This example combines the parts: blur-gated messages, a hint, a required field, FieldGroup for a group of controls, an async submit that returns its Promise, and confirmOnLeave. The error strings are derived during render from the values, so Form sees them at submit time and blocks the handler; nothing is validated inside onSubmit. The save function catches its own failure because onSubmit has no error channel of its own, and it keeps its own saving flag for the button.',
      code: "import { useState } from 'react';\nimport { Button, Checkbox, FieldGroup, Form, FormField, Input } from '@forgekc/react';\n\ninterface Project { name: string; email: string; notify: boolean }\n\nexport function ProjectForm({ save }: { save: (project: Project) => Promise<void> }) {\n  const [name, setName] = useState('');\n  const [email, setEmail] = useState('');\n  const [notify, setNotify] = useState(true);\n  const [touched, setTouched] = useState(false);\n  const [saving, setSaving] = useState(false);\n  const [failed, setFailed] = useState(false);\n\n  const nameError = touched && !name.trim() ? 'Enter a project name' : undefined;\n  const emailError = touched && !email.includes('@') ? 'Enter an email with @' : undefined;\n\n  const submit = async () => {\n    setTouched(true);\n    setSaving(true);\n    setFailed(false);\n    try {\n      await save({ name, email, notify });\n    } catch {\n      setFailed(true);\n    } finally {\n      setSaving(false);\n    }\n  };\n\n  return (\n    <Form onSubmit={submit} confirmOnLeave>\n      <FormField\n        label=\"Project name\"\n        hint=\"Shown in the sidebar\"\n        error={nameError}\n        required\n      >\n        <Input value={name} onChange={setName} onBlur={() => setTouched(true)} />\n      </FormField>\n\n      <FormField label=\"Owner email\" error={emailError} required>\n        <Input\n          type=\"email\"\n          value={email}\n          onChange={setEmail}\n          onBlur={() => setTouched(true)}\n        />\n      </FormField>\n\n      <FieldGroup label=\"Notifications\">\n        <Checkbox label=\"Email me on each deploy\" checked={notify} onChange={setNotify} />\n      </FieldGroup>\n\n      {failed ? <p role=\"alert\">Could not save the project. Try again.</p> : null}\n      <Button type=\"submit\" loading={saving}>Create project</Button>\n    </Form>\n  );\n}\n\n// The props above come from the real interfaces:\n// Form: onSubmit, preventDoubleSubmit (default true), confirmOnLeave, texts, className, children\n// FormField: label, hint, error, required, orientation, texts, children\n// FieldGroup: label, error, plus the fieldset HTML attributes"
    }
  ]
};
