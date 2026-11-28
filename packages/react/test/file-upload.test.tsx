/**
 * Spec tests — FileUpload (spec/components/FileUpload.md; contract: src/FileUpload/component.json)
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ForgeKCProvider, FileUpload } from '../src';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const makeFile = (name: string, type = '', content = 'x') => new File([content], name, { type });

const fileInput = (container: HTMLElement) =>
  container.querySelector('input[type="file"]') as HTMLInputElement;

const choose = (input: HTMLInputElement, files: File[]) =>
  fireEvent.change(input, { target: { files } });

describe('FileUpload — drop zone and keyboard access', () => {
  it('renders a named drop zone with a visually-hidden file input and a hint link', () => {
    const { container } = render(<FileUpload label="Attachments" hint="PDF only" />);
    const zone = screen.getByRole('group', { name: 'Attachments' });
    const input = fileInput(container);
    const hint = screen.getByText('PDF only');

    expect(zone.contains(input)).toBe(true);
    expect(input.className).toContain('fkc-visually-hidden');
    expect(input.getAttribute('type')).toBe('file');
    expect(zone.getAttribute('aria-describedby')).toContain(hint.id);
    expect(input.getAttribute('aria-describedby')).toContain(hint.id);
  });

  it('opens the file picker from the button with click, Enter and Space', () => {
    const { container } = render(<FileUpload label="Attachments" />);
    const input = fileInput(container);
    const open = vi.spyOn(input, 'click').mockImplementation(() => {});
    const button = screen.getByRole('button', { name: 'Choose files' });

    expect(button.tagName).toBe('BUTTON');
    expect(button.getAttribute('type')).toBe('button');
    expect(button.tabIndex).toBe(0);

    fireEvent.click(button);
    expect(open).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(button, { key: 'Enter' });
    expect(open).toHaveBeenCalledTimes(2);

    fireEvent.keyDown(button, { key: ' ' });
    expect(open).toHaveBeenCalledTimes(3);
  });
});

describe('FileUpload — validation', () => {
  it('accepts a valid file and reports the File list to onChange', () => {
    const onChange = vi.fn();
    const { container } = render(
      <FileUpload label="Attachments" accept=".pdf" onChange={onChange} />
    );
    const report = makeFile('report.pdf', 'application/pdf', 'hello');

    choose(fileInput(container), [report]);

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0]?.[0]).toEqual([report]);
    expect(screen.getByText('report.pdf')).toBeTruthy();
    expect(screen.getByText('5 B')).toBeTruthy();
  });

  it('checks the extension when the browser gives no MIME type', () => {
    const onChange = vi.fn();
    const { container } = render(
      <FileUpload label="Attachments" accept=".pdf" onChange={onChange} />
    );

    choose(fileInput(container), [makeFile('scan.PDF', '')]);

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(screen.getByText('scan.PDF')).toBeTruthy();
  });

  it('rejects a wrong type, lists the reason and calls onReject', () => {
    const onReject = vi.fn();
    const { container } = render(
      <FileUpload label="Attachments" accept="image/*" onReject={onReject} />
    );
    const notes = makeFile('notes.txt', 'text/plain');

    choose(fileInput(container), [notes]);

    expect(onReject).toHaveBeenCalledWith([{ file: notes, reason: 'type' }]);
    expect(screen.getAllByText('notes.txt rejected: File type not allowed').length).toBeGreaterThan(0);
    expect(screen.queryByText('notes.txt')).toBeNull();
  });

  it('rejects a file above maxSize', () => {
    const onReject = vi.fn();
    const { container } = render(
      <FileUpload label="Attachments" maxSize={5} onReject={onReject} />
    );
    const big = makeFile('big.txt', 'text/plain', '1234567890');

    choose(fileInput(container), [big]);

    expect(onReject).toHaveBeenCalledWith([{ file: big, reason: 'size' }]);
    expect(screen.getAllByText('big.txt rejected: File is too large').length).toBeGreaterThan(0);
  });

  it('rejects files above maxFiles and keeps the accepted ones', () => {
    const onReject = vi.fn();
    const onChange = vi.fn();
    const { container } = render(
      <FileUpload
        label="Attachments"
        multiple
        maxFiles={1}
        onChange={onChange}
        onReject={onReject}
      />
    );
    const first = makeFile('first.txt', 'text/plain');
    const second = makeFile('second.txt', 'text/plain');

    choose(fileInput(container), [first, second]);

    expect(onChange).toHaveBeenCalledWith([first]);
    expect(onReject).toHaveBeenCalledWith([{ file: second, reason: 'count' }]);
    expect(screen.getByText('first.txt')).toBeTruthy();
    expect(screen.getAllByText('second.txt rejected: Too many files').length).toBeGreaterThan(0);
  });

  it('replaces the list when multiple is false and merges it when true', () => {
    const { container } = render(<FileUpload label="Attachments" />);
    const first = makeFile('first.txt', 'text/plain');
    const second = makeFile('second.txt', 'text/plain');

    choose(fileInput(container), [first]);
    choose(fileInput(container), [second]);

    expect(screen.queryByText('first.txt')).toBeNull();
    expect(screen.getByText('second.txt')).toBeTruthy();

    cleanup();
    const multiple = render(<FileUpload label="Attachments" multiple />);
    choose(fileInput(multiple.container), [first]);
    choose(fileInput(multiple.container), [second]);

    expect(screen.getByText('first.txt')).toBeTruthy();
    expect(screen.getByText('second.txt')).toBeTruthy();
  });

  it('sets data-fkc-dragging on drag over and adds dropped files', () => {
    const { container } = render(<FileUpload label="Attachments" />);
    const zone = screen.getByRole('group', { name: 'Attachments' });
    const dropped = makeFile('drop.txt', 'text/plain');

    fireEvent.dragOver(zone, { dataTransfer: { files: [], dropEffect: 'copy' } });
    expect(zone.hasAttribute('data-fkc-dragging')).toBe(true);

    fireEvent.drop(zone, { dataTransfer: { files: [dropped] } });
    expect(zone.hasAttribute('data-fkc-dragging')).toBe(false);
    expect(screen.getByText('drop.txt')).toBeTruthy();
    expect(fileInput(container).files?.length ?? 0).toBe(0);
  });
});

describe('FileUpload — file list', () => {
  it('shows name, human readable size and a named remove button', () => {
    const onChange = vi.fn();
    const documentFile = makeFile('report.pdf', 'application/pdf', '1234567890');
    render(
      <FileUpload label="Attachments" defaultValue={[documentFile]} onChange={onChange} />
    );

    expect(screen.getByText('report.pdf')).toBeTruthy();
    expect(screen.getByText('10 B')).toBeTruthy();
    expect(screen.getByRole('listitem')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Remove report.pdf' }));

    expect(onChange).toHaveBeenCalledWith([]);
    expect(screen.queryByText('report.pdf')).toBeNull();
  });

  it('shows a progressbar with aria-valuenow per file when progress is given', () => {
    const documentFile = makeFile('photo.png', 'image/png');
    render(
      <FileUpload
        label="Attachments"
        defaultValue={[documentFile]}
        progress={{ 'photo.png': 40 }}
      />
    );

    const bar = screen.getByRole('progressbar', { name: 'photo.png' });
    expect(bar.getAttribute('aria-valuenow')).toBe('40');
    expect(bar.getAttribute('aria-valuemin')).toBe('0');
    expect(bar.getAttribute('aria-valuemax')).toBe('100');
  });

  it('does not render a progressbar without progress for the file', () => {
    render(
      <FileUpload
        label="Attachments"
        defaultValue={[makeFile('photo.png', 'image/png')]}
        progress={{ 'other.png': 10 }}
      />
    );

    expect(screen.queryByRole('progressbar')).toBeNull();
  });
});

describe('FileUpload — announcements', () => {
  it('announces additions, removals and rejections in a polite live region', () => {
    const { container } = render(
      <FileUpload label="Attachments" accept="image/*" multiple />
    );
    const live = screen.getByRole('status');
    expect(live.getAttribute('aria-live')).toBe('polite');
    expect(live.getAttribute('aria-atomic')).toBe('true');

    choose(fileInput(container), [makeFile('photo.png', 'image/png')]);
    expect(live.textContent).toContain('photo.png added');

    fireEvent.click(screen.getByRole('button', { name: 'Remove photo.png' }));
    expect(live.textContent).toContain('photo.png removed');

    choose(fileInput(container), [makeFile('notes.txt', 'text/plain')]);
    expect(live.textContent).toContain('notes.txt rejected: File type not allowed');
  });
});

describe('FileUpload — client-side only', () => {
  it('never uploads the chosen files', () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const { container } = render(<FileUpload label="Attachments" />);

    choose(fileInput(container), [makeFile('report.pdf', 'application/pdf')]);

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(fileInput(container).getAttribute('type')).toBe('file');
  });
});

describe('FileUpload — audit fixes', () => {
  it('leaving onto a child of the zone keeps the dragging state; leaving the zone clears it', () => {
    render(<FileUpload label="Attachments" />);
    const zone = screen.getByRole('group', { name: 'Attachments' });
    fireEvent.dragOver(zone);
    expect(zone.hasAttribute('data-fkc-dragging')).toBe(true);
    const child = zone.querySelector('button, span, p') as HTMLElement;
    fireEvent(zone, new MouseEvent('dragleave', { bubbles: true, relatedTarget: child }));
    expect(zone.hasAttribute('data-fkc-dragging')).toBe(true);
    fireEvent(zone, new MouseEvent('dragleave', { bubbles: true, relatedTarget: document.body }));
    expect(zone.hasAttribute('data-fkc-dragging')).toBe(false);
  });

  it('removing the last file clears the rejection notices of its batch', () => {
    const { container } = render(<FileUpload label="Attachments" accept=".pdf" multiple />);
    choose(fileInput(container), [makeFile('a.pdf', 'application/pdf'), makeFile('b.txt', 'text/plain')]);
    expect(screen.getAllByText(/b\.txt rejected/).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Remove a.pdf' }));
    expect(container.querySelector('.fkc-file-upload__rejections')).toBeNull();
  });

  it('css: long names wrap, lists scroll, motion and forced colors are handled', () => {
    const css = readFileSync(path.resolve(process.cwd(), '..', 'styles', 'src', 'components', 'file-upload.css'), 'utf8');
    expect(css).toMatch(/\.fkc-file-upload__name \{[^}]*overflow-wrap: anywhere/);
    expect(css).toContain('max-block-size: var(--fkc-size-320)');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('@media (forced-colors: active)');
  });

  it('a multi-file drop in single mode keeps the first and reports one clear notice', () => {
    const onChange = vi.fn();
    const onReject = vi.fn();
    const { container } = render(
      <FileUpload label="Attachments" onChange={onChange} onReject={onReject} />
    );
    const zone = screen.getByRole('group', { name: 'Attachments' });
    const first = makeFile('first.txt', 'text/plain');
    const second = makeFile('second.txt', 'text/plain');
    const third = makeFile('third.txt', 'text/plain');

    fireEvent.drop(zone, { dataTransfer: { files: [first, second, third] } });

    expect(onChange).toHaveBeenCalledWith([first]);
    expect(onReject).not.toHaveBeenCalled();
    expect(container.querySelectorAll('.fkc-file-upload__rejection')).toHaveLength(1);
    const notice = 'Only one file can be added — 2 ignored';
    expect(screen.getAllByText(notice).length).toBeGreaterThan(0);
    expect(screen.queryByText(/rejected: Too many files/)).toBeNull();
    expect(screen.getByRole('status').textContent).toContain(notice);
  });
});

describe('FileUpload — customization contract', () => {
  it('applies config defaults and lets an explicit prop win', () => {
    const config = { components: { defaults: { FileUpload: { size: 'lg' } } } };
    const { container, unmount } = render(
      <ForgeKCProvider config={config}>
        <FileUpload label="Attachments" />
      </ForgeKCProvider>
    );
    expect(container.firstElementChild!.getAttribute('data-fkc-size')).toBe('lg');
    unmount();

    const { container: next } = render(
      <ForgeKCProvider config={config}>
        <FileUpload label="Attachments" size="sm" />
      </ForgeKCProvider>
    );
    expect(next.firstElementChild!.getAttribute('data-fkc-size')).toBe('sm');
  });

  it('puts classNames.zone on the zone and styles.browse on the browse button', () => {
    const { container } = render(
      <FileUpload
        label="Attachments"
        classNames={{ zone: 'named-zone' }}
        styles={{ browse: { width: '8rem' } }}
      />
    );
    const zone = container.querySelector('.fkc-file-upload__zone') as HTMLElement;
    expect(zone.className).toBe('fkc-file-upload__zone named-zone');
    expect((container.querySelector('.fkc-file-upload__browse') as HTMLElement).style.width).toBe(
      '8rem'
    );
  });

  it('unstyled removes the fkc-* classes but keeps data attributes and consumer classes', () => {
    const { container } = render(<FileUpload unstyled className="app-upload" />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toBe('app-upload');
    expect(root.hasAttribute('data-fkc-size')).toBe(true);
    expect(container.querySelector('.fkc-file-upload__zone')).toBeNull();
  });

  it('puts style and the remaining DOM props on the root', () => {
    const { container } = render(
      <FileUpload data-testid="upload-root" style={{ width: '12rem' }} />
    );
    const root = container.querySelector('[data-testid="upload-root"]') as HTMLElement;
    expect(root.tagName).toBe('DIV');
    expect(root.style.width).toBe('12rem');
    expect(root.className).toContain('fkc-file-upload');
  });
});
