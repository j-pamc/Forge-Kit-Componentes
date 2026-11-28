import type { DocsPageDef } from '../docs';

export const page: DocsPageDef = {
  slug: 'forms-overview',
  title: 'Forms overview',
  intro:
    'Form controls share one vocabulary, so a field is described the same way whichever control it is. Validation, the error summary and double-submit protection live in Form; this page shows how the pieces fit.',
  sections: [
    {
      id: 'shared-props',
      title: 'Props every field shares',
      body: 'Input (with its multiline, password and masked modes), NumberInput, OTPInput, TagsInput, Select (with its multiple and editable modes), the date and time pickers, Slider, Rating, Switch, Checkbox (with its group mode), Radio and the groups take the same props for the same ideas. A conformance test renders each control and checks them.',
      bullets: [
        'label, hint and error describe the field; error is true or a message, and errorMessage always carries text.',
        'required, disabled and readOnly are the three states; readOnly keeps the value selectable and focusable but not editable.',
        'name and id wire the control to a native form and to a label.',
        'The message, the hint and the control are linked with aria-describedby; a caller aria-describedby is kept next to the generated ids.'
      ]
    },
    {
      id: 'field',
      title: 'FormField for controls without their own API',
      body: 'Controls that already take label, hint and error need nothing around them. FormField links the same three to a native input or to your own control, generating the ids and the ARIA. FieldGroup groups related controls under a legend, with an optional group error.',
      code: "import { FormField } from '@forgekc/react';\n\n<FormField label=\"Email\" hint=\"We never share it\" error={emailError}>\n  <input type=\"email\" />\n</FormField>"
    },
    {
      id: 'form',
      title: 'Form',
      body: 'Submission never reloads the page. With registered errors onSubmit does not run: focus goes to the first invalid field and an error summary with links appears. With no errors onSubmit runs once; if it returns a promise the form is busy until it settles and further submits are ignored. A successful submit clears the dirty flag, and confirmOnLeave warns while the form is dirty.',
      code: "import { Form, Input } from '@forgekc/react';\n\n<Form onSubmit={() => save(values)} confirmOnLeave>\n  <Input label=\"Name\" required />\n  <button type=\"submit\">Save</button>\n</Form>"
    },
    {
      id: 'choosing',
      title: 'Choosing a control',
      body: 'The modes of Select overlap on purpose: the default picks one value from a short list, multiple picks several, and editable adds typing and filtering for long lists. The component page and the spec say where the line is; Select has a virtual option that windows the rendered options for very long lists.'
    }
  ]
};
