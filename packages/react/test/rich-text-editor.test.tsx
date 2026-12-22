/**
 * Spec tests — RichTextEditor (spec/components/RichTextEditor.md; contract: src/RichTextEditor/component.json)
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { act, render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
import { icons } from '@forgekc/core';
import { ForgeKCProvider, RichTextEditor } from '../src';
import { normalizePasteHtml, sanitizeHtml, htmlToMarkdown, type RichTextEditorApi } from '../src/RichTextEditor';

const richTextEditorCss = readFileSync(
  path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'rich-text-editor.css'),
  'utf8'
).replace(/\r\n/g, '\n');

afterEach(cleanup);

const Editor = ({ id, value, onChange, disabled, labelId }: RichTextEditorApi) => (
  <textarea
    id={id}
    aria-labelledby={labelId}
    value={value}
    disabled={disabled}
    onChange={(event) => onChange(event.target.value)}
  />
);

describe('RichTextEditor — labelled wrapper (behaviour 1)', () => {
  it('label is a span with an id and the editor receives the api', () => {
    render(
      <RichTextEditor
        label="Notes"
        hint="Plain text is fine"
        error="Required"
        defaultValue="<p>Hello</p>"
        renderEditor={Editor}
      />
    );

    const label = screen.getByText('Notes') as HTMLSpanElement;
    const field = screen.getByLabelText('Notes') as HTMLTextAreaElement;
    expect(label.tagName).toBe('SPAN');
    expect(label.className).toBe('fkc-rich-text-editor__label');
    expect(label.id).toBeTruthy();
    expect(label.hasAttribute('for')).toBe(false);
    expect(field.getAttribute('aria-labelledby')).toBe(label.id);
    expect(field.value).toBe('<p>Hello</p>');
  });

  it('clicking the label text focuses the editor', () => {
    render(<RichTextEditor label="Notes" renderEditor={Editor} />);
    fireEvent.click(screen.getByText('Notes'));
    expect(document.activeElement).toBe(screen.getByLabelText('Notes'));
  });

  it('clicking the label text focuses a contenteditable editor', () => {
    const ContentEditableEditor = ({ id, labelId }: RichTextEditorApi) => (
      <div
        id={id}
        role="textbox"
        contentEditable
        suppressContentEditableWarning
        aria-labelledby={labelId}
      />
    );
    render(<RichTextEditor label="Notes" renderEditor={ContentEditableEditor} />);
    fireEvent.click(screen.getByText('Notes'));
    expect(document.activeElement).toBe(screen.getByLabelText('Notes'));
  });

  it('labels an app editor that does not set aria-labelledby itself', () => {
    const PlainEditor = ({ id }: RichTextEditorApi) => (
      <div id={id} role="textbox" contentEditable suppressContentEditableWarning />
    );
    render(<RichTextEditor label="Notes" renderEditor={PlainEditor} />);
    const editable = screen.getByLabelText('Notes');
    expect(editable.getAttribute('aria-labelledby')).toBe(screen.getByText('Notes').id);
  });

  it('keeps the aria-label fallback of an app editor when there is no label', () => {
    const FallbackEditor = ({ id }: RichTextEditorApi) => (
      <div id={id} role="textbox" aria-label="Fallback editor" contentEditable suppressContentEditableWarning />
    );
    render(<RichTextEditor renderEditor={FallbackEditor} />);
    const editable = screen.getByLabelText('Fallback editor');
    expect(editable.hasAttribute('aria-labelledby')).toBe(false);
  });

  it('keeps a caller aria-label fallback when there is no label', () => {
    render(<RichTextEditor aria-label="Fallback" renderEditor={() => null} />);
    expect(document.querySelector('.fkc-rich-text-editor')!.getAttribute('aria-label')).toBe('Fallback');
  });

  it('hint and error are linked through aria-describedby and aria-invalid', () => {
    render(
      <RichTextEditor label="Notes" hint="Helpful hint" error="Too long" renderEditor={Editor} />
    );

    const wrap = document.querySelector('.fkc-rich-text-editor__editor')!;
    const ids = wrap.getAttribute('aria-describedby')!.split(' ');
    expect(ids).toContain(screen.getByText('Helpful hint').id);
    expect(ids).toContain(screen.getByText('Too long').id);
    expect(wrap.getAttribute('aria-invalid')).toBe('true');
    expect(document.querySelector('.fkc-rich-text-editor')!.hasAttribute('data-fkc-invalid')).toBe(true);
  });

  it('falls back to the registry label and accepts a provider override', () => {
    const { unmount } = render(<RichTextEditor renderEditor={() => null} />);
    expect(screen.getByText('Rich text editor')).toBeTruthy();
    unmount();

    render(
      <ForgeKCProvider texts={{ 'richTextEditor.label': 'Anotações' }}>
        <RichTextEditor renderEditor={() => null} />
      </ForgeKCProvider>
    );
    expect(screen.getByText('Anotações')).toBeTruthy();
  });

  it('renders the toolbar slot above the editor', () => {
    render(
      <RichTextEditor
        label="Notes"
        toolbar={<button type="button">Bold</button>}
        renderEditor={Editor}
      />
    );
    expect(
      document.querySelector('.fkc-rich-text-editor__toolbar')!.contains(screen.getByRole('button', { name: 'Bold' }))
    ).toBe(true);
  });
});

describe('RichTextEditor — sanitizer (behaviour 2)', () => {
  it('keeps allowed tags and text and removes unknown tags and event handlers', () => {
    const clean = sanitizeHtml(
      '<p onclick="alert(1)">Hi <strong>there</strong><img src="x" onerror="alert(1)"></p>'
    );
    expect(clean).toBe('<p>Hi <strong>there</strong><img src="x"></p>');
  });

  it('drops javascript:, data: and vbscript: URLs from href', () => {
    const clean = sanitizeHtml(
      '<p><a href="javascript:alert(1)">a</a><a href="data:text/html,x">b</a><a href="vbscript:msgbox">c</a></p>'
    );
    expect(clean).not.toContain('href');
    expect(clean).toContain('<a>a</a>');
  });

  it('keeps allowed attributes and adds rel to links with target', () => {
    const clean = sanitizeHtml('<a href="https://example.com" target="_blank" title="Docs">x</a>', {
      allowedAttributes: { a: ['href', 'target', 'title'] }
    });
    expect(clean).toBe(
      '<a href="https://example.com" target="_blank" title="Docs" rel="noopener noreferrer">x</a>'
    );
  });

  it('honours a custom tag allowlist', () => {
    const clean = sanitizeHtml('<p>Hi <strong>there</strong></p>', { allowedTags: ['p'] });
    expect(clean).toBe('<p>Hi there</p>');
  });

  it('returns escaped text content on the server (no DOMParser)', () => {
    vi.stubGlobal('DOMParser', undefined);
    try {
      expect(sanitizeHtml('<p>a & b</p>')).toBe('a &amp; b');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('onChange receives sanitized HTML, never the raw value', () => {
    const onChange = vi.fn();
    render(
      <RichTextEditor
        label="Notes"
        onChange={onChange}
        allowedTags={['p']}
        allowedAttributes={{}}
        renderEditor={Editor}
      />
    );
    fireEvent.change(screen.getByLabelText('Notes'), {
      target: { value: '<p onclick="x">Safe <strong>text</strong></p>' }
    });
    expect(onChange).toHaveBeenCalledWith('<p>Safe text</p>');
  });

  it('controlled values are sanitized before reaching the editor', () => {
    render(
      <RichTextEditor label="Notes" value={'<p onclick="x">Hi</p>'} onChange={() => {}} renderEditor={Editor} />
    );
    expect((screen.getByLabelText('Notes') as HTMLTextAreaElement).value).toBe('<p>Hi</p>');
  });
});

describe('RichTextEditor — read-only rendering (behaviour 3)', () => {
  it('walks the sanitized DOM and creates elements, never raw HTML', () => {
    render(
      <RichTextEditor
        label="Preview"
        readOnly
        defaultValue={'<p>Hello <strong>world</strong></p><script>bad()</script><img src="x">'}
      />
    );

    const content = document.querySelector('.fkc-rich-text-editor__content')!;
    expect(content.getAttribute('contenteditable')).toBe('false');
    expect(content.querySelector('strong')?.textContent).toBe('world');
    expect(content.querySelector('script')).toBeNull();
    expect(content.querySelector('img')?.getAttribute('src')).toBe('x');
    expect(content.textContent).toContain('Hello');
    expect(content.getAttribute('aria-labelledby')).toBe(screen.getByText('Preview').id);
  });
});

describe('RichTextEditor — hidden form input (behaviour 4)', () => {
  it('a named hidden input carries the sanitized HTML', () => {
    render(
      <RichTextEditor
        label="Notes"
        name="notes"
        defaultValue={'<p onclick="x">Hi <strong>there</strong></p>'}
        renderEditor={Editor}
      />
    );
    const hidden = document.querySelector('input[type="hidden"]') as HTMLInputElement;
    expect(hidden.name).toBe('notes');
    expect(hidden.value).toBe('<p>Hi <strong>there</strong></p>');
  });
});

describe('RichTextEditor — built-in engine (ED2)', () => {
  it('mounts a contenteditable textbox when renderEditor is omitted', () => {
    render(<RichTextEditor label="Notes" defaultValue="<p>Hello</p>" />);
    const field = screen.getByRole('textbox', { name: 'Notes' });
    expect(field.getAttribute('contenteditable')).toBe('true');
    expect(field.getAttribute('aria-multiline')).toBe('true');
    expect(field.getAttribute('aria-labelledby')).toBe(screen.getByText('Notes').id);
    expect(field.innerHTML).toBe('<p>Hello</p>');
  });

  it('passes disabled to the built-in editor and marks the root', () => {
    render(<RichTextEditor label="Notes" disabled defaultValue="<p>Hello</p>" />);
    const field = screen.getByRole('textbox', { name: 'Notes' });
    expect(field.getAttribute('contenteditable')).toBe('false');
    expect(field.getAttribute('aria-disabled')).toBe('true');
    expect(document.querySelector('.fkc-rich-text-editor')!.hasAttribute('data-fkc-disabled')).toBe(true);
  });

  it('passes disabled to an app editor', () => {
    render(<RichTextEditor label="Notes" disabled renderEditor={Editor} />);
    expect((screen.getByLabelText('Notes') as HTMLTextAreaElement).disabled).toBe(true);
  });
});

describe('RichTextEditor — audit fixes', () => {
  it('drops script and style elements together with their text', () => {
    const html = sanitizeHtml('<p>Hi</p><script>alert(1)</script><style>p{color:red}</style>');
    expect(html).toContain('Hi');
    expect(html).not.toContain('alert');
    expect(html).not.toContain('color:red');
  });
});

describe('RichTextEditor — toolbar and frame (ED1)', () => {
  it('renders grouped icon buttons with accessible names and aria-pressed state', () => {
    render(<RichTextEditor label="Notes" renderEditor={Editor} />);

    const toolbar = screen.getByRole('toolbar', { name: 'Formatting tools' });
    const bold = screen.getByRole('button', { name: 'Bold' });
    expect(toolbar.contains(bold)).toBe(true);
    expect(bold.getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByRole('button', { name: 'Italic' }).getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByRole('button', { name: 'Clear formatting' }).hasAttribute('aria-pressed')).toBe(false);
    expect(screen.getByRole('combobox', { name: 'Text style' })).toBeTruthy();
    expect(toolbar.querySelectorAll('.fkc-rich-text-editor__divider').length).toBeGreaterThan(0);
    expect(toolbar.querySelector('.fkc-rich-text-editor__frame')).toBeNull();
  });

  it('renders only the requested commands', () => {
    render(<RichTextEditor label="Notes" toolbar={['bold', 'italic']} renderEditor={Editor} />);

    const toolbar = screen.getByRole('toolbar');
    expect(within(toolbar).getAllByRole('button').map((button) => button.getAttribute('aria-label'))).toEqual([
      'Bold',
      'Italic'
    ]);
    expect(screen.queryByRole('button', { name: 'Underline' })).toBeNull();
    expect(screen.queryByRole('combobox')).toBeNull();
  });

  it('toggles the bold state with Mod+B', () => {
    render(<RichTextEditor label="Notes" renderEditor={Editor} />);
    const bold = screen.getByRole('button', { name: 'Bold' });
    const field = screen.getByLabelText('Notes');

    expect(bold.getAttribute('aria-pressed')).toBe('false');
    fireEvent.keyDown(field, { key: 'b', ctrlKey: true });
    expect(bold.getAttribute('aria-pressed')).toBe('true');
    fireEvent.keyDown(field, { key: 'b', metaKey: true });
    expect(bold.getAttribute('aria-pressed')).toBe('false');
  });

  it('reflects the selection state on selectionchange', () => {
    const ContentEditableEditor = ({ id, labelId }: RichTextEditorApi) => (
      <div id={id} role="textbox" contentEditable suppressContentEditableWarning aria-labelledby={labelId}>
        Hello
      </div>
    );
    render(<RichTextEditor label="Notes" renderEditor={ContentEditableEditor} />);

    const editable = screen.getByLabelText('Notes');
    const range = document.createRange();
    range.selectNodeContents(editable);
    document.getSelection()?.removeAllRanges();
    document.getSelection()?.addRange(range);
    Object.defineProperty(document, 'queryCommandState', {
      configurable: true,
      value: (command: string) => command === 'bold'
    });
    try {
      act(() => {
        document.dispatchEvent(new Event('selectionchange'));
      });
      expect(screen.getByRole('button', { name: 'Bold' }).getAttribute('aria-pressed')).toBe('true');
    } finally {
      Reflect.deleteProperty(document, 'queryCommandState');
    }
  });

  it('hides the toolbar with toolbar={false} and in read-only mode', () => {
    const { unmount } = render(<RichTextEditor label="Notes" toolbar={false} renderEditor={Editor} />);
    expect(screen.queryByRole('toolbar')).toBeNull();
    unmount();

    render(<RichTextEditor label="Notes" readOnly renderEditor={Editor} />);
    expect(screen.queryByRole('toolbar')).toBeNull();
  });

  it('shows a muted placeholder when empty and a count when requested', () => {
    render(<RichTextEditor label="Notes" showCount renderEditor={Editor} />);

    expect(screen.getByText('Write something…').className).toBe('fkc-rich-text-editor__placeholder');
    expect(screen.getByText('0 characters · 0 words').className).toBe('fkc-rich-text-editor__footer');
    expect(document.querySelector('.fkc-rich-text-editor__editor')?.hasAttribute('data-fkc-empty')).toBe(true);
  });
});

describe('RichTextEditor — built-in commands (ED2)', () => {
  const installExecCommand = () => {
    const exec = vi.fn(() => true);
    Object.defineProperty(document, 'execCommand', {
      configurable: true,
      writable: true,
      value: exec
    });
    Object.defineProperty(document, 'queryCommandState', {
      configurable: true,
      writable: true,
      value: () => false
    });
    return exec;
  };

  afterEach(() => {
    Reflect.deleteProperty(document, 'execCommand');
    Reflect.deleteProperty(document, 'queryCommandState');
  });

  it('runs bold through execCommand when the toolbar button is clicked', () => {
    const exec = installExecCommand();
    render(<RichTextEditor label="Notes" defaultValue="<p>Hello</p>" />);

    fireEvent.click(screen.getByRole('button', { name: 'Bold' }));

    expect(exec).toHaveBeenCalledWith('bold');
  });

  it('emits sanitized HTML after typing, with script tags stripped', async () => {
    installExecCommand();
    const onChange = vi.fn();
    render(<RichTextEditor label="Notes" onChange={onChange} />);
    const field = screen.getByRole('textbox', { name: 'Notes' });

    vi.useFakeTimers();
    try {
      field.innerHTML = '<p onclick="x">Safe <strong>text</strong></p><script>alert(1)</script>';
      fireEvent.input(field);
      expect(onChange).not.toHaveBeenCalled();

      act(() => {
        vi.advanceTimersByTime(150);
      });
      expect(onChange).toHaveBeenCalledWith('<p>Safe <strong>text</strong></p>');
    } finally {
      vi.useRealTimers();
    }
  });

  it('keeps the hidden input in sync with the sanitized draft', () => {
    installExecCommand();
    render(<RichTextEditor label="Notes" name="notes" defaultValue="<p>Hello</p>" />);
    const field = screen.getByRole('textbox', { name: 'Notes' });

    field.innerHTML = '<p>Changed <b>text</b><script>x</script></p>';
    fireEvent.input(field);

    const hidden = document.querySelector('input[type="hidden"]') as HTMLInputElement;
    expect(hidden.value).toBe('<p>Changed <b>text</b></p>');
  });

  it('inserts a task list with the toolbar and toggles an item checkbox', () => {
    const exec = installExecCommand();
    const onChange = vi.fn();
    render(<RichTextEditor label="Notes" onChange={onChange} />);

    fireEvent.click(screen.getByRole('button', { name: 'Task list' }));
    expect(exec).toHaveBeenCalledWith(
      'insertHTML',
      false,
      expect.stringContaining('data-task-list')
    );

    const { unmount } = render(
      <RichTextEditor
        label="Tasks"
        defaultValue={'<ul data-task-list=""><li data-checked="false"><span data-task-checkbox="" contenteditable="false" role="checkbox" aria-checked="false"></span>&nbsp;Write</li></ul>'}
      />
    );
    const task = document.querySelector('[data-task-checkbox]') as HTMLElement;
    expect(task.closest('li')!.getAttribute('data-checked')).toBe('false');
    fireEvent.click(task);
    expect(task.closest('li')!.getAttribute('data-checked')).toBe('true');
    expect(task.getAttribute('aria-checked')).toBe('true');
    unmount();
  });

  it('opens the link Popover instead of window.prompt and runs createLink', () => {
    const exec = installExecCommand();
    const prompt = vi.spyOn(window, 'prompt').mockImplementation(() => 'https://ignored.test');
    render(<RichTextEditor label="Notes" defaultValue="<p>Hello</p>" />);
    const field = screen.getByRole('textbox', { name: 'Notes' });

    const range = document.createRange();
    range.selectNodeContents(field);
    const selection = document.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);

    fireEvent.click(screen.getByRole('button', { name: 'Link' }));
    expect(screen.getByRole('dialog', { name: 'Insert link' })).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Link URL'), { target: { value: 'https://example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Insert' }));

    expect(prompt).not.toHaveBeenCalled();
    expect(exec).toHaveBeenCalledWith('createLink', false, 'https://example.com');
  });

  it('turns plain-text paste into paragraphs', () => {
    const exec = installExecCommand();
    render(<RichTextEditor label="Notes" />);
    const field = screen.getByRole('textbox', { name: 'Notes' });

    fireEvent.paste(field, {
      clipboardData: {
        getData: (type: string) => (type === 'text/plain' ? 'One\nTwo' : '')
      }
    });

    expect(exec).toHaveBeenCalledWith('insertHTML', false, '<p>One</p><p>Two</p>');
  });

  it('normalises and sanitizes an HTML paste', () => {
    const exec = installExecCommand();
    render(<RichTextEditor label="Notes" />);
    const field = screen.getByRole('textbox', { name: 'Notes' });

    fireEvent.paste(field, {
      clipboardData: {
        getData: (type: string) =>
          type === 'text/html'
            ? '<div style="font-family: Calibri"><span style="font-weight: bold; color: red">Hello</span><script>alert(1)</script></div>'
            : 'Hello'
      }
    });

    expect(exec).toHaveBeenCalledWith('insertHTML', false, '<p><strong>Hello</strong></p>');
  });

  it('shows the placeholder through data-placeholder on the editable region', () => {
    render(<RichTextEditor label="Notes" />);
    const field = screen.getByRole('textbox', { name: 'Notes' });
    expect(field.getAttribute('data-placeholder')).toBe('Write something…');
    expect(field.hasAttribute('data-fkc-empty')).toBe(true);
  });
});

describe('RichTextEditor — sanitizer widening for the built-in engine (ED2)', () => {
  it('keeps b, h1 and a span with text-align only', () => {
    const clean = sanitizeHtml(
      '<h1>Title</h1><p><b>Bold</b> <span style="text-align: center; color: red">Centre</span></p>'
    );
    expect(clean).toContain('<h1>Title</h1>');
    expect(clean).toContain('<b>Bold</b>');
    expect(clean).toContain('style="text-align: center"');
    expect(clean).not.toContain('color');
  });

  it('keeps task-list markers and drops unrelated data attributes', () => {
    const clean = sanitizeHtml(
      '<ul data-task-list="" data-extra="x"><li data-checked="true" data-other="y">Done</li></ul>'
    );
    expect(clean).toContain('data-task-list');
    expect(clean).toContain('data-checked="true"');
    expect(clean).not.toContain('data-extra');
    expect(clean).not.toContain('data-other');
  });

  it('reduces Word/Docs paste markup to semantic structure', () => {
    const cleaned = normalizePasteHtml(
      '<div style="font-family: Calibri"><span style="font-weight: bold; color: red">Hello</span></div>' +
        '<p class="MsoNormal"><a href="javascript:alert(1)">bad</a></p>'
    );
    expect(cleaned).toContain('<p><strong>Hello</strong></p>');
    expect(cleaned).not.toContain('style=');
    expect(cleaned).not.toContain('class=');
    expect(cleaned).not.toContain('javascript:');
    expect(cleaned).toContain('<p>bad</p>');
  });
});

describe('RichTextEditor — images (ED3)', () => {
  const imageFile = (name = 'photo.png') => new File(['image'], name, { type: 'image/png' });

  it('keeps img[src, alt, data-align, data-size] and strips presentation attributes', () => {
    const clean = sanitizeHtml(
      '<img src="https://cdn.test/a.png" alt="A" data-align="center" data-size="large" ' +
        'style="height:10px" width="10" data-extra="x">'
    );
    expect(clean).toContain('src="https://cdn.test/a.png"');
    expect(clean).toContain('alt="A"');
    expect(clean).toContain('data-align="center"');
    expect(clean).toContain('data-size="large"');
    expect(clean).not.toContain('style');
    expect(clean).not.toContain('width');
    expect(clean).not.toContain('data-extra');
  });

  it('strips unsafe image sources but keeps http(s), relative, blob: and data:image', () => {
    expect(sanitizeHtml('<img src="javascript:alert(1)" alt="x">')).toBe('<img alt="x">');
    expect(sanitizeHtml('<img src="data:text/html,x" alt="x">')).toBe('<img alt="x">');
    expect(sanitizeHtml('<img src="vbscript:msgbox" alt="x">')).toBe('<img alt="x">');
    expect(sanitizeHtml('<img src="blob:abc" alt="x">')).toContain('src="blob:abc"');
    expect(sanitizeHtml('<img src="data:image/png;base64,AAAA" alt="x">')).toContain(
      'src="data:image/png;base64,AAAA"'
    );
    expect(sanitizeHtml('<img src="/media/a.png" alt="x">')).toContain('src="/media/a.png"');
  });

  it('drops unknown data-size and data-align values', () => {
    const clean = sanitizeHtml('<img src="https://cdn.test/a.png" data-size="huge" data-align="top">');
    expect(clean).toBe('<img src="https://cdn.test/a.png">');
  });

  it('opens the image Popover with Upload and URL tabs and inserts a URL image', () => {
    render(<RichTextEditor label="Notes" defaultValue="<p>Hello</p>" />);
    const field = screen.getByRole('textbox', { name: 'Notes' });

    fireEvent.click(screen.getByRole('button', { name: 'Image' }));
    const dialog = screen.getByRole('dialog', { name: 'Insert image' });
    expect(within(dialog).getByRole('tab', { name: 'Upload' })).toBeTruthy();
    expect(within(dialog).getByRole('tab', { name: 'URL' })).toBeTruthy();

    fireEvent.click(within(dialog).getByRole('tab', { name: 'URL' }));
    fireEvent.change(within(dialog).getByLabelText('Image URL'), {
      target: { value: 'https://cdn.test/url.png' }
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Insert' }));

    const image = field.querySelector('img');
    expect(image?.getAttribute('src')).toBe('https://cdn.test/url.png');
    expect(image?.getAttribute('data-size')).toBe('medium');
    expect(image?.getAttribute('data-align')).toBe('center');
  });

  it('uploads a pasted image file and inserts it at the caret', async () => {
    const onImageUpload = vi.fn(async () => ({
      src: 'https://cdn.test/pasted.png',
      alt: 'Pasted'
    }));
    render(<RichTextEditor label="Notes" onImageUpload={onImageUpload} />);
    const field = screen.getByRole('textbox', { name: 'Notes' });
    const file = imageFile('pasted.png');

    fireEvent.paste(field, {
      clipboardData: {
        files: [file],
        getData: () => ''
      }
    });

    await waitFor(() => expect(onImageUpload).toHaveBeenCalledWith(file));
    await waitFor(() => expect(field.querySelector('img')).not.toBeNull());
    const image = field.querySelector('img')!;
    expect(image.getAttribute('src')).toBe('https://cdn.test/pasted.png');
    expect(image.getAttribute('alt')).toBe('Pasted');
    expect(image.getAttribute('data-size')).toBe('medium');
    expect(image.getAttribute('data-align')).toBe('center');
  });

  it('uploads a dropped image file', async () => {
    const onImageUpload = vi.fn(async () => ({ src: 'https://cdn.test/dropped.png' }));
    render(<RichTextEditor label="Notes" onImageUpload={onImageUpload} />);
    const field = screen.getByRole('textbox', { name: 'Notes' });
    const file = imageFile('dropped.png');

    fireEvent.drop(field, {
      clientX: 0,
      clientY: 0,
      dataTransfer: { files: [file], types: ['Files'] }
    });

    await waitFor(() => expect(onImageUpload).toHaveBeenCalledWith(file));
    await waitFor(() => expect(field.querySelector('img')).not.toBeNull());
    expect(field.querySelector('img')?.getAttribute('src')).toBe('https://cdn.test/dropped.png');
  });

  it('falls back to an object URL with a development warning when no handler exists', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: () => 'blob:forgekc-test'
    });
    try {
      render(<RichTextEditor label="Notes" />);
      const field = screen.getByRole('textbox', { name: 'Notes' });

      fireEvent.paste(field, {
        clipboardData: {
          files: [imageFile()],
          getData: () => ''
        }
      });

      await waitFor(() =>
        expect(field.querySelector('img')?.getAttribute('src')).toBe('blob:forgekc-test')
      );
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('onImageUpload'));
    } finally {
      Reflect.deleteProperty(URL, 'createObjectURL');
    }
  });

  it('refuses an unsafe src returned by onImageUpload', async () => {
    const onImageUpload = vi.fn(async () => ({ src: 'javascript:alert(1)' }));
    render(<RichTextEditor label="Notes" onImageUpload={onImageUpload} />);
    const field = screen.getByRole('textbox', { name: 'Notes' });

    fireEvent.paste(field, {
      clipboardData: {
        files: [imageFile()],
        getData: () => ''
      }
    });

    await waitFor(() => expect(onImageUpload).toHaveBeenCalled());
    await waitFor(() => expect(field.querySelector('img')).toBeNull());
  });

  it('selects an inserted image and changes its data-size from the floating toolbar', () => {
    render(
      <RichTextEditor
        label="Notes"
        defaultValue={
          '<p>Hi</p><img src="https://cdn.test/a.png" alt="A" data-size="small" data-align="left">'
        }
      />
    );
    const image = document.querySelector('img')!;

    fireEvent.click(image);
    const toolbar = screen.getByRole('toolbar', { name: 'Image options' });
    fireEvent.click(within(toolbar).getByRole('button', { name: 'Large' }));

    expect(image.getAttribute('data-size')).toBe('large');

    fireEvent.change(within(toolbar).getByLabelText('Alt text'), {
      target: { value: 'New alt' }
    });
    expect(image.getAttribute('alt')).toBe('New alt');
  });
});

describe('RichTextEditor — tables, source and save (ED4)', () => {
  const selectNode = (node: Node) => {
    const range = document.createRange();
    range.selectNodeContents(node);
    range.collapse(true);
    const selection = document.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
  };

  const selectInTable = (cell: Element) => {
    selectNode(cell);
    act(() => {
      document.dispatchEvent(new Event('selectionchange'));
    });
  };

  it('inserts a 3×3 table from the toolbar', () => {
    render(<RichTextEditor label="Notes" />);
    const field = screen.getByRole('textbox', { name: 'Notes' });

    selectNode(field);
    fireEvent.click(screen.getByRole('button', { name: 'Table' }));

    const table = field.querySelector('table');
    expect(table).not.toBeNull();
    expect(table!.querySelectorAll('thead tr')).toHaveLength(1);
    expect(table!.querySelectorAll('th')).toHaveLength(3);
    expect(table!.querySelectorAll('tbody tr')).toHaveLength(2);
    expect(table!.querySelectorAll('td')).toHaveLength(6);
  });

  it('adds a row from the floating table toolbar', () => {
    render(
      <RichTextEditor
        label="Notes"
        defaultValue="<table><thead><tr><th>A</th></tr></thead><tbody><tr><td>B</td></tr></tbody></table>"
      />
    );
    const field = screen.getByRole('textbox', { name: 'Notes' });
    selectInTable(field.querySelector('td')!);

    const toolbar = screen.getByRole('toolbar', { name: 'Table actions' });
    fireEvent.click(within(toolbar).getByRole('button', { name: 'Insert row below' }));

    expect(field.querySelectorAll('tbody tr')).toHaveLength(2);
  });

  it('opens the context menu with clipboard and table actions on right click', () => {
    render(
      <RichTextEditor
        label="Notes"
        defaultValue="<table><tbody><tr><td>A</td></tr></tbody></table>"
      />
    );
    const field = screen.getByRole('textbox', { name: 'Notes' });
    selectInTable(field.querySelector('td')!);

    fireEvent.contextMenu(field, { clientX: 12, clientY: 12 });

    const menu = screen.getByRole('menu', { name: 'Editor actions' });
    expect(within(menu).getByRole('menuitem', { name: /Paste as plain text/ })).toBeTruthy();
    expect(within(menu).getByRole('menuitem', { name: /Insert row below/ })).toBeTruthy();
    expect(within(menu).getByRole('menuitem', { name: /Delete table/ })).toBeTruthy();
  });

  it('moves between cells with Tab and appends a row from the last cell', () => {
    render(
      <RichTextEditor
        label="Notes"
        defaultValue="<table><tbody><tr><td>A</td><td>B</td></tr></tbody></table>"
      />
    );
    const field = screen.getByRole('textbox', { name: 'Notes' });
    selectInTable(field.querySelector('td')!);

    fireEvent.keyDown(field, { key: 'Tab' });
    const afterFirst = document.getSelection()?.anchorNode;
    const firstAnchor =
      afterFirst?.nodeType === 1 ? (afterFirst as Element) : afterFirst?.parentElement;
    expect(firstAnchor?.closest('td')?.textContent).toBe('B');

    fireEvent.keyDown(field, { key: 'Tab' });
    expect(field.querySelectorAll('tr')).toHaveLength(2);
  });

  it('keeps table tags and numeric colspan/rowspan only', () => {
    const clean = sanitizeHtml(
      '<table><thead><tr><th colspan="2" rowspan="x">A</th></tr></thead>' +
        '<tbody><tr><td colspan="abc">B</td></tr></tbody></table>'
    );
    expect(clean).toContain('<table>');
    expect(clean).toContain('<thead>');
    expect(clean).toContain('colspan="2"');
    expect(clean).not.toContain('rowspan');
    expect(clean).not.toContain('colspan="abc"');
  });

  it('round-trips content through source mode', () => {
    const original = '<p>Hello <strong>world</strong></p><ul><li>One</li><li>Two</li></ul>';
    render(<RichTextEditor label="Notes" defaultValue={original} />);
    const field = screen.getByRole('textbox', { name: 'Notes' });

    fireEvent.click(screen.getByRole('button', { name: 'HTML source' }));
    const source = screen.getByRole('textbox', { name: 'HTML source' }) as HTMLTextAreaElement;
    expect(source.className).toContain('fkc-rich-text-editor__source');
    expect(source.value).toContain('<p>Hello <strong>world</strong></p>');
    expect(source.value).toContain('\n<ul>');

    fireEvent.click(screen.getByRole('button', { name: 'HTML source' }));
    expect(screen.getByRole('textbox', { name: 'Notes' }).innerHTML).toBe(original);
    expect(field.isConnected).toBe(false);
  });

  it('fires onSave on Mod+S and Mod+Enter with sanitized HTML', () => {
    const onSave = vi.fn();
    render(<RichTextEditor label="Notes" defaultValue="<p>Hello</p>" onSave={onSave} />);
    const field = screen.getByRole('textbox', { name: 'Notes' });

    fireEvent.keyDown(field, { key: 's', ctrlKey: true });
    expect(onSave).toHaveBeenCalledWith('<p>Hello</p>');

    fireEvent.keyDown(field, { key: 'Enter', metaKey: true });
    expect(onSave).toHaveBeenLastCalledWith('<p>Hello</p>');
  });

  it('exports the editor subset as Markdown', () => {
    const markdown = htmlToMarkdown(
      '<h2>Release</h2>' +
        '<p>Hello <strong>bold</strong> <em>italic</em> <s>old</s> ' +
        '<code>npm i</code> <a href="https://forgekc.dev">docs</a></p>' +
        '<ul data-task-list=""><li data-checked="false">Open</li><li data-checked="true">Done</li></ul>' +
        '<ol><li>First</li></ol>' +
        '<blockquote><p>Quote</p></blockquote>' +
        '<table><thead><tr><th>A</th><th>B</th></tr></thead>' +
        '<tbody><tr><td>1</td><td>2</td></tr></tbody></table>'
    );

    expect(markdown).toContain('## Release');
    expect(markdown).toContain('**bold**');
    expect(markdown).toContain('*italic*');
    expect(markdown).toContain('~~old~~');
    expect(markdown).toContain('`npm i`');
    expect(markdown).toContain('[docs](https://forgekc.dev)');
    expect(markdown).toContain('- [ ] Open');
    expect(markdown).toContain('- [x] Done');
    expect(markdown).toContain('1. First');
    expect(markdown).toContain('> Quote');
    expect(markdown).toContain('| A | B |');
    expect(markdown).toContain('| --- | --- |');
    expect(markdown).toContain('| 1 | 2 |');
  });
});

describe('RichTextEditor — sticky toolbar and max height (RT5)', () => {
  it('declares a sticky toolbar and scrolls only the content when maxHeight is set', () => {
    expect(richTextEditorCss).toMatch(/\.fkc-rich-text-editor__toolbar\s*\{[\s\S]*?position:\s*sticky/);
    expect(richTextEditorCss).toContain('--_sticky-top: 0;');
    expect(richTextEditorCss).toContain('--_max-h: none;');
    expect(richTextEditorCss).toContain(
      'inset-block-start: var(--fkc-rich-text-editor-sticky-top, var(--_sticky-top))'
    );
    expect(richTextEditorCss).toContain('max-block-size: var(--fkc-rich-text-editor-max-h, var(--_max-h))');
    expect(richTextEditorCss).toMatch(/\[data-fkc-max-h\][\s\S]*?overflow:\s*auto/);
    expect(richTextEditorCss).toContain('[data-fkc-stuck]');
    expect(richTextEditorCss).not.toContain('overflow: hidden');

    render(<RichTextEditor label="Notes" maxHeight={240} defaultValue="<p>Hello</p>" />);
    const frame = document.querySelector('.fkc-rich-text-editor__frame') as HTMLElement;
    expect(frame.hasAttribute('data-fkc-max-h')).toBe(true);
    expect(frame.style.getPropertyValue('--fkc-rich-text-editor-max-h')).toBe('240px');
    expect(document.querySelector('.fkc-rich-text-editor__editor')).not.toBeNull();
  });

  it('toggles data-fkc-stuck from the sentinel IntersectionObserver', () => {
    let callback: IntersectionObserverCallback | undefined;
    const observe = vi.fn();
    const disconnect = vi.fn();
    class MockIntersectionObserver {
      constructor(cb: IntersectionObserverCallback) {
        callback = cb;
      }
      observe = observe;
      unobserve = vi.fn();
      disconnect = disconnect;
      takeRecords = () => [] as IntersectionObserverEntry[];
    }

    const original = (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver;
    (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver =
      MockIntersectionObserver;
    try {
      render(<RichTextEditor label="Notes" defaultValue="<p>Hello</p>" />);
      const frame = document.querySelector('.fkc-rich-text-editor__frame') as HTMLElement;
      expect(observe).toHaveBeenCalledTimes(1);
      expect(frame.hasAttribute('data-fkc-stuck')).toBe(false);

      act(() => {
        callback?.(
          [{ isIntersecting: false } as IntersectionObserverEntry],
          {} as IntersectionObserver
        );
      });
      expect(frame.hasAttribute('data-fkc-stuck')).toBe(true);

      act(() => {
        callback?.(
          [{ isIntersecting: true } as IntersectionObserverEntry],
          {} as IntersectionObserver
        );
      });
      expect(frame.hasAttribute('data-fkc-stuck')).toBe(false);
    } finally {
      if (original === undefined) {
        delete (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver;
      } else {
        (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver = original;
      }
    }
  });
});

describe('RichTextEditor — table toolbar icons (RT6)', () => {
  const selectInTable = (cell: Element) => {
    const range = document.createRange();
    range.selectNodeContents(cell);
    range.collapse(true);
    const selection = document.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    act(() => {
      document.dispatchEvent(new Event('selectionchange'));
    });
  };

  it('uses the dedicated insert/delete icons and marks destructive buttons', () => {
    render(
      <RichTextEditor
        label="Notes"
        defaultValue="<table><thead><tr><th>A</th></tr></thead><tbody><tr><td>B</td></tr></tbody></table>"
      />
    );
    const field = screen.getByRole('textbox', { name: 'Notes' });
    selectInTable(field.querySelector('td')!);

    const toolbar = screen.getByRole('toolbar', { name: 'Table actions' });
    const icon = (name: string) =>
      within(toolbar).getByRole('button', { name }).querySelector('path')!.getAttribute('d');

    expect(icon('Insert row above')).toBe(icons.tableRowAbove.d);
    expect(icon('Insert row below')).toBe(icons.tableRowBelow.d);
    expect(icon('Insert column left')).toBe(icons.tableColumnLeft.d);
    expect(icon('Insert column right')).toBe(icons.tableColumnRight.d);
    expect(icon('Delete row')).toBe(icons.tableRowDelete.d);
    expect(icon('Delete column')).toBe(icons.tableColumnDelete.d);
    expect(icon('Delete table')).toBe(icons.tableDelete.d);

    for (const name of ['Delete row', 'Delete column', 'Delete table']) {
      expect(within(toolbar).getByRole('button', { name }).className).toContain(
        'fkc-rich-text-editor__tool--danger'
      );
    }
    expect(richTextEditorCss).toMatch(
      /\.fkc-rich-text-editor__tool--danger:hover:not\(:disabled\)\s*\{[^}]*color:\s*var\(--fkc-color-danger-text\)/
    );
  });
});

describe('RichTextEditor — context menu and clipboard (RT7)', () => {
  const installExecCommand = () => {
    const exec = vi.fn(() => true);
    Object.defineProperty(document, 'execCommand', {
      configurable: true,
      writable: true,
      value: exec
    });
    Object.defineProperty(document, 'queryCommandState', {
      configurable: true,
      writable: true,
      value: () => false
    });
    return exec;
  };

  const setClipboard = (clipboard: Partial<Clipboard>) => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: clipboard
    });
  };

  const selectText = (node: Node) => {
    const range = document.createRange();
    range.selectNodeContents(node);
    const selection = document.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
  };

  afterEach(() => {
    Reflect.deleteProperty(document, 'execCommand');
    Reflect.deleteProperty(document, 'queryCommandState');
    Reflect.deleteProperty(navigator, 'clipboard');
    vi.unstubAllGlobals();
  });

  it('right-click opens clipboard, formatting and link groups with Kbd shortcuts', () => {
    render(<RichTextEditor label="Notes" defaultValue="<p>Hello</p>" />);
    const field = screen.getByRole('textbox', { name: 'Notes' });

    fireEvent.contextMenu(field, { clientX: 12, clientY: 12 });

    const menu = screen.getByRole('menu', { name: 'Editor actions' });
    for (const name of [
      'Cut',
      'Copy',
      'Paste',
      'Paste as plain text',
      'Select all',
      'Bold',
      'Italic',
      'Underline',
      'Clear formatting',
      'Insert link',
      'Edit link',
      'Remove link'
    ]) {
      expect(within(menu).getByRole('menuitem', { name })).toBeTruthy();
    }
    expect(within(menu).queryByRole('menuitem', { name: 'Insert row above' })).toBeNull();
    expect(menu.querySelectorAll('kbd').length).toBeGreaterThan(0);
  });

  it('also wraps an app editor so right-click works there', () => {
    render(<RichTextEditor label="Notes" defaultValue="<p>Hello</p>" renderEditor={Editor} />);

    fireEvent.contextMenu(screen.getByLabelText('Notes'), { clientX: 8, clientY: 8 });

    expect(screen.getByRole('menu', { name: 'Editor actions' })).toBeTruthy();
  });

  it('adds table items only when the target is inside a table', () => {
    render(
      <RichTextEditor
        label="Notes"
        defaultValue="<table><tbody><tr><td>A</td></tr></tbody></table>"
      />
    );
    const field = screen.getByRole('textbox', { name: 'Notes' });

    fireEvent.contextMenu(field, { clientX: 12, clientY: 12 });
    expect(
      within(screen.getByRole('menu', { name: 'Editor actions' })).queryByRole('menuitem', {
        name: 'Insert row above'
      })
    ).toBeNull();
    // Close the first menu before opening the table menu.
    fireEvent.keyDown(screen.getByRole('menuitem', { name: 'Copy' }), { key: 'Escape' });

    selectText(field.querySelector('td')!);
    fireEvent.contextMenu(field.querySelector('td')!, { clientX: 12, clientY: 12 });

    const menu = screen.getByRole('menu', { name: 'Editor actions' });
    for (const name of [
      'Insert row above',
      'Insert row below',
      'Insert column left',
      'Insert column right',
      'Delete row',
      'Delete column',
      'Delete table'
    ]) {
      expect(within(menu).getByRole('menuitem', { name })).toBeTruthy();
    }
  });

  it('enables Edit link and Remove link only when the caret is in a link', () => {
    const exec = installExecCommand();
    render(
      <RichTextEditor
        label="Notes"
        defaultValue={'<p><a href="https://example.com">Docs</a></p>'}
      />
    );
    const field = screen.getByRole('textbox', { name: 'Notes' });

    fireEvent.contextMenu(field, { clientX: 12, clientY: 12 });
    let menu = screen.getByRole('menu', { name: 'Editor actions' });
    expect(
      within(menu).getByRole('menuitem', { name: 'Edit link' }).getAttribute('aria-disabled')
    ).toBe('true');

    fireEvent.keyDown(within(menu).getByRole('menuitem', { name: 'Copy' }), { key: 'Escape' });
    selectText(field.querySelector('a')!);
    fireEvent.contextMenu(field.querySelector('a')!, { clientX: 12, clientY: 12 });

    menu = screen.getByRole('menu', { name: 'Editor actions' });
    expect(
      within(menu).getByRole('menuitem', { name: 'Edit link' }).hasAttribute('aria-disabled')
    ).toBe(false);

    fireEvent.click(within(menu).getByRole('menuitem', { name: 'Remove link' }));
    expect(exec).toHaveBeenCalledWith('unlink');
  });

  it('opens from Shift+F10 and the ContextMenu key, and Escape returns focus', async () => {
    render(<RichTextEditor label="Notes" defaultValue="<p>Hello</p>" />);
    const field = screen.getByRole('textbox', { name: 'Notes' });
    selectText(field);

    fireEvent.keyDown(field, { key: 'F10', shiftKey: true });
    expect(screen.getByRole('menu', { name: 'Editor actions' })).toBeTruthy();

    await waitFor(() =>
      expect(document.activeElement?.getAttribute('role')).toBe('menuitem')
    );
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });

    await waitFor(() =>
      expect(screen.queryByRole('menu', { name: 'Editor actions' })).toBeNull()
    );
    expect(document.activeElement).toBe(field);

    fireEvent.keyDown(field, { key: 'ContextMenu' });
    expect(screen.getByRole('menu', { name: 'Editor actions' })).toBeTruthy();
  });

  it('keeps only Copy and Select all in read-only mode', () => {
    render(
      <RichTextEditor label="Preview" readOnly defaultValue="<p>Hello <strong>world</strong></p>" />
    );
    const content = screen.getByRole('textbox', { name: 'Preview' });

    fireEvent.contextMenu(content, { clientX: 10, clientY: 10 });

    const menu = screen.getByRole('menu', { name: 'Editor actions' });
    expect(within(menu).getAllByRole('menuitem')).toHaveLength(2);
    expect(within(menu).getByRole('menuitem', { name: 'Copy' })).toBeTruthy();
    expect(within(menu).getByRole('menuitem', { name: 'Select all' })).toBeTruthy();
    expect(within(menu).queryByRole('menuitem', { name: 'Cut' })).toBeNull();
    expect(within(menu).queryByRole('menuitem', { name: 'Bold' })).toBeNull();
  });

  it('copies HTML and plain text through navigator.clipboard', async () => {
    const write = vi.fn(async () => {});
    const written: Array<Record<string, Blob>> = [];
    class MockClipboardItem {
      constructor(public data: Record<string, Blob>) {
        written.push(data);
      }
    }
    vi.stubGlobal('ClipboardItem', MockClipboardItem);
    setClipboard({ write } as unknown as Clipboard);

    render(<RichTextEditor label="Notes" defaultValue="<p>Hello <strong>world</strong></p>" />);
    const field = screen.getByRole('textbox', { name: 'Notes' });
    selectText(field);

    fireEvent.contextMenu(field, { clientX: 12, clientY: 12 });
    fireEvent.click(
      within(screen.getByRole('menu', { name: 'Editor actions' })).getByRole('menuitem', {
        name: 'Copy'
      })
    );

    await waitFor(() => expect(write).toHaveBeenCalledTimes(1));
    expect(Object.keys(written[0]!).sort()).toEqual(['text/html', 'text/plain']);
    expect(await written[0]!['text/html']!.text()).toContain('<strong>world</strong>');
    expect(await written[0]!['text/plain']!.text()).toBe('Hello world');
  });

  it('pastes text through navigator.clipboard', async () => {
    const exec = installExecCommand();
    const readText = vi.fn(async () => 'Pasted');
    setClipboard({ readText } as unknown as Clipboard);

    render(<RichTextEditor label="Notes" />);
    const field = screen.getByRole('textbox', { name: 'Notes' });

    fireEvent.contextMenu(field, { clientX: 12, clientY: 12 });
    fireEvent.click(
      within(screen.getByRole('menu', { name: 'Editor actions' })).getByRole('menuitem', {
        name: 'Paste'
      })
    );

    await waitFor(() => expect(readText).toHaveBeenCalledTimes(1));
    expect(exec).toHaveBeenCalledWith('insertHTML', false, '<p>Pasted</p>');
  });

  it('shows the Use Ctrl+V hint when clipboard reading is rejected', async () => {
    const read = vi.fn(async () => {
      throw new Error('NotAllowedError');
    });
    const readText = vi.fn(async () => {
      throw new Error('NotAllowedError');
    });
    setClipboard({ read, readText } as unknown as Clipboard);

    render(<RichTextEditor label="Notes" />);
    const field = screen.getByRole('textbox', { name: 'Notes' });

    fireEvent.contextMenu(field, { clientX: 12, clientY: 12 });
    fireEvent.click(
      within(screen.getByRole('menu', { name: 'Editor actions' })).getByRole('menuitem', {
        name: 'Paste'
      })
    );

    const hint = await screen.findByRole('status');
    expect(hint.textContent).toMatch(/Use (Ctrl\+|⌘)V/);
  });
});

describe('RichTextEditor — customization contract', () => {
  it('a provider default fills an undefined prop', () => {
    render(
      <ForgeKCProvider config={{ components: { defaults: { RichTextEditor: { hint: 'From config' } } } }}>
        <RichTextEditor label="Notes" />
      </ForgeKCProvider>
    );
    expect(screen.getByText('From config').className).toContain('fkc-rich-text-editor__hint');
  });

  it('classNames.label lands on the label and style lands on the root', () => {
    const { container } = render(
      <RichTextEditor label="Notes" classNames={{ label: 'my-label' }} style={{ marginTop: 4 }} />
    );
    const root = container.querySelector('.fkc-rich-text-editor') as HTMLElement;
    expect(root.querySelector('.my-label')).toBeTruthy();
    expect(root.style.marginTop).toBe('4px');
  });

  it('unstyled drops the base classes but keeps data-* and ARIA', () => {
    const { container } = render(<RichTextEditor label="Notes" unstyled className="app-editor" />);
    const root = container.querySelector('.app-editor') as HTMLElement;
    expect(root.className.split(' ')).not.toContain('fkc-rich-text-editor');
    expect(root.querySelector('[role="toolbar"]')).toBeTruthy();
    expect(root.querySelector('[aria-labelledby]')).toBeTruthy();
  });
});
