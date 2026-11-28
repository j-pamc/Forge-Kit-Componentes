/**
 * Image helpers for RichTextEditor.
 *
 * The component and the sanitizer share these allow-lists so the markup written
 * by the editor and the markup kept on the way back stay in step. Sizes and
 * alignment are data attributes; the CSS owns the presentation.
 */

export type RichTextEditorImageSize = 'small' | 'medium' | 'large' | 'full';
export type RichTextEditorImageAlign = 'left' | 'center' | 'right';

export const IMAGE_SIZES: readonly RichTextEditorImageSize[] = [
  'small',
  'medium',
  'large',
  'full'
];

export const IMAGE_ALIGNS: readonly RichTextEditorImageAlign[] = ['left', 'center', 'right'];

const HAS_SCHEME = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;
const SAFE_HTTP = /^https?:/i;
const SAFE_BLOB = /^blob:/i;
const SAFE_IMAGE_DATA = /^data:image\/[a-z0-9.+-]+(?:;[a-z0-9=.+-]+)*,/i;

export const isImageSize = (value: string): value is RichTextEditorImageSize =>
  (IMAGE_SIZES as readonly string[]).includes(value);

export const isImageAlign = (value: string): value is RichTextEditorImageAlign =>
  (IMAGE_ALIGNS as readonly string[]).includes(value);

/**
 * Keeps only image sources the browser can show safely: http(s), relative,
 * blob: (the in-session object URL) and data:image. Script-bearing schemes and
 * data:text/html are refused.
 */
export const isSafeImageSrc = (value: string): boolean => {
  const compact = value.replace(/[\u0000-\u0020]/g, '');
  if (!compact) return false;
  if (SAFE_IMAGE_DATA.test(compact) || SAFE_BLOB.test(compact)) return true;
  if (HAS_SCHEME.test(compact)) return SAFE_HTTP.test(compact);
  return true;
};

/** A readable alt from a file name: `my-photo_01.png` → `my photo 01`. */
export const imageAltFromFile = (file: File): string =>
  file.name
    .replace(/\.[^.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .trim();
