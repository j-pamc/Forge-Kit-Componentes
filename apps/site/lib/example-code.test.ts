import { describe, expect, it } from 'vitest';
import { exampleCode, matrixCode, toSource, type ExampleArgs } from './example-code';

const options = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High', disabled: true }
];

const selectBase: ExampleArgs = { label: 'Priority', options };

describe('toSource', () => {
  it('prints JavaScript object syntax instead of JSON', () => {
    const source = toSource({ options, nested: { ok: true }, count: 2 });
    expect(source).not.toContain('"value"');
    expect(source).not.toContain('"label"');
    expect(source).toContain("value: 'low'");
    expect(source).toContain('count: 2');
    expect(source).toContain('ok: true');
  });

  it('quotes unsafe object keys and escapes single quotes', () => {
    const source = toSource({ 'aria-label': "it's a label" });
    expect(source).toContain("'aria-label': 'it\\'s a label'");
  });

  it('puts one object per line in an array of records', () => {
    const source = toSource(options);
    expect(source.split('\n')).toContain("  { value: 'low', label: 'Low' },");
    expect(source).not.toContain('}, {');
  });
});

describe('exampleCode', () => {
  it('hoists a long array prop and uses it as a constant in the JSX', () => {
    const code = exampleCode('Select', selectBase);
    expect(code).toContain('const options = [');
    expect(code).toContain("  { value: 'low', label: 'Low' },");
    expect(code).toContain('options={options}');
    expect(code).toContain('\n\n<Select label="Priority" options={options} />');
    expect(code).not.toContain('"value"');
  });

  it('keeps a short element on one line', () => {
    expect(exampleCode('Button', { children: 'Save' })).toBe('<Button>Save</Button>');
  });

  it('puts one prop per line when the element is too long', () => {
    const code = exampleCode('Input', {
      label: 'A moderately long label',
      hint: 'Some useful guidance',
      placeholder: 'Type here',
      disabled: true
    });
    expect(code).toBe(
      [
        '<Input',
        '  label="A moderately long label"',
        '  hint="Some useful guidance"',
        '  placeholder="Type here"',
        '  disabled',
        '/>'
      ].join('\n')
    );
  });

  it('prints a boolean prop as its bare name', () => {
    const code = exampleCode('Checkbox', { label: 'Send', checked: true });
    expect(code).toContain('checked');
    expect(code).not.toContain('checked={true}');
  });

  it('hoists long string props too', () => {
    const code = exampleCode('Checkbox', { label: 'A label long enough to need its own constant', disabled: true });
    expect(code).toContain("const label = 'A label long enough to need its own constant';");
    expect(code).toContain('<Checkbox label={label} disabled />');
  });

  it('uses content for children data', () => {
    const code = exampleCode('Text', { children: { a: 'one', b: 'two', c: 'three', d: 'four', e: 'five' } });
    expect(code).toContain('const content = {');
    expect(code).toContain('<Text>{content}</Text>');
  });
});

describe('matrixCode', () => {
  it('keeps the shared constants and prints the props that differ', () => {
    const code = matrixCode('Select', { ...selectBase, clearable: true }, selectBase);
    expect(code).toBe('<Select label="Priority" options={options} clearable />');
    expect(code).not.toContain('{...example}');
  });

  it('never prints a spread fallback for long examples', () => {
    const kanbanBase: ExampleArgs = {
      label: 'Sprint board',
      columns: [
        { id: 'todo', title: 'To do' },
        { id: 'doing', title: 'Doing', limit: 3 },
        { id: 'done', title: 'Done' }
      ]
    };
    const code = matrixCode('Kanban', { ...kanbanBase, readOnly: true }, kanbanBase);
    expect(code).not.toContain('{...example}');
    expect(code).toContain('columns={columns}');
    expect(code).toContain('readOnly');
  });

  it('prints a changed prop literally instead of reusing the shared constant', () => {
    const changed = { ...selectBase, options: [{ value: 'x', label: 'X' }] };
    const code = matrixCode('Select', changed, selectBase);
    expect(code).not.toContain('options={options}');
    expect(code).toContain('options={[');
    expect(code).toContain("    { value: 'x', label: 'X' }");
  });

  it('prints a boolean prop as its bare name', () => {
    const code = matrixCode('Checkbox', { label: 'Send', checked: true }, { label: 'Send' });
    expect(code).toContain('checked');
    expect(code).not.toContain('checked={true}');
  });
});
