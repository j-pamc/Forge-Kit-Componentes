/**
 * Paste conversion: each source (Word, Google Docs, PDF text, Markdown text, web HTML and the
 * editor itself) ends up in the editor's own vocabulary, and everything stays sanitized.
 */
import { describe, it, expect, afterEach, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { RichTextEditor } from '../src';
import { detectPasteSource, pasteToHtml, RTE_CLIPBOARD_ATTRIBUTE } from '../src/RichTextEditor/paste';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const WORD = `<html xmlns:o="urn:schemas-microsoft-com:office:office"><head><style>p.MsoNormal{margin:0}</style></head><body>
<!--[if gte mso 9]><xml><o:OfficeDocumentSettings/></xml><![endif]-->
<h1 class="MsoHeading1">Release plan<o:p></o:p></h1>
<p class="MsoNormal"><b>Bold</b> and <span style="font-style:italic">italic</span> text<o:p></o:p></p>
<p class="MsoListParagraph" style="mso-list:l0 level1 lfo1"><span style="mso-list:Ignore">·<span>&nbsp;&nbsp;</span></span>First bullet</p>
<p class="MsoListParagraph" style="mso-list:l0 level2 lfo1"><span style="mso-list:Ignore">o<span>&nbsp;</span></span>Nested bullet</p>
<p class="MsoListParagraph" style="mso-list:l1 level1 lfo2"><span style="mso-list:Ignore">1.<span>&nbsp;</span></span>First step</p>
<p class="MsoListParagraph" style="mso-list:l1 level1 lfo2"><span style="mso-list:Ignore">2.<span>&nbsp;</span></span>Second step</p>
</body></html>`;

const DOCS = `<meta charset="utf-8"><b style="font-weight:normal;" id="docs-internal-guid-1a2b3c"><p dir="ltr"><span style="font-weight:700;">Strong</span> <span style="font-style:italic;">soft</span> <span style="text-decoration:underline;">under</span> <span style="text-decoration:line-through;">gone</span></p><ul><li dir="ltr" aria-level="1"><p dir="ltr"><span>One</span></p></li><li dir="ltr" aria-level="2" style="margin-left:36pt"><p dir="ltr"><span>Inner</span></p></li></ul></b>`;

const PDF = `The quarterly report shows that the new
onboarding flow reduced drop-off by a third.

• Faster sign-up
• Clearer pricing
The team will con-
tinue the work next quarter.`;

const MARKDOWN = `# Notes

Some **bold** words and a [link](https://example.com).

- one
- two`;

describe('detectPasteSource', () => {
  it('recognises each source from the clipboard payload', () => {
    expect(detectPasteSource(`<div ${RTE_CLIPBOARD_ATTRIBUTE}><p>x</p></div>`, 'x')).toBe('editor');
    expect(detectPasteSource(WORD, '')).toBe('word');
    expect(detectPasteSource(DOCS, '')).toBe('docs');
    expect(detectPasteSource('<p>Plain <em>web</em> page</p>', '')).toBe('html');
    expect(detectPasteSource('', MARKDOWN)).toBe('markdown');
    expect(detectPasteSource('', PDF)).toBe('pdf');
    expect(detectPasteSource('', 'Just one line.')).toBe('text');
  });
});

describe('pasteToHtml', () => {
  it('turns Word HTML into headings, emphasis and real nested lists without Office markup', () => {
    const html = pasteToHtml(WORD, '');
    expect(html).toContain('<h1>Release plan</h1>');
    expect(html).toMatch(/<strong>Bold<\/strong>/);
    expect(html).toMatch(/<em>italic<\/em>/);
    expect(html).toMatch(/<ul><li>First bullet<ul><li>Nested bullet<\/li><\/ul><\/li><\/ul>/);
    expect(html).toMatch(/<ol><li>First step<\/li><li>Second step<\/li><\/ol>/);
    expect(html).not.toMatch(/Mso|mso-|o:p|<style|<!--|·/);
  });

  it('maps Google Docs styled spans and keeps list nesting from aria-level', () => {
    const html = pasteToHtml(DOCS, '');
    expect(html).toMatch(/<strong>Strong<\/strong>/);
    expect(html).toMatch(/<em>soft<\/em>/);
    expect(html).toMatch(/<u>under<\/u>/);
    expect(html).toMatch(/<s>gone<\/s>/);
    expect(html).toMatch(/<ul><li>One<ul><li>Inner<\/li><\/ul><\/li><\/ul>/);
    expect(html).not.toContain('docs-internal-guid');
  });

  it('rebuilds PDF paragraphs, bullets and hyphenated words', () => {
    const html = pasteToHtml('', PDF);
    expect(html).toContain('<p>The quarterly report shows that the new onboarding flow reduced drop-off by a third.</p>');
    expect(html).toMatch(/<ul><li>Faster sign-up<\/li><li>Clearer pricing<\/li><\/ul>/);
    expect(html).toContain('continue the work next quarter.');
  });

  it('converts Markdown text with the editor converter', () => {
    const html = pasteToHtml('', MARKDOWN);
    expect(html).toContain('<h1>Notes</h1>');
    expect(html).toMatch(/<strong>bold<\/strong>/);
    expect(html).toMatch(/<a href="https:\/\/example.com"[^>]*>link<\/a>/);
    expect(html).toMatch(/<ul><li>one<\/li><li>two<\/li><\/ul>/);
  });

  it('keeps HTML copied from the editor unchanged on a second paste', () => {
    const inner = '<h2>Title</h2><p><strong>Bold</strong> and <a href="https://example.com">link</a></p><ol><li>one</li></ol>';
    const once = pasteToHtml(`<div ${RTE_CLIPBOARD_ATTRIBUTE}>${inner}</div>`, '');
    expect(once).toMatch(/^<h2>Title<\/h2><p><strong>Bold<\/strong> and <a href="https:\/\/example.com"[^>]*>link<\/a><\/p><ol><li>one<\/li><\/ol>$/);
    expect(pasteToHtml(`<div ${RTE_CLIPBOARD_ATTRIBUTE}>${once}</div>`, '')).toBe(once);
  });

  it('still removes scripts, event handlers and javascript URLs from every source', () => {
    const hostile =
      '<p onclick="alert(1)">Hi<script>alert(1)</script><img src="x" onerror="alert(1)"><a href="javascript:alert(1)">x</a></p>';
    for (const html of [hostile, `<div ${RTE_CLIPBOARD_ATTRIBUTE}>${hostile}</div>`, WORD.replace('</body>', `${hostile}</body>`)]) {
      const out = pasteToHtml(html, '');
      expect(out).not.toMatch(/<script|onclick|onerror|javascript:/i);
    }
    expect(pasteToHtml('', '# T\n\n**x** [y](javascript:alert(1))')).not.toMatch(/javascript:/i);
  });

  it('returns plain paragraphs for ordinary text', () => {
    const html = pasteToHtml('', 'One line.\n\nSecond paragraph.');
    expect(html).toContain('<p>One line.</p>');
    expect(html).toContain('<p>Second paragraph.</p>');
    expect(html).not.toMatch(/<h\d|<ul|<ol/);
  });
});

describe('RichTextEditor paste', () => {
  const installExec = () => {
    const exec = vi.fn(() => true);
    Object.defineProperty(document, 'execCommand', { configurable: true, value: exec });
    return exec;
  };
  const insertedHtml = (exec: ReturnType<typeof vi.fn>) =>
    exec.mock.calls.filter((call) => call[0] === 'insertHTML').map((call) => String(call[2])).pop() ?? '';
  const pasteInto = (editor: HTMLElement, data: Record<string, string>) =>
    fireEvent.paste(editor, { clipboardData: { getData: (type: string) => data[type] ?? '' } });

  it('inserts converted Markdown into the editor', () => {
    const exec = installExec();
    render(<RichTextEditor label="Notes" />);
    const editor = screen.getByRole('textbox', { name: 'Notes' });
    pasteInto(editor, { 'text/plain': MARKDOWN });
    const html = insertedHtml(exec);
    expect(html).toContain('<h1>Notes</h1>');
    expect(html).toMatch(/<ul><li>one<\/li><li>two<\/li><\/ul>/);
  });

  it('pastes plain text only after Ctrl+Shift+V', () => {
    const exec = installExec();
    render(<RichTextEditor label="Notes" />);
    const editor = screen.getByRole('textbox', { name: 'Notes' });
    fireEvent.keyDown(editor, { key: 'v', ctrlKey: true, shiftKey: true });
    pasteInto(editor, { 'text/html': '<h1>Big</h1>', 'text/plain': 'Big' });
    const html = insertedHtml(exec);
    expect(html).toContain('Big');
    expect(html).not.toContain('<h1>');
  });
});
