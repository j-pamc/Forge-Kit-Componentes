import type { DocsPageDef } from '../docs';

export const page: DocsPageDef = {
  slug: 'prop-conventions',
  title: 'Prop conventions',
  intro:
    'One name for each idea, on every component. Learn this short list once and you can use a new component without learning a new API. The examples below use real components.',
  sections: [
    {
      id: 'names',
      title: 'The names',
      body: 'The left column is what you want to do. The right column is what you write. Use `sm`, `md` or `lg` for size unless a component says otherwise. Callbacks are named `onSomething` and give you the new value, not the browser event.',
      code: `Concept          Write this
Value            value, defaultValue, onChange (gives the value)
Open             open, defaultOpen, onOpenChange (gives true or false)
Checked          checked, defaultChecked, onChange
Selected         selected, onSelect
Size             size: sm, md, lg
Look             variant
Tone             tone (for example default or danger)
Disabled         disabled
Read only        readOnly
Required         required
Error            error
Messages         label, hint, errorMessage
Loading          loading
Placeholder      placeholder
Lists            items, options
Custom row       renderItem, renderOption
Texts            texts
Tooltip          tooltip
Styling          className, style, classNames, styles, unstyled
Colors           color, background
Shortcuts        shortcuts`
    },
    {
      id: 'examples',
      title: 'Three examples',
      body: 'These are the same three ideas on three different components: a value, an open state, and a styled field. Nothing changes from one component to the next.',
      bullets: [
        'A text field takes the text in `value` and gives the new text back in `onChange`.',
        'A dialog takes `open` and reports changes in `onOpenChange`. Other overlays use the same two names.',
        'Root styling uses `className`. One part uses `classNames`. Words for one instance use `texts`.'
      ],
      code: `// 1. A value: onChange gives the text, not the event.
<Input value={name} onChange={setName} placeholder="Your name" />

// 2. An open state: the same names work on every overlay.
<Dialog open={open} onOpenChange={setOpen} title="Details" />

// 3. Styling and texts: root, one part, and one instance.
<Input
  className="w-full"
  classNames={{ field: 'font-mono' }}
  hint="Only you can see this"
  texts={{ clear: 'Clear' }}
/>`
    },
    {
      id: 'checking',
      title: 'Where to check a name',
      body: 'Each component page lists its props, events and parts in the API tabs. Those tables are generated from the source, so they always show the current names. The same list is also checked by a test on every component, so a new component cannot use a different name for one of these ideas.'
    }
  ]
};
