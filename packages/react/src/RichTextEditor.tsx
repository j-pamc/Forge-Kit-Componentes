'use client';

import {
  createElement,
  forwardRef,
  Fragment,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent as ReactChangeEvent,
  type ClipboardEvent as ReactClipboardEvent,
  type CSSProperties,
  type DragEvent as ReactDragEvent,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode
} from 'react';
import { useForgeKC } from './context';
import { messagesFor } from '@forgekc/core';
import { Button } from './Button';
import { ContextMenu } from './ContextMenu';
import { Icon } from './Icon';
import { Input } from './Input';
import { currentPlatform, Kbd } from './Kbd';
import type { MenuItem } from './Menu';
import { Popover } from './Popover';
import { Select } from './Select';
import { Tabs } from './Tabs';
import { Tooltip } from './Tooltip';
import {
  DEFAULT_ALLOWED_ATTRIBUTES,
  DEFAULT_ALLOWED_TAGS,
  escapeText,
  hasContent,
  normalizePasteHtml,
  plainText,
  plainTextToHtml,
  sanitizeHtml,
  type RichTextEditorAttributes
} from './RichTextEditor/sanitize';
import {
  IMAGE_ALIGNS,
  IMAGE_SIZES,
  imageAltFromFile,
  isSafeImageSrc,
  type RichTextEditorImageAlign,
  type RichTextEditorImageSize
} from './RichTextEditor/image';
import {
  insertTaskItemAfter,
  readSelectionState,
  run,
  selectionElement,
  toggleTaskItem,
  toggleTaskList
} from './RichTextEditor/engine';
import { htmlToMarkdown } from './RichTextEditor/markdown';
import { pasteToHtml, RTE_CLIPBOARD_ATTRIBUTE } from './RichTextEditor/paste';
import { compactHtml, formatHtml } from './RichTextEditor/source';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import { useComponentShortcuts, type ComponentShortcutsProp } from './shared/shortcuts';
import {
  addRowAfter,
  createTableHtml,
  runTableOperation,
  tableCellFrom,
  tableCells,
  type RichTextEditorTableOperation
} from './RichTextEditor/table';
import { colorStyle } from './color-props';

export { htmlToMarkdown, normalizePasteHtml, sanitizeHtml };
export type {
  RichTextEditorAttributes,
  RichTextEditorImageAlign,
  RichTextEditorImageSize
};

/** The editor API handed to the application's renderEditor. */
export interface RichTextEditorApi {
  /** Id the mounted editor must use. */
  id: string;
  /** Sanitized HTML value. */
  value: string;
  /** Receives raw HTML and delivers sanitized HTML to the component. */
  onChange: (html: string) => void;
  /** Whether the editor must be disabled. */
  disabled: boolean;
  /** Id of the visible label, for aria-labelledby. */
  labelId: string;
}

export type RichTextEditorPart =
  | 'label'
  | 'toolbar'
  | 'editor'
  | 'content'
  | 'source'
  | 'hint'
  | 'error';
type RichTextEditorPartsProps = PartsProps<RichTextEditorPart>;

export interface RichTextEditorProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue' | 'children'>,
    RichTextEditorPartsProps {
  /** Replaces the built-in editing engine with the application's own editor. */
  renderEditor?: (api: RichTextEditorApi) => ReactNode;
  /** Controlled HTML value. */
  value?: string;
  /** Initial HTML when the component is uncontrolled. */
  defaultValue?: string;
  /** Called with sanitized HTML, never the raw event. */
  onChange?: (html: string) => void;
  /** Visible label text. */
  label?: string;
  /** Supporting text shown under the label. */
  hint?: string;
  /** Marks the editor invalid; a string is also used as the message. */
  error?: boolean | string;
  /** Visible error message; takes precedence over the error string. */
  errorMessage?: string;
  /** Disables the editor without unmounting it. */
  disabled?: boolean;
  /** Renders the sanitized HTML as non-editable content. */
  readOnly?: boolean;
  /** Name of the hidden input that carries the sanitized HTML for forms. */
  name?: string;
  /** Command names, or groups of command names, in toolbar order; `false` hides it.
   *  A React node is still accepted as a custom toolbar slot. */
  toolbar?: (string | string[])[] | false | ReactNode;
  /** Minimum height of the content area (number = px). Default: 160px. */
  minHeight?: number | string;
  /** Maximum height of the frame (number = px). When set, only the content scrolls. */
  maxHeight?: number | string;
  /** Shows the character and word count in a footer. */
  showCount?: boolean;
  /** Text shown while the content is empty. */
  placeholder?: string;
  /** Tags kept by the sanitizer. */
  allowedTags?: string[];
  /** Attributes per tag kept by the sanitizer. */
  allowedAttributes?: RichTextEditorAttributes;
  /** Persists an uploaded image and returns the durable URL to insert.
   *  Without it, images use object URLs that only live while the editor is mounted. */
  onImageUpload?: (file: File) => Promise<{ src: string; alt?: string }>;
  /** Receives sanitized HTML on Mod+S and Mod+Enter. */
  onSave?: (html: string) => void;
  /** Per-instance shortcut overrides keyed by action; `false` disables an action. */
  shortcuts?: ComponentShortcutsProp;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('richTextEditor');

/** New ED2 strings stay local until the core registry adds their keys. */
const LOCAL_TEXTS = {
  taskList: 'Task list',
  linkText: 'Link text',
  cancel: 'Cancel',
  insert: 'Insert',
  invalidLink: 'Enter an http(s) or mailto URL.'
} as const;

type TextKey = keyof typeof DEFAULT_TEXTS | keyof typeof LOCAL_TEXTS;

const IMAGE_SIZE_TEXTS: Record<RichTextEditorImageSize, TextKey> = {
  small: 'imageSmall',
  medium: 'imageMedium',
  large: 'imageLarge',
  full: 'imageFull'
};

const IMAGE_ALIGN_TEXTS: Record<RichTextEditorImageAlign, TextKey> = {
  left: 'alignLeft',
  center: 'alignCenter',
  right: 'alignRight'
};

type CommandId =
  | 'heading'
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strikethrough'
  | 'color'
  | 'list-ordered'
  | 'list-bullet'
  | 'task-list'
  | 'align-left'
  | 'align-center'
  | 'align-right'
  | 'link'
  | 'image'
  | 'table'
  | 'code'
  | 'quote'
  | 'clear'
  | 'undo'
  | 'redo';

interface CommandDefinition {
  /** Core icon drawn for the button. */
  icon: string;
  /** Registry text key for the accessible name. */
  textKey: TextKey;
  /** Browser editing command used by the mounted engine. */
  command: string;
  /** Fixed value for commands such as formatBlock. */
  value?: string;
  /** Whether the command reports an on/off state for the current selection. */
  toggle?: boolean;
  /** Tooltip shortcut, rendered with Kbd. */
  shortcut?: string[];
}

/** One description per toolbar command; names and tooltips come from the registry. */
const COMMANDS: Record<CommandId, CommandDefinition> = {
  heading: { icon: 'heading', textKey: 'heading', command: 'formatBlock', toggle: true },
  bold: { icon: 'bold', textKey: 'bold', command: 'bold', toggle: true, shortcut: ['Mod', 'B'] },
  italic: { icon: 'italic', textKey: 'italic', command: 'italic', toggle: true, shortcut: ['Mod', 'I'] },
  underline: {
    icon: 'underline',
    textKey: 'underline',
    command: 'underline',
    toggle: true,
    shortcut: ['Mod', 'U']
  },
  strikethrough: {
    icon: 'strikethrough',
    textKey: 'strikethrough',
    command: 'strikeThrough',
    toggle: true,
    shortcut: ['Mod', 'Shift', 'X']
  },
  color: { icon: 'palette', textKey: 'color', command: 'foreColor' },
  'list-ordered': {
    icon: 'list-ordered',
    textKey: 'orderedList',
    command: 'insertOrderedList',
    toggle: true,
    shortcut: ['Mod', 'Shift', '7']
  },
  'list-bullet': {
    icon: 'list-bullet',
    textKey: 'bulletList',
    command: 'insertUnorderedList',
    toggle: true,
    shortcut: ['Mod', 'Shift', '8']
  },
  'task-list': {
    icon: 'check',
    textKey: 'taskList',
    command: 'insertTaskList',
    toggle: true,
    shortcut: ['Mod', 'Shift', '9']
  },
  'align-left': { icon: 'align-left', textKey: 'alignLeft', command: 'justifyLeft', toggle: true },
  'align-center': { icon: 'align-center', textKey: 'alignCenter', command: 'justifyCenter', toggle: true },
  'align-right': { icon: 'align-right', textKey: 'alignRight', command: 'justifyRight', toggle: true },
  link: { icon: 'link', textKey: 'link', command: 'createLink', shortcut: ['Mod', 'K'] },
  image: { icon: 'image', textKey: 'image', command: 'insertImage' },
  table: { icon: 'grid', textKey: 'table', command: 'insertTable' },
  code: { icon: 'code', textKey: 'code', command: 'formatBlock', value: 'pre', toggle: true },
  quote: { icon: 'quote', textKey: 'quote', command: 'formatBlock', value: 'blockquote', toggle: true },
  clear: { icon: 'eraser', textKey: 'clear', command: 'removeFormat' },
  undo: { icon: 'undo', textKey: 'undo', command: 'undo', shortcut: ['Mod', 'Z'] },
  redo: { icon: 'redo', textKey: 'redo', command: 'redo', shortcut: ['Mod', 'Shift', 'Z'] }
};

/** Commands whose on/off state comes from queryCommandState. */
const SELECTION_COMMANDS: Record<string, string> = {
  bold: 'bold',
  italic: 'italic',
  underline: 'underline',
  strikethrough: 'strikeThrough',
  'list-ordered': 'insertOrderedList',
  'list-bullet': 'insertUnorderedList',
  'align-left': 'justifyLeft',
  'align-center': 'justifyCenter',
  'align-right': 'justifyRight'
};

/** PrimeNG Editor-like default: heading | styles | lists | align | insert | clear | history. */
const DEFAULT_TOOLBAR: (string | string[])[] = [
  ['heading'],
  ['bold', 'italic', 'underline', 'strikethrough'],
  ['list-ordered', 'list-bullet', 'task-list'],
  ['align-left', 'align-center', 'align-right'],
  ['link', 'image', 'table', 'code', 'quote'],
  ['clear'],
  ['undo', 'redo']
];

const SWATCHES = ['#1C1917', '#7A726A', '#B91C1C', '#AB5107', '#A16207', '#15803D', '#2563EB', '#6D28D9'];

const CHANGE_DEBOUNCE = 150;
const CLIPBOARD_HINT_MS = 4000;
const HAS_SCHEME = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;
const SAFE_LINK_SCHEME = /^(?:https?|mailto):/i;

const isCommandId = (name: string): name is CommandId =>
  Object.prototype.hasOwnProperty.call(COMMANDS, name);

const isSafeLinkUrl = (value: string): boolean => {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (!HAS_SCHEME.test(trimmed)) return false;
  return SAFE_LINK_SCHEME.test(trimmed);
};

const IMAGE_UPLOAD_WARNING =
  '[ForgeKC] <RichTextEditor> inserted an image without `onImageUpload`; ' +
  'the object URL only lives while the editor is mounted. Provide onImageUpload to persist it.';

const DEFAULT_IMAGE_SIZE: RichTextEditorImageSize = 'medium';
const DEFAULT_IMAGE_ALIGN: RichTextEditorImageAlign = 'center';

interface InsertedImage {
  src: string;
  alt?: string;
  size: RichTextEditorImageSize;
  align: RichTextEditorImageAlign;
}

/** Image files from a paste or a drop, also looking at clipboard items. */
const imageFilesFrom = (data: DataTransfer | null): File[] => {
  if (!data) return [];
  const files = Array.from(data.files ?? []);
  for (const item of Array.from(data.items ?? [])) {
    if (item.kind !== 'file') continue;
    const file = item.getAsFile();
    if (file) files.push(file);
  }
  return files.filter(
    (file, index) => file.type.startsWith('image/') && files.indexOf(file) === index
  );
};

/** The caret range under a pointer, when the browser exposes it. */
const rangeFromPoint = (x: number, y: number): Range | null => {
  if (typeof document === 'undefined') return null;
  const doc = document as Document & {
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
  };
  if (typeof doc.caretRangeFromPoint === 'function') return doc.caretRangeFromPoint(x, y);
  const position = doc.caretPositionFromPoint?.(x, y);
  if (!position) return null;
  const range = document.createRange();
  range.setStart(position.offsetNode, position.offset);
  range.collapse(true);
  return range;
};

const placeCaret = (node: Node, atEnd = false): void => {
  if (typeof document === 'undefined') return;
  const range = document.createRange();
  range.selectNodeContents(node);
  range.collapse(!atEnd);
  const selection = document.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);
};

const PROP_NAMES: Record<string, string> = {
  class: 'className',
  for: 'htmlFor',
  tabindex: 'tabIndex',
  readonly: 'readOnly',
  maxlength: 'maxLength',
  colspan: 'colSpan',
  rowspan: 'rowSpan',
  'xlink:href': 'xlinkHref'
};

const styleObject = (value: string): CSSProperties | undefined => {
  const match = /text-align\s*:\s*(left|center|right|justify|start|end)/i.exec(value);
  const align = match?.[1];
  return align ? { textAlign: align.toLowerCase() as CSSProperties['textAlign'] } : undefined;
};

const VOID_ELEMENTS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr'
]);

const nodesToReact = (nodes: ArrayLike<ChildNode>, keyPrefix: string): ReactNode[] =>
  Array.from(nodes).map((node, index) => {
    if (node.nodeType === 3) return node.textContent;
    if (node.nodeType !== 1) return null;

    const element = node as Element;
    const tag = element.tagName.toLowerCase();
    const props: Record<string, unknown> = { key: `${keyPrefix}-${index}` };
    for (const attribute of Array.from(element.attributes)) {
      const name = attribute.name.toLowerCase();
      if (name === 'style') {
        props.style = styleObject(attribute.value);
      } else if (name === 'contenteditable') {
        props.contentEditable = attribute.value !== 'false';
      } else {
        props[PROP_NAMES[name] ?? attribute.name] = attribute.value;
      }
    }

    if (VOID_ELEMENTS.has(tag)) return createElement(tag, props);
    return createElement(tag, props, nodesToReact(element.childNodes, `${keyPrefix}-${index}`));
  });

const parseHtml = (html: string): HTMLTemplateElement | null => {
  if (typeof DOMParser === 'undefined') return null;
  const doc = new DOMParser().parseFromString(`<template>${html}</template>`, 'text/html');
  return doc.querySelector('template');
};

export const RichTextEditor = forwardRef<HTMLDivElement, RichTextEditorProps>(
  function RichTextEditor(
    inputProps,
    ref
  ) {
    const props = useDefaults('RichTextEditor', inputProps);
    const part = useParts<RichTextEditorPart>('rich-text-editor', props);
    const {
      renderEditor,
      value,
      defaultValue,
      onChange,
      label,
      hint,
      error,
      errorMessage,
      disabled,
      readOnly,
      name,
      toolbar,
      minHeight,
      maxHeight,
      showCount = false,
      placeholder,
      allowedTags = DEFAULT_ALLOWED_TAGS,
      allowedAttributes = DEFAULT_ALLOWED_ATTRIBUTES,
      onImageUpload,
      onSave,
      shortcuts: shortcutOverrides,
      id,
      // Consumed by useParts; kept out of the DOM rest props.
      className: _className,
      style: _style,
      classNames: _classNames,
      styles: _styles,
      unstyled: _unstyled,
      tooltip: _tooltip,
      color: _color,
      background: _background,
      ...rest
    } = props;
    const { texts: ctxTexts } = useForgeKC();
    const reactId = useId();
    const editorId = id ?? `${reactId}-editor`;
    const labelId = `${reactId}-label`;
    const hintId = `${reactId}-hint`;
    const errorId = `${reactId}-error`;

    const contentRef = useRef<HTMLDivElement | null>(null);
    const editableRef = useRef<HTMLDivElement | null>(null);
    const plainPasteRef = useRef(false);
    const frameRef = useRef<HTMLDivElement | null>(null);
    const imageFileRef = useRef<HTMLInputElement | null>(null);
    const savedRangeRef = useRef<Range | null>(null);
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const lastEmittedRef = useRef('');
    const domHtmlRef = useRef('');
    const initialisedRef = useRef(false);
    const previousValueRef = useRef(value);
    const objectUrlsRef = useRef<Set<string>>(new Set());
    const warnedUploadRef = useRef(false);
    const stickySentinelRef = useRef<HTMLSpanElement | null>(null);
    const contextTargetRef = useRef<Element | null>(null);
    const contextEscapeRef = useRef(false);
    const linkAnchorRef = useRef<HTMLAnchorElement | null>(null);
    const clipboardHintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const [inner, setInner] = useState(defaultValue ?? value ?? '');
    const [mounted, setMounted] = useState(false);
    const [stuck, setStuck] = useState(false);
    const [tokenMaxHeight, setTokenMaxHeight] = useState(false);
    const [pressed, setPressed] = useState<Record<string, boolean>>({});
    const [heading, setHeading] = useState('p');
    const [paletteOpen, setPaletteOpen] = useState(false);
    const [linkOpen, setLinkOpen] = useState(false);
    const [linkUrl, setLinkUrl] = useState('https://');
    const [linkText, setLinkText] = useState('');
    const [imageOpen, setImageOpen] = useState(false);
    const [imageTab, setImageTab] = useState<'upload' | 'url'>('upload');
    const [imageSrc, setImageSrc] = useState('');
    const [imageAlt, setImageAlt] = useState('');
    const [imageSize, setImageSize] = useState<RichTextEditorImageSize>(DEFAULT_IMAGE_SIZE);
    const [imageAlign, setImageAlign] = useState<RichTextEditorImageAlign>(DEFAULT_IMAGE_ALIGN);
    const [imageUploading, setImageUploading] = useState(false);
    const [imageError, setImageError] = useState('');
    const [selectedImage, setSelectedImage] = useState<HTMLImageElement | null>(null);
    const [imageToolbar, setImageToolbar] = useState<{ top: number; left: number } | null>(null);
    const [imageAltDraft, setImageAltDraft] = useState('');
    const [empty, setEmpty] = useState(() => !hasContent(defaultValue ?? value ?? ''));
    const [sourceMode, setSourceMode] = useState(false);
    const [sourceDraft, setSourceDraft] = useState('');
    const [tableBar, setTableBar] = useState<{
      cell: HTMLTableCellElement;
      top: number;
      left: number;
    } | null>(null);
    const [contextLink, setContextLink] = useState<HTMLAnchorElement | null>(null);
    const [contextMenuOpen, setContextMenuOpen] = useState(false);
    const [clipboardHint, setClipboardHint] = useState('');

    useEffect(() => setMounted(true), []);

    // Remember why the menu is closing: Escape must put the caret back, Tab must not.
    useEffect(() => {
      if (!contextMenuOpen) return;
      const markEscape = (event: KeyboardEvent) => {
        if (event.key === 'Escape') contextEscapeRef.current = true;
      };
      document.addEventListener('keydown', markEscape, true);
      return () => document.removeEventListener('keydown', markEscape, true);
    }, [contextMenuOpen]);

    // A sentinel above the toolbar leaves the viewport before the sticky toolbar is pinned.
    useEffect(() => {
      const sentinel = stickySentinelRef.current;
      if (!sentinel || typeof IntersectionObserver === 'undefined') return;
      const observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry) setStuck(!entry.isIntersecting);
        },
        { threshold: 0 }
      );
      observer.observe(sentinel);
      return () => observer.disconnect();
    }, []);

    // Support the token-only max height as well as the prop: it turns the content into the scroller.
    useEffect(() => {
      if (maxHeight !== undefined || !mounted) return;
      const frame = frameRef.current;
      if (!frame || typeof getComputedStyle !== 'function') return;
      const value = getComputedStyle(frame).getPropertyValue('--fkc-rich-text-editor-max-h').trim();
      setTokenMaxHeight(Boolean(value) && value !== 'none');
    }, [maxHeight, mounted]);

    // The controlled value only replaces the local draft when the parent sends a new one.
    useEffect(() => {
      if (value === undefined || value === previousValueRef.current) return;
      previousValueRef.current = value;
      setInner(value);
      if (sourceMode) setSourceDraft(formatHtml(sanitizeHtml(value, { allowedTags, allowedAttributes })));
    }, [value, sourceMode, allowedTags, allowedAttributes]);

    useEffect(
      () => () => {
        if (debounceRef.current) clearTimeout(debounceRef.current);
        if (clipboardHintTimerRef.current) clearTimeout(clipboardHintTimerRef.current);
        if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
          for (const url of objectUrlsRef.current) URL.revokeObjectURL(url);
        }
        objectUrlsRef.current.clear();
      },
      []
    );

    const sanitized = useMemo(
      () =>
        mounted
          ? sanitizeHtml(inner, { allowedTags, allowedAttributes })
          : escapeText(inner.replace(/<[^>]*>/g, '')),
      [mounted, inner, allowedTags, allowedAttributes]
    );

    useEffect(() => {
      setEmpty(!hasContent(sanitized));
    }, [sanitized]);

    const readOnlyContent = useMemo(() => {
      if (!readOnly) return null;
      if (!mounted || typeof DOMParser === 'undefined') return sanitized;
      const template = parseHtml(sanitized);
      return template ? nodesToReact(template.content.childNodes, 'rte') : null;
    }, [readOnly, mounted, sanitized]);

    const message = errorMessage || (typeof error === 'string' ? error : undefined);
    const invalid = error === true || Boolean(message);
    const describedBy =
      [hint ? hintId : null, message ? errorId : null].filter(Boolean).join(' ') || undefined;

    const labelText = label ?? ctxTexts?.['richTextEditor.label'] ?? DEFAULT_TEXTS.label;
    const textOf = (key: TextKey) =>
      ctxTexts?.[`richTextEditor.${key}`] ??
      (DEFAULT_TEXTS as Record<string, string>)[key] ??
      (LOCAL_TEXTS as Record<string, string>)[key] ??
      key;
    const placeholderText = placeholder ?? textOf('placeholder');
    const platform = currentPlatform();
    const modShortcut = (key: string) =>
      platform === 'mac' ? `⌘${key}` : `Ctrl+${key}`;

    const showClipboardHint = () => {
      setClipboardHint(textOf('pasteHint').replace('{shortcut}', modShortcut('V')));
      if (clipboardHintTimerRef.current) clearTimeout(clipboardHintTimerRef.current);
      clipboardHintTimerRef.current = setTimeout(() => {
        clipboardHintTimerRef.current = null;
        setClipboardHint('');
      }, CLIPBOARD_HINT_MS);
    };

    const findEditable = () => {
      if (editableRef.current) return editableRef.current;
      const root = contentRef.current;
      if (!root) return null;
      if (root.hasAttribute('contenteditable')) return root;
      return (
        root.querySelector<HTMLElement>(
          'input:not([type="hidden"]), select, textarea, [contenteditable]'
        ) ?? null
      );
    };

    const focusEditor = () => {
      const editable = findEditable();
      (editable ?? contentRef.current)?.focus();
    };

    const emitFromDom = (node?: HTMLElement | null) => {
      const editable = node ?? findEditable();
      if (!editable) return;
      const clean = sanitizeHtml(editable.innerHTML, { allowedTags, allowedAttributes });
      domHtmlRef.current = editable.innerHTML;
      lastEmittedRef.current = clean;
      setInner(clean);
      setEmpty(!hasContent(clean));
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        debounceRef.current = null;
        onChange?.(clean);
      }, CHANGE_DEBOUNCE);
    };

    const handleEditorChange = (html: string) => {
      const clean = sanitizeHtml(html, { allowedTags, allowedAttributes });
      lastEmittedRef.current = clean;
      domHtmlRef.current = clean;
      setInner(clean);
      setEmpty(!hasContent(clean));
      onChange?.(clean);
    };

    // The built-in DOM is written only on mount and when the caller sends a new value,
    // never while the user is typing (that would move the caret).
    useEffect(() => {
      if (!mounted || readOnly || renderEditor || sourceMode) return;
      const editable = editableRef.current;
      if (!editable) return;

      if (!initialisedRef.current) {
        editable.innerHTML = sanitized;
        domHtmlRef.current = sanitized;
        lastEmittedRef.current = sanitized;
        initialisedRef.current = true;
        setEmpty(!hasContent(sanitized));
        return;
      }

      if (sanitized === lastEmittedRef.current || sanitized === domHtmlRef.current) return;
      editable.innerHTML = sanitized;
      domHtmlRef.current = sanitized;
      lastEmittedRef.current = sanitized;
      setEmpty(!hasContent(sanitized));
    }, [mounted, readOnly, renderEditor, sourceMode, sanitized]);

    // Prefer semantic tags and paragraphs; the sanitizer and the saved HTML then stay stable.
    useEffect(() => {
      if (!mounted || readOnly || renderEditor) return;
      run('styleWithCSS', 'false');
      run('defaultParagraphSeparator', 'p');
    }, [mounted, readOnly, renderEditor]);

    const updateTableBar = () => {
      if (readOnly || renderEditor || sourceMode || disabled) {
        setTableBar((previous) => (previous ? null : previous));
        return;
      }
      const cell = tableCellFrom(contentRef.current);
      if (!cell) {
        setTableBar((previous) => (previous ? null : previous));
        return;
      }
      const frameRect = frameRef.current?.getBoundingClientRect();
      const cellRect = cell.getBoundingClientRect();
      const top = frameRect ? Math.max(0, cellRect.top - frameRect.top) : 0;
      const left = frameRect ? Math.max(0, cellRect.left - frameRect.left) : 0;
      setTableBar((previous) =>
        previous?.cell === cell && previous.top === top && previous.left === left
          ? previous
          : { cell, top, left }
      );
    };

    const syncSelectionState = () => {
      updateTableBar();
      const state = readSelectionState(contentRef.current, SELECTION_COMMANDS);
      if (!state) return false;
      setPressed((previous) => ({ ...previous, ...state.pressed }));
      if (state.heading) setHeading(state.heading);
      return true;
    };

    useEffect(() => {
      document.addEventListener('selectionchange', syncSelectionState);
      return () => document.removeEventListener('selectionchange', syncSelectionState);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [readOnly, renderEditor, sourceMode, disabled]);

    // The editable element belongs to renderEditor; label it here when the engine did not already do so.
    useEffect(() => {
      if (!renderEditor) return;
      const editable = findEditable();
      if (editable && label && !editable.hasAttribute('aria-labelledby')) {
        editable.setAttribute('aria-labelledby', labelId);
      }
    }, [label, labelId, mounted, readOnly, renderEditor]);

    const saveSelection = () => {
      const selection = document.getSelection();
      const root = contentRef.current;
      if (!selection || selection.rangeCount === 0 || !root) return;
      const range = selection.getRangeAt(0);
      if (root.contains(range.commonAncestorContainer)) savedRangeRef.current = range.cloneRange();
    };

    const restoreSelection = (root: HTMLElement | null) => {
      const range = savedRangeRef.current;
      if (!range || !root || !root.contains(range.commonAncestorContainer)) return;
      const selection = document.getSelection();
      if (!selection) return;
      selection.removeAllRanges();
      selection.addRange(range);
    };

    const showImageToolbar = (img: HTMLImageElement) => {
      const frame = frameRef.current;
      const frameRect = frame?.getBoundingClientRect();
      const imageRect = img.getBoundingClientRect();
      setSelectedImage(img);
      setImageAltDraft(img.getAttribute('alt') ?? '');
      setImageToolbar({
        top: frameRect ? Math.max(0, imageRect.bottom - frameRect.top + 4) : 0,
        left: frameRect ? Math.max(0, imageRect.left - frameRect.left) : 0
      });
    };

    /** Inserts an image element at the caret, drop point or supplied range. */
    const insertImageAt = (image: InsertedImage, range?: Range | null) => {
      if (disabled || readOnly) return;
      const editable = findEditable();
      if (!editable || !isSafeImageSrc(image.src)) return;

      const selection = document.getSelection();
      let insertion =
        range && editable.contains(range.commonAncestorContainer) ? range.cloneRange() : null;
      if (!insertion && selection && selection.rangeCount > 0) {
        insertion = selection.getRangeAt(0).cloneRange();
      }
      if (!insertion || !editable.contains(insertion.commonAncestorContainer)) {
        insertion = document.createRange();
        insertion.selectNodeContents(editable);
        insertion.collapse(false);
      }

      const img = document.createElement('img');
      img.setAttribute('src', image.src);
      img.setAttribute('alt', image.alt ?? '');
      img.setAttribute('data-size', image.size);
      img.setAttribute('data-align', image.align);
      insertion.deleteContents();
      insertion.insertNode(img);

      const after = document.createRange();
      after.setStartAfter(img);
      after.collapse(true);
      selection?.removeAllRanges();
      selection?.addRange(after);
      editable.focus();
      emitFromDom(editable);
      showImageToolbar(img);
    };

    const createLocalImageUrl = (file: File): Promise<string | null> => {
      if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
        const url = URL.createObjectURL(file);
        objectUrlsRef.current.add(url);
        return Promise.resolve(url);
      }
      if (typeof FileReader === 'undefined') return Promise.resolve(null);
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(file);
      });
    };

    /** Runs the upload prop, or falls back to an in-session object URL. */
    const resolveImageSource = async (
      file: File
    ): Promise<{ src: string; alt: string } | null> => {
      if (!file.type.startsWith('image/')) return null;
      setImageError('');

      if (onImageUpload) {
        setImageUploading(true);
        try {
          const uploaded = await onImageUpload(file);
          const src = uploaded.src?.trim() ?? '';
          if (!isSafeImageSrc(src)) {
            setImageError(textOf('imageInvalid'));
            return null;
          }
          return { src, alt: (uploaded.alt ?? imageAltFromFile(file)).trim() };
        } catch {
          setImageError(textOf('imageFailed'));
          return null;
        } finally {
          setImageUploading(false);
        }
      }

      if (process.env.NODE_ENV !== 'production' && !warnedUploadRef.current) {
        warnedUploadRef.current = true;
        console.warn(IMAGE_UPLOAD_WARNING);
      }
      const src = await createLocalImageUrl(file);
      if (!src) {
        setImageError(textOf('imageFailed'));
        return null;
      }
      return { src, alt: imageAltFromFile(file) };
    };

    const loadImagePreview = async (file: File) => {
      const resolved = await resolveImageSource(file);
      if (!resolved) return;
      setImageSrc(resolved.src);
      setImageAlt(resolved.alt);
    };

    const openImagePopover = () => {
      if (disabled || readOnly) return;
      saveSelection();
      setImageSrc('');
      setImageAlt('');
      setImageSize(DEFAULT_IMAGE_SIZE);
      setImageAlign(DEFAULT_IMAGE_ALIGN);
      setImageTab('upload');
      setImageError('');
      setImageOpen(true);
    };

    const applyImageFromPopover = () => {
      const src = imageSrc.trim();
      if (!src || !isSafeImageSrc(src)) {
        setImageError(textOf('imageInvalid'));
        return;
      }
      insertImageAt(
        { src, alt: imageAlt.trim(), size: imageSize, align: imageAlign },
        savedRangeRef.current
      );
      setImageOpen(false);
      setImageSrc('');
      setImageAlt('');
    };

    const updateSelectedImage = (mutate: (img: HTMLImageElement) => void) => {
      if (!selectedImage) return;
      mutate(selectedImage);
      emitFromDom(findEditable());
      // A new object forces the pressed states in the floating toolbar to re-read the element.
      setImageToolbar((previous) => (previous ? { ...previous } : previous));
    };

    const applySelectedImageSize = (size: RichTextEditorImageSize) =>
      updateSelectedImage((img) => img.setAttribute('data-size', size));

    const applySelectedImageAlign = (align: RichTextEditorImageAlign) =>
      updateSelectedImage((img) => img.setAttribute('data-align', align));

    const updateSelectedImageAlt = (value: string) => {
      setImageAltDraft(value);
      updateSelectedImage((img) => img.setAttribute('alt', value));
    };

    const removeSelectedImage = () => {
      if (!selectedImage) return;
      selectedImage.remove();
      setSelectedImage(null);
      setImageToolbar(null);
      emitFromDom(findEditable());
    };

    /** The link under a target or the selection, inside the editable region. */
    const linkAnchorAt = (target?: EventTarget | null): HTMLAnchorElement | null => {
      const editable = findEditable();
      const targetElement = target instanceof Element ? target : null;
      const targetAnchor = targetElement?.closest('a');
      if (targetAnchor && (!editable || editable.contains(targetAnchor))) {
        return targetAnchor as HTMLAnchorElement;
      }
      const anchorNode = document.getSelection()?.anchorNode;
      const selectionElement =
        anchorNode?.nodeType === 1
          ? (anchorNode as Element)
          : (anchorNode?.parentElement ?? null);
      const selectionAnchor = selectionElement?.closest('a');
      if (selectionAnchor && (!editable || editable.contains(selectionAnchor))) {
        return selectionAnchor as HTMLAnchorElement;
      }
      return null;
    };

    const openLinkPopover = (anchor?: HTMLAnchorElement | null) => {
      if (disabled || readOnly) return;
      saveSelection();
      const selected = document.getSelection()?.toString() ?? '';
      linkAnchorRef.current = anchor ?? null;
      setLinkUrl(anchor?.getAttribute('href') || 'https://');
      setLinkText(anchor?.textContent ?? selected);
      setLinkOpen(true);
    };

    const applyLink = () => {
      const url = linkUrl.trim();
      if (!isSafeLinkUrl(url)) return;
      const editable = findEditable();
      if (!editable) return;
      editable.focus();
      const text = linkText.trim();
      const existing = linkAnchorRef.current;

      if (existing?.isConnected && editable.contains(existing)) {
        existing.setAttribute('href', url);
        existing.setAttribute('target', '_blank');
        existing.setAttribute('rel', 'noopener noreferrer');
        if (text && text !== existing.textContent) existing.textContent = text;
        linkAnchorRef.current = null;
        setLinkOpen(false);
        emitFromDom(editable);
        return;
      }

      restoreSelection(contentRef.current);
      const selection = document.getSelection();
      const selected = selection?.toString().trim() ?? '';
      const anchor = `<a href="${escapeText(url)}" target="_blank" rel="noopener noreferrer">`;
      if (selected) run('createLink', url);
      else run('insertHTML', `${anchor}${escapeText(text || url)}</a>`);
      linkAnchorRef.current = null;
      setLinkOpen(false);
      emitFromDom(editable);
    };

    /** Removes the link at the caret, or the one under the context-menu target. */
    const removeLink = (anchor?: HTMLAnchorElement | null) => {
      if (disabled || readOnly) return;
      const editable = findEditable();
      if (!editable) return;
      const target = anchor ?? linkAnchorAt(contextTargetRef.current);
      if (!target || !editable.contains(target)) return;
      editable.focus();
      const range = document.createRange();
      range.selectNodeContents(target);
      const selection = document.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      if (!run('unlink')) {
        const parent = target.parentNode;
        if (parent) {
          while (target.firstChild) parent.insertBefore(target.firstChild, target);
          target.remove();
        }
      }
      emitFromDom(editable);
    };

    /** Inserts a 3×3 table at the caret and puts the caret in the first cell. */
    const insertTable = () => {
      if (disabled || readOnly) return;
      const editable = findEditable();
      if (!editable) return;
      editable.focus();

      const template = document.createElement('template');
      template.innerHTML = createTableHtml(3, 3);
      const table = template.content.querySelector('table');

      const selection = document.getSelection();
      let range: Range | null =
        selection && selection.rangeCount > 0 ? selection.getRangeAt(0).cloneRange() : null;
      if (!range || !editable.contains(range.commonAncestorContainer)) {
        range = document.createRange();
        range.selectNodeContents(editable);
        range.collapse(false);
      }

      range.deleteContents();
      range.insertNode(template.content);
      const firstCell = table?.querySelector<HTMLTableCellElement>('th,td') ?? null;
      if (firstCell) placeCaret(firstCell);
      else placeCaret(editable, true);
      emitFromDom(editable);
      updateTableBar();
    };

    /** Applies a row, column or table action; uses the clicked cell or the caret's cell. */
    const applyTableOp = (
      operation: RichTextEditorTableOperation,
      explicitCell?: HTMLTableCellElement | null
    ) => {
      if (disabled || readOnly) return;
      const cell = explicitCell ?? tableBar?.cell ?? tableCellFrom(contentRef.current);
      if (!cell) return;
      const result = runTableOperation(operation, cell);
      const editable = findEditable();
      editable?.focus();
      if (result.focus) placeCaret(result.focus);
      else if (result.cell) placeCaret(result.cell);
      if (editable) emitFromDom(editable);
      updateTableBar();
    };

    /** Runs an editing command against the built-in engine. */
    const runCommand = (id: CommandId, commandValue?: string) => {
      if (disabled || readOnly) return;
      if (id === 'link') {
        openLinkPopover();
        return;
      }
      if (id === 'image') {
        openImagePopover();
        return;
      }
      if (id === 'table') {
        insertTable();
        return;
      }

      const editable = findEditable();
      if (!editable) return;
      editable.focus();

      if (id === 'task-list') {
        const changed = toggleTaskList(contentRef.current);
        if (changed) {
          syncSelectionState();
          emitFromDom(editable);
        }
        return;
      }

      const definition = COMMANDS[id];
      const hasExec = typeof document.execCommand === 'function';
      if (hasExec) run(definition.command, commandValue ?? definition.value);

      if (definition.toggle) {
        const synced =
          hasExec &&
          typeof document.queryCommandState === 'function' &&
          contentRef.current !== null &&
          syncSelectionState();
        if (!synced) setPressed((previous) => ({ ...previous, [id]: !previous[id] }));
      }
      if (id === 'heading') setHeading(commandValue ?? 'p');
      setPaletteOpen(false);
      if (hasExec) emitFromDom(editable);
    };

    // An omitted toolbar uses the default command groups; an explicit node keeps the legacy slot.
    const usesCommands = toolbar === undefined || Array.isArray(toolbar);
    const groups = useMemo(() => {
      if (toolbar !== undefined && !Array.isArray(toolbar)) return [];
      return (toolbar ?? DEFAULT_TOOLBAR)
        .map((entry) =>
          Array.isArray(entry)
            ? entry.filter(isCommandId)
            : typeof entry === 'string' && isCommandId(entry)
              ? [entry as CommandId]
              : []
        )
        .filter((group) => group.length > 0);
    }, [toolbar]);

    const shortcuts = (event: ReactKeyboardEvent<HTMLDivElement>): CommandId | undefined => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey) return undefined;
      const key = event.key.toLowerCase();
      if (event.shiftKey) {
        if (key === 'x') return 'strikethrough';
        if (key === 'z') return 'redo';
        if (key === '7') return 'list-ordered';
        if (key === '8') return 'list-bullet';
        if (key === '9') return 'task-list';
        return undefined;
      }
      if (key === 'b') return 'bold';
      if (key === 'i') return 'italic';
      if (key === 'u') return 'underline';
      if (key === 'k') return 'link';
      if (key === 'z') return 'undo';
      if (key === 'y') return 'redo';
      return undefined;
    };

    const handleTaskListKey = (event: ReactKeyboardEvent<HTMLDivElement>) => {
      if (readOnly || renderEditor) return false;
      if (event.metaKey || event.ctrlKey || event.altKey) return false;
      const root = contentRef.current;
      const anchor = selectionElement(root);
      const item = anchor?.closest('li') as HTMLLIElement | null;
      if (!item?.closest('ul[data-task-list]')) return false;

      const text = (item.textContent ?? '').replace(/\u200b/g, '').trim();

      if (event.key === 'Enter') {
        event.preventDefault();
        if (text === '') {
          const paragraph = document.createElement('p');
          paragraph.appendChild(document.createElement('br'));
          item.closest('ul')?.insertAdjacentElement('afterend', paragraph);
          item.remove();
          placeCaret(paragraph);
        } else {
          insertTaskItemAfter(item);
        }
        emitFromDom(root);
        return true;
      }

      if (event.key === 'Backspace' && text === '') {
        event.preventDefault();
        const list = item.closest('ul');
        item.remove();
        if (list && !list.querySelector('li')) list.remove();
        emitFromDom(root);
        return true;
      }

      return false;
    };

    /** Tab / Shift+Tab move between table cells; Tab in the last cell appends a row. */
    const handleTableTab = (event: ReactKeyboardEvent<HTMLDivElement>) => {
      if (readOnly || renderEditor || sourceMode || event.key !== 'Tab') return false;
      if (event.metaKey || event.ctrlKey || event.altKey) return false;
      const cell = tableCellFrom(contentRef.current);
      const table = cell?.closest('table') as HTMLTableElement | null;
      if (!cell || !table) return false;

      const cells = tableCells(table);
      const index = cells.indexOf(cell);
      if (event.shiftKey) {
        if (index <= 0) return false;
        event.preventDefault();
        placeCaret(cells[index - 1]!);
      } else {
        event.preventDefault();
        const target = cells[index + 1] ?? addRowAfter(cell);
        if (target) placeCaret(target);
      }

      const editable = findEditable();
      if (editable) emitFromDom(editable);
      updateTableBar();
      return true;
    };

    const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
      if (disabled || readOnly) return;
      plainPasteRef.current =
        (event.metaKey || event.ctrlKey) && event.shiftKey && event.key.toLowerCase() === 'v';
      if (shortcutsActive) {
        // The engine owns the configurable actions; keep only the APG table/task behaviour.
        if (sourceMode) return;
        if (handleTableTab(event)) return;
        if (handleTaskListKey(event)) return;
        return;
      }
      const key = event.key.toLowerCase();
      if (
        onSave &&
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        !event.shiftKey &&
        (key === 's' || key === 'enter')
      ) {
        event.preventDefault();
        onSave(
          sourceMode
            ? sanitizeHtml(compactHtml(sourceDraft), { allowedTags, allowedAttributes })
            : sanitizeHtml(domHtmlRef.current || sanitized, { allowedTags, allowedAttributes })
        );
        return;
      }
      if (sourceMode) return;
      if (handleTableTab(event)) return;
      if (handleTaskListKey(event)) return;
      const id = shortcuts(event);
      if (!id) return;
      event.preventDefault();
      runCommand(id);
    };

    const handleInput = () => {
      const editable = editableRef.current;
      if (!editable || disabled || readOnly) return;
      emitFromDom(editable);
    };

    const handlePaste = (event: ReactClipboardEvent<HTMLDivElement>) => {
      if (disabled || readOnly) return;
      const data = event.clipboardData;
      if (!data) return;

      const images = imageFilesFrom(data);
      if (images.length > 0) {
        event.preventDefault();
        const selection = document.getSelection();
        const range =
          selection && selection.rangeCount > 0 ? selection.getRangeAt(0).cloneRange() : null;
        const file = images[0];
        if (!file) return;
        void (async () => {
          const resolved = await resolveImageSource(file);
          if (resolved) {
            insertImageAt(
              { ...resolved, size: DEFAULT_IMAGE_SIZE, align: DEFAULT_IMAGE_ALIGN },
              range
            );
          }
        })();
        return;
      }

      const html = data.getData('text/html') ?? '';
      const text = data.getData('text/plain') ?? '';
      const plain = plainPasteRef.current;
      plainPasteRef.current = false;

      let insertable = plain
        ? text
          ? plainTextToHtml(text)
          : ''
        : pasteToHtml(html, text, { allowedTags, allowedAttributes });
      if (!insertable && text) insertable = plainTextToHtml(text);
      if (!insertable) return;

      event.preventDefault();
      const editable = editableRef.current;
      if (!editable) return;
      editable.focus();
      run('insertHTML', insertable);
      emitFromDom(editable);
    };

    /** Switches between the contenteditable region and the HTML source textarea. */
    const toggleSource = () => {
      if (disabled || readOnly || renderEditor) return;
      if (!sourceMode) {
        setSourceDraft(formatHtml(sanitized));
        setSourceMode(true);
        setTableBar(null);
        setSelectedImage(null);
        setImageToolbar(null);
        return;
      }

      const clean = sanitizeHtml(compactHtml(sourceDraft), {
        allowedTags,
        allowedAttributes
      });
      // The editable remounts empty; clearing the two mirrors makes the write-back
      // effect load the source HTML even when it sanitizes to the same value.
      lastEmittedRef.current = '';
      domHtmlRef.current = '';
      setSourceMode(false);
      setInner(clean);
      setSourceDraft(clean);
      setEmpty(!hasContent(clean));
      onChange?.(clean);
    };

    const { active: shortcutsActive } = useComponentShortcuts(
      'RichTextEditor',
      {
        bold: { keys: 'Mod+B', handler: () => runCommand('bold') },
        italic: { keys: 'Mod+I', handler: () => runCommand('italic') },
        underline: { keys: 'Mod+U', handler: () => runCommand('underline') },
        link: { keys: 'Mod+K', handler: () => runCommand('link') },
        save: {
          keys: 'Mod+S',
          handler: () => {
            if (!onSave || disabled || readOnly) return;
            onSave(
              sourceMode
                ? sanitizeHtml(compactHtml(sourceDraft), { allowedTags, allowedAttributes })
                : sanitizeHtml(domHtmlRef.current || sanitized, { allowedTags, allowedAttributes })
            );
          }
        },
        source: { keys: 'Mod+Shift+S', handler: toggleSource }
      },
      shortcutOverrides
    );

    const insertClipboardHtml = (html: string) => {
      if (!html) return;
      const editable = findEditable();
      if (!editable) return;
      editable.focus();
      restoreSelection(contentRef.current);
      run('insertHTML', html);
      emitFromDom(editable);
    };

    /** The selection HTML and text, plus a range that can still delete it after an await. */
    const selectionPayload = (): { html: string; text: string; range: Range } | null => {
      const editable = findEditable();
      const selection = document.getSelection();
      if (!editable || !selection || selection.rangeCount === 0) return null;
      const range = selection.getRangeAt(0);
      if (range.collapsed || !editable.contains(range.commonAncestorContainer)) return null;
      const holder = document.createElement('div');
      holder.appendChild(range.cloneContents());
      return {
        html: `<div ${RTE_CLIPBOARD_ATTRIBUTE}>${holder.innerHTML}</div>`,
        text: range.toString(),
        range: range.cloneRange()
      };
    };

    const handleCopy = (event: ReactClipboardEvent<HTMLDivElement>) => {
      const payload = selectionPayload();
      if (!payload || !event.clipboardData) return;
      event.preventDefault();
      event.clipboardData.setData('text/html', payload.html);
      event.clipboardData.setData('text/plain', payload.text);
    };

    const writeClipboard = async (
      payload: { html: string; text: string }
    ): Promise<boolean> => {
      const clipboard = typeof navigator !== 'undefined' ? navigator.clipboard : undefined;
      if (clipboard && typeof clipboard.write === 'function' && typeof ClipboardItem !== 'undefined') {
        try {
          await clipboard.write([
            new ClipboardItem({
              'text/html': new Blob([payload.html], { type: 'text/html' }),
              'text/plain': new Blob([payload.text], { type: 'text/plain' })
            })
          ]);
          return true;
        } catch {
          // Permissions can reject write(); writeText and execCommand remain.
        }
      }
      if (clipboard && typeof clipboard.writeText === 'function') {
        try {
          await clipboard.writeText(payload.text);
          return true;
        } catch {
          // Fall through to the editing command.
        }
      }
      return false;
    };

    const copySelection = async (cut: boolean) => {
      const editable = findEditable();
      if (!editable) return;
      editable.focus();
      restoreSelection(contentRef.current);
      const payload = selectionPayload();

      if (!payload) {
        const executed = run(cut ? 'cut' : 'copy');
        if (cut && executed) emitFromDom(editable);
        return;
      }

      const copied = await writeClipboard(payload);
      if (!copied) {
        editable.focus();
        restoreSelection(contentRef.current);
        const executed = run(cut ? 'cut' : 'copy');
        if (cut && executed) emitFromDom(editable);
        return;
      }

      if (cut && !readOnly) {
        payload.range.deleteContents();
        payload.range.collapse(true);
        const selection = document.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(payload.range);
        emitFromDom(editable);
      }
    };

    const selectAllContent = () => {
      const editable = findEditable();
      if (!editable) return;
      editable.focus();
      if (readOnly) {
        const range = document.createRange();
        range.selectNodeContents(editable);
        const selection = document.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
        return;
      }
      run('selectAll');
    };

    const pasteFromClipboard = async (plain: boolean) => {
      if (disabled || readOnly) return;
      const editable = findEditable();
      if (!editable) return;
      editable.focus();
      restoreSelection(contentRef.current);

      const clipboard = typeof navigator !== 'undefined' ? navigator.clipboard : undefined;
      if (!clipboard) {
        showClipboardHint();
        return;
      }

      if (!plain && typeof clipboard.read === 'function') {
        try {
          const items = await clipboard.read();
          for (const item of items) {
            if (item.types.includes('text/html')) {
              const blob = await item.getType('text/html');
              const html = pasteToHtml(await blob.text(), '', { allowedTags, allowedAttributes });
              if (html) {
                insertClipboardHtml(html);
                return;
              }
            }
            if (item.types.includes('text/plain')) {
              const blob = await item.getType('text/plain');
              const text = await blob.text();
              if (text) {
                insertClipboardHtml(pasteToHtml('', text, { allowedTags, allowedAttributes }));
                return;
              }
            }
          }
        } catch {
          // read() can need permission; readText is tried below before showing the hint.
        }
      }

      if (typeof clipboard.readText === 'function') {
        try {
          const text = await clipboard.readText();
          if (text) {
            insertClipboardHtml(
              plain ? plainTextToHtml(text) : pasteToHtml('', text, { allowedTags, allowedAttributes })
            );
          }
          return;
        } catch {
          showClipboardHint();
          return;
        }
      }

      showClipboardHint();
    };

    /** Saves the current range and, on a table cell, shows the table actions for that cell. */
    const rememberContextCell = (target: EventTarget | null) => {
      saveSelection();
      const element = target instanceof Element ? target : null;
      const cell =
        (element?.closest('th,td') as HTMLTableCellElement | null) ??
        tableCellFrom(contentRef.current);
      if (!cell || !contentRef.current?.contains(cell)) {
        setTableBar(null);
        return;
      }
      const frameRect = frameRef.current?.getBoundingClientRect();
      const cellRect = cell.getBoundingClientRect();
      setTableBar({
        cell,
        top: frameRect ? Math.max(0, cellRect.top - frameRect.top) : 0,
        left: frameRect ? Math.max(0, cellRect.left - frameRect.left) : 0
      });
    };

    const handleEditorContextMenu = (event: ReactMouseEvent<HTMLDivElement>) => {
      const target = event.target;
      const editable = findEditable();
      if (editable) {
        // Focus before the menu records its opener, so closing returns to the caret.
        if (document.activeElement !== editable) {
          saveSelection();
          editable.focus({ preventScroll: true });
          restoreSelection(contentRef.current);
        }
        const selection = document.getSelection();
        const range =
          selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;
        let insideSelection = false;
        if (range && !range.collapsed && target instanceof Node) {
          try {
            insideSelection = range.intersectsNode(target);
          } catch {
            insideSelection = false;
          }
        }
        if (!insideSelection) {
          const point = rangeFromPoint(event.clientX, event.clientY);
          if (point && editable.contains(point.commonAncestorContainer)) {
            selection?.removeAllRanges();
            selection?.addRange(point);
          }
        }
      }
      contextTargetRef.current = target instanceof Element ? target : null;
      rememberContextCell(target);
      setContextLink(linkAnchorAt(target));
    };

    /** Opens the context menu at the caret rect through a real contextmenu event. */
    const openContextMenuAtCaret = () => {
      const editable = findEditable() ?? contentRef.current;
      if (!editable) return;
      let x = 0;
      let y = 0;
      const selection = document.getSelection();
      if (selection && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        const rect =
          typeof range.getBoundingClientRect === 'function'
            ? range.getBoundingClientRect()
            : null;
        if (rect) {
          x = rect.left;
          y = rect.bottom;
        }
      }
      editable.dispatchEvent(
        new MouseEvent('contextmenu', {
          bubbles: true,
          cancelable: true,
          clientX: x,
          clientY: y,
          button: 2
        })
      );
    };

    const handleContextMenuKey = (event: ReactKeyboardEvent<HTMLElement>) => {
      if (disabled) return;
      if ((event.shiftKey && event.key === 'F10') || event.key === 'ContextMenu') {
        event.preventDefault();
        event.stopPropagation();
        openContextMenuAtCaret();
      }
    };

    const handleContextMenuOpenChange = (next: boolean) => {
      setContextMenuOpen(next);
      if (next) return;
      const closedWithEscape = contextEscapeRef.current;
      contextEscapeRef.current = false;
      if (!closedWithEscape) return;
      const editable = findEditable();
      if (!editable) return;
      editable.focus();
      restoreSelection(contentRef.current);
    };

    const handleEditorPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.pointerType === 'touch') rememberContextCell(event.target);
    };

    const handleContentClick = (event: ReactMouseEvent<HTMLDivElement>) => {
      if (disabled || readOnly) return;
      const target = event.target as HTMLElement;
      if (toggleTaskItem(target)) {
        event.preventDefault();
        const editable = editableRef.current;
        if (editable) emitFromDom(editable);
        syncSelectionState();
        return;
      }

      const image = target.closest('img');
      if (image) {
        event.preventDefault();
        showImageToolbar(image as HTMLImageElement);
        return;
      }

      setSelectedImage(null);
      setImageToolbar(null);
      updateTableBar();
    };

    const handleEditorDragOver = (event: ReactDragEvent<HTMLDivElement>) => {
      if (disabled || readOnly) return;
      const types = Array.from(event.dataTransfer?.types ?? []);
      if (!types.includes('Files') && !imageFilesFrom(event.dataTransfer).length) return;
      event.preventDefault();
    };

    const handleEditorDrop = (event: ReactDragEvent<HTMLDivElement>) => {
      if (disabled || readOnly) return;
      const file = imageFilesFrom(event.dataTransfer)[0];
      if (!file) return;
      event.preventDefault();
      const range = rangeFromPoint(event.clientX, event.clientY);
      void (async () => {
        const resolved = await resolveImageSource(file);
        if (resolved) {
          insertImageAt(
            { ...resolved, size: DEFAULT_IMAGE_SIZE, align: DEFAULT_IMAGE_ALIGN },
            range
          );
        }
      })();
    };

    const handleImageInput = (event: ReactChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (file) void loadImagePreview(file);
    };

    const handleImageDrop = (event: ReactDragEvent<HTMLElement>) => {
      event.preventDefault();
      const file = imageFilesFrom(event.dataTransfer)[0];
      if (file) void loadImagePreview(file);
    };

    const handleLinkOpenChange = (next: boolean) => {
      if (next) openLinkPopover();
      else {
        linkAnchorRef.current = null;
        setLinkOpen(false);
      }
    };

    const handleImageOpenChange = (next: boolean) => {
      if (next) openImagePopover();
      else setImageOpen(false);
    };

    const toolButton = (id: CommandId) => {
      const definition = COMMANDS[id];
      const name = textOf(definition.textKey);
      const tooltip = (
        <>
          {name}
          {definition.shortcut ? ' ' : null}
          {definition.shortcut ? <Kbd keys={definition.shortcut} platform={platform} /> : null}
        </>
      );
      return (
        <Tooltip
          key={id}
          content={tooltip}
          trigger={
            <button
              type="button"
              className="fkc-rich-text-editor__tool"
              aria-label={name}
              aria-pressed={definition.toggle ? Boolean(pressed[id]) : undefined}
              disabled={disabled}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                if (id === 'color') {
                  setPaletteOpen((open) => !open);
                  return;
                }
                runCommand(id);
              }}
            >
              <Icon name={definition.icon} size="sm" />
            </button>
          }
        />
      );
    };

    const headingControl = (
      <Tooltip
        key="heading"
        content={textOf('heading')}
        trigger={
          <Select
            size="sm"
            aria-label={textOf('heading')}
            options={[
              { value: 'p', label: textOf('headingNormal') },
              { value: 'h1', label: textOf('heading1') },
              { value: 'h2', label: textOf('heading2') },
              { value: 'h3', label: textOf('heading3') }
            ]}
            value={heading}
            disabled={disabled}
            onChange={(next) => {
              setHeading(next ?? 'p');
              runCommand('heading', next ?? 'p');
            }}
          />
        }
      />
    );

    const linkForm = (
      <form
        className="fkc-rich-text-editor__link-form"
        onSubmit={(event) => {
          event.preventDefault();
          applyLink();
        }}
      >
        <Input
          label={textOf('linkPrompt')}
          type="url"
          value={linkUrl}
          onChange={setLinkUrl}
          error={linkUrl.trim() && !isSafeLinkUrl(linkUrl) ? textOf('invalidLink') : undefined}
        />
        <Input label={textOf('linkText')} value={linkText} onChange={setLinkText} />
        <div className="fkc-rich-text-editor__link-actions">
          <Button type="button" variant="ghost" size="sm" onClick={() => setLinkOpen(false)}>
            {textOf('cancel')}
          </Button>
          <Button type="submit" size="sm" disabled={!isSafeLinkUrl(linkUrl)}>
            {textOf('insert')}
          </Button>
        </div>
      </form>
    );

    const linkControl = (
      <Popover
        key="link"
        title={textOf('insertLink')}
        placement="bottom-start"
        open={linkOpen}
        onOpenChange={handleLinkOpenChange}
        trigger={
          <button
            type="button"
            className="fkc-rich-text-editor__tool"
            aria-label={textOf('link')}
            disabled={disabled}
            onMouseDown={(event) => event.preventDefault()}
          >
            <Icon name="link" size="sm" />
          </button>
        }
      >
        {linkForm}
      </Popover>
    );

    const imageUploadPanel = (
      <div className="fkc-rich-text-editor__image-upload">
        <label className="fkc-rich-text-editor__image-choose">
          <Icon name="upload" size="sm" />
          <span>{textOf('imageChoose')}</span>
          <input
            ref={imageFileRef}
            type="file"
            accept="image/*"
            className="fkc-visually-hidden"
            aria-label={textOf('imageChoose')}
            disabled={disabled || imageUploading}
            onChange={handleImageInput}
          />
        </label>
        <div
          className="fkc-rich-text-editor__image-drop"
          onDragOver={(event) => event.preventDefault()}
          onDrop={handleImageDrop}
        >
          {imageSrc ? (
            <img className="fkc-rich-text-editor__image-preview" src={imageSrc} alt="" />
          ) : (
            <span>{textOf('imageDropHint')}</span>
          )}
        </div>
        {imageUploading ? (
          <span className="fkc-rich-text-editor__image-status" role="status">
            {textOf('imageUploading')}
          </span>
        ) : null}
      </div>
    );

    const imageUrlPanel = (
      <Input
        label={textOf('imagePrompt')}
        type="url"
        value={imageSrc}
        disabled={imageUploading}
        onChange={(next) => {
          setImageSrc(next);
          setImageError('');
        }}
        error={imageSrc.trim() && !isSafeImageSrc(imageSrc) ? textOf('imageInvalid') : undefined}
      />
    );

    const imageForm = (
      <form
        className="fkc-rich-text-editor__image-form"
        onSubmit={(event) => {
          event.preventDefault();
          applyImageFromPopover();
        }}
      >
        <Tabs
          items={[
            { id: 'upload', label: textOf('imageUpload'), content: imageUploadPanel },
            { id: 'url', label: textOf('imageUrl'), content: imageUrlPanel }
          ]}
          value={imageTab}
          onChange={(id) => setImageTab(id === 'url' ? 'url' : 'upload')}
          variant="pill"
          label={textOf('insertImage')}
        />
        <Input label={textOf('imageAlt')} value={imageAlt} onChange={setImageAlt} />
        <div className="fkc-rich-text-editor__image-field">
          <span className="fkc-rich-text-editor__image-group-label">{textOf('imageSize')}</span>
          <div
            className="fkc-rich-text-editor__image-group"
            role="group"
            aria-label={textOf('imageSize')}
          >
            {IMAGE_SIZES.map((size) => (
              <Button
                key={size}
                type="button"
                size="sm"
                variant={imageSize === size ? 'primary' : 'ghost'}
                aria-pressed={imageSize === size}
                onClick={() => setImageSize(size)}
              >
                {textOf(IMAGE_SIZE_TEXTS[size])}
              </Button>
            ))}
          </div>
        </div>
        <div className="fkc-rich-text-editor__image-field">
          <span className="fkc-rich-text-editor__image-group-label">{textOf('imageAlign')}</span>
          <div
            className="fkc-rich-text-editor__image-group"
            role="group"
            aria-label={textOf('imageAlign')}
          >
            {IMAGE_ALIGNS.map((align) => (
              <Button
                key={align}
                type="button"
                size="sm"
                variant={imageAlign === align ? 'primary' : 'ghost'}
                aria-label={textOf(IMAGE_ALIGN_TEXTS[align])}
                aria-pressed={imageAlign === align}
                onClick={() => setImageAlign(align)}
              >
                <Icon name={`align-${align}`} size="sm" />
              </Button>
            ))}
          </div>
        </div>
        {imageError ? (
          <span className="fkc-rich-text-editor__image-error" role="alert">
            {imageError}
          </span>
        ) : null}
        <div className="fkc-rich-text-editor__image-actions">
          <Button type="button" variant="ghost" size="sm" onClick={() => setImageOpen(false)}>
            {textOf('cancel')}
          </Button>
          <Button
            type="submit"
            size="sm"
            disabled={imageUploading || !isSafeImageSrc(imageSrc.trim())}
          >
            {textOf('insert')}
          </Button>
        </div>
      </form>
    );

    const imageControl = (
      <Popover
        key="image"
        title={textOf('insertImage')}
        placement="bottom-start"
        open={imageOpen}
        onOpenChange={handleImageOpenChange}
        trigger={
          <button
            type="button"
            className="fkc-rich-text-editor__tool"
            aria-label={textOf('image')}
            disabled={disabled}
            onMouseDown={(event) => event.preventDefault()}
          >
            <Icon name="image" size="sm" />
          </button>
        }
      >
        {imageForm}
      </Popover>
    );

    const hasToolbarLink = groups.some((group) => group.includes('link'));
    const linkFallback =
      !readOnly && !hasToolbarLink ? (
        <Popover
          key="link-shortcut"
          title={textOf('insertLink')}
          placement="bottom-start"
          open={linkOpen}
          onOpenChange={handleLinkOpenChange}
          trigger={
            <button
              type="button"
              className="fkc-visually-hidden"
              tabIndex={-1}
              aria-hidden="true"
              disabled={disabled}
            />
          }
        >
          {linkForm}
        </Popover>
      ) : null;

    const commandToolbar = (
      <div
        className={part('toolbar').className}
        style={part('toolbar').style}
        role="toolbar"
        aria-label={textOf('toolbar')}
      >
        {groups.map((group, groupIndex) => (
          <Fragment key={groupIndex}>
            {groupIndex > 0 ? <span className="fkc-rich-text-editor__divider" aria-hidden="true" /> : null}
            <div className="fkc-rich-text-editor__group">
              {group.map((id) => (
                <Fragment key={id}>
                  {id === 'heading'
                    ? headingControl
                    : id === 'link'
                      ? linkControl
                      : id === 'image'
                        ? imageControl
                        : toolButton(id)}
                  {id === 'color' && paletteOpen && !disabled ? (
                    <div className="fkc-rich-text-editor__palette" role="group" aria-label={textOf('color')}>
                      {SWATCHES.map((color) => (
                        <button
                          key={color}
                          type="button"
                          className="fkc-rich-text-editor__swatch"
                          style={{ background: color }}
                          aria-label={color}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => runCommand('color', color)}
                        />
                      ))}
                    </div>
                  ) : null}
                </Fragment>
              ))}
            </div>
          </Fragment>
        ))}
        {!renderEditor ? (
          <>
            <span className="fkc-rich-text-editor__divider" aria-hidden="true" />
            <div className="fkc-rich-text-editor__group fkc-rich-text-editor__source-group">
              <Tooltip
                content={textOf('source')}
                trigger={
                  <button
                    type="button"
                    className="fkc-rich-text-editor__tool"
                    aria-label={textOf('source')}
                    aria-pressed={sourceMode}
                    disabled={disabled}
                    onClick={toggleSource}
                  >
                    <Icon name="code" size="sm" />
                  </button>
                }
              />
            </div>
          </>
        ) : null}
      </div>
    );

    const legacyToolbar =
      toolbar !== undefined && toolbar !== false && !Array.isArray(toolbar) ? toolbar : null;
    const content = plainText(sanitized);
    const countText = textOf('count')
      .replace('{characters}', String(content.length))
      .replace('{words}', String(content ? content.split(/\s+/).length : 0));
    const effectiveMinHeight = minHeight ?? 160;
    const hasMaxHeight = maxHeight !== undefined || tokenMaxHeight;
    const effectiveMaxHeight =
      typeof maxHeight === 'number' ? `${maxHeight}px` : maxHeight;
    const frameStyle = {
      '--fkc-rich-text-editor-min-h':
        typeof effectiveMinHeight === 'number' ? `${effectiveMinHeight}px` : effectiveMinHeight,
      ...(effectiveMaxHeight !== undefined
        ? { '--fkc-rich-text-editor-max-h': effectiveMaxHeight }
        : {})
    } as CSSProperties;

    const editorApi: RichTextEditorApi = {
      id: editorId,
      value: sanitized,
      onChange: handleEditorChange,
      disabled: Boolean(disabled),
      labelId
    };

    const menuLabel = (text: string, keys?: string[]) => (
      <span className="fkc-rich-text-editor__menu-label">
        <span>{text}</span>
        {keys ? (
          <Kbd keys={keys} platform={platform} aria-hidden="true" />
        ) : null}
      </span>
    );

    const copyItem: MenuItem = {
      id: 'copy',
      label: menuLabel(textOf('copy'), ['Mod', 'C']),
      onSelect: () => void copySelection(false)
    };
    const selectAllItem: MenuItem = {
      id: 'select-all',
      label: menuLabel(textOf('selectAll'), ['Mod', 'A']),
      onSelect: selectAllContent
    };

    // Read-only keeps only the actions that cannot change the document.
    const contextMenuItems: MenuItem[] = readOnly
      ? [copyItem, selectAllItem]
      : [
          {
            id: 'cut',
            label: menuLabel(textOf('cut'), ['Mod', 'X']),
            onSelect: () => void copySelection(true)
          },
          copyItem,
          {
            id: 'paste',
            label: menuLabel(textOf('paste'), ['Mod', 'V']),
            onSelect: () => void pasteFromClipboard(false)
          },
          {
            id: 'paste-plain',
            label: menuLabel(textOf('pastePlain'), ['Mod', 'Shift', 'V']),
            onSelect: () => void pasteFromClipboard(true)
          },
          selectAllItem,
          { type: 'separator', id: 'format-separator' },
          {
            id: 'bold',
            label: menuLabel(textOf('bold'), ['Mod', 'B']),
            onSelect: () => runCommand('bold')
          },
          {
            id: 'italic',
            label: menuLabel(textOf('italic'), ['Mod', 'I']),
            onSelect: () => runCommand('italic')
          },
          {
            id: 'underline',
            label: menuLabel(textOf('underline'), ['Mod', 'U']),
            onSelect: () => runCommand('underline')
          },
          {
            id: 'clear',
            label: textOf('clear'),
            onSelect: () => runCommand('clear')
          },
          { type: 'separator', id: 'link-separator' },
          {
            id: 'link-insert',
            label: menuLabel(textOf('insertLink'), ['Mod', 'K']),
            onSelect: () => openLinkPopover(null)
          },
          {
            id: 'link-edit',
            label: textOf('editLink'),
            disabled: !contextLink,
            onSelect: () => openLinkPopover(contextLink)
          },
          {
            id: 'link-remove',
            label: textOf('removeLink'),
            disabled: !contextLink,
            onSelect: () => removeLink(contextLink)
          }
        ];

    if (!readOnly && tableBar?.cell && !sourceMode) {
      const cell = tableBar.cell;
      contextMenuItems.push(
        { type: 'separator', id: 'table-separator' },
        { id: 'row-before', label: textOf('rowAbove'), onSelect: () => applyTableOp('row-before', cell) },
        { id: 'row-after', label: textOf('rowBelow'), onSelect: () => applyTableOp('row-after', cell) },
        {
          id: 'column-before',
          label: textOf('columnLeft'),
          onSelect: () => applyTableOp('column-before', cell)
        },
        {
          id: 'column-after',
          label: textOf('columnRight'),
          onSelect: () => applyTableOp('column-after', cell)
        },
        { type: 'separator', id: 'table-delete-separator' },
        {
          id: 'row-delete',
          label: textOf('deleteRow'),
          variant: 'danger',
          onSelect: () => applyTableOp('row-delete', cell)
        },
        {
          id: 'column-delete',
          label: textOf('deleteColumn'),
          variant: 'danger',
          onSelect: () => applyTableOp('column-delete', cell)
        },
        {
          id: 'table-delete',
          label: textOf('deleteTable'),
          variant: 'danger',
          onSelect: () => applyTableOp('delete', cell)
        }
      );
    }

    const tableToolbarNode =
      tableBar && !sourceMode && !readOnly && !renderEditor ? (
        <div
          className="fkc-rich-text-editor__table-toolbar"
          role="toolbar"
          aria-label={textOf('tableTools')}
          style={{ top: tableBar.top, left: tableBar.left }}
        >
          {(
            [
              { operation: 'row-before', icon: 'tableRowAbove', label: 'rowAbove' },
              { operation: 'row-after', icon: 'tableRowBelow', label: 'rowBelow' },
              { operation: 'column-before', icon: 'tableColumnLeft', label: 'columnLeft' },
              { operation: 'column-after', icon: 'tableColumnRight', label: 'columnRight' }
            ] as const
          ).map((action) => (
            <button
              key={action.operation}
              type="button"
              className="fkc-rich-text-editor__tool"
              aria-label={textOf(action.label)}
              title={textOf(action.label)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => applyTableOp(action.operation)}
            >
              <Icon name={action.icon} size="sm" />
            </button>
          ))}
          <span className="fkc-rich-text-editor__divider" aria-hidden="true" />
          {(
            [
              { operation: 'row-delete', icon: 'tableRowDelete', label: 'deleteRow' },
              { operation: 'column-delete', icon: 'tableColumnDelete', label: 'deleteColumn' },
              { operation: 'delete', icon: 'tableDelete', label: 'deleteTable' }
            ] as const
          ).map((action) => (
            <button
              key={action.operation}
              type="button"
              className="fkc-rich-text-editor__tool fkc-rich-text-editor__tool--danger"
              aria-label={textOf(action.label)}
              title={textOf(action.label)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => applyTableOp(action.operation)}
            >
              <Icon name={action.icon} size="sm" />
            </button>
          ))}
        </div>
      ) : null;

    const setBuiltInRef = (node: HTMLDivElement | null) => {
      editableRef.current = node;
      if (node) contentRef.current = node;
    };

    const imageToolbarNode =
      selectedImage && imageToolbar && !readOnly && !renderEditor && !sourceMode ? (
        <div
          className="fkc-rich-text-editor__image-toolbar"
          role="toolbar"
          aria-label={textOf('imageTools')}
          style={{ top: imageToolbar.top, left: imageToolbar.left }}
        >
          {IMAGE_SIZES.map((size) => (
            <button
              key={size}
              type="button"
              className="fkc-rich-text-editor__tool fkc-rich-text-editor__image-size"
              aria-label={textOf(IMAGE_SIZE_TEXTS[size])}
              aria-pressed={selectedImage.getAttribute('data-size') === size}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => applySelectedImageSize(size)}
            >
              {textOf(IMAGE_SIZE_TEXTS[size])}
            </button>
          ))}
          <span className="fkc-rich-text-editor__divider" aria-hidden="true" />
          {IMAGE_ALIGNS.map((align) => (
            <button
              key={align}
              type="button"
              className="fkc-rich-text-editor__tool"
              aria-label={textOf(IMAGE_ALIGN_TEXTS[align])}
              aria-pressed={selectedImage.getAttribute('data-align') === align}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => applySelectedImageAlign(align)}
            >
              <Icon name={`align-${align}`} size="sm" />
            </button>
          ))}
          <span className="fkc-rich-text-editor__divider" aria-hidden="true" />
          <input
            type="text"
            className="fkc-rich-text-editor__image-alt"
            aria-label={textOf('imageAlt')}
            placeholder={textOf('imageAlt')}
            value={imageAltDraft}
            onChange={(event) => updateSelectedImageAlt(event.target.value)}
            onKeyDown={(event) => event.stopPropagation()}
          />
          <button
            type="button"
            className="fkc-rich-text-editor__tool"
            aria-label={textOf('imageRemove')}
            onMouseDown={(event) => event.preventDefault()}
            onClick={removeSelectedImage}
          >
            <Icon name="trash" size="sm" />
          </button>
        </div>
      ) : null;

    return (
      <div
        {...rest}
        ref={ref}
        className={part('root').className}
        style={part('root', { style: colorStyle('rich-text-editor', props.color, props.background) }).style}
        data-fkc-invalid={invalid ? '' : undefined}
        data-fkc-disabled={disabled ? '' : undefined}
        data-fkc-readonly={readOnly ? '' : undefined}
      >
        <span
          className={part('label').className}
          style={part('label').style}
          id={labelId}
          onClick={focusEditor}
        >
          {labelText}
        </span>
        <div
          className="fkc-rich-text-editor__frame"
          ref={frameRef}
          style={frameStyle}
          data-fkc-max-h={hasMaxHeight ? '' : undefined}
          data-fkc-stuck={stuck ? '' : undefined}
          onKeyDown={handleKeyDown}
          onScrollCapture={updateTableBar}
        >
          <span
            ref={stickySentinelRef}
            className="fkc-rich-text-editor__sticky-sentinel"
            aria-hidden="true"
          />
          {readOnly ? null : usesCommands ? commandToolbar : legacyToolbar ? (
            <div className={part('toolbar').className} style={part('toolbar').style}>
              {legacyToolbar}
            </div>
          ) : null}
          {linkFallback}
          {readOnly ? (
            <ContextMenu
              items={contextMenuItems}
              label={textOf('contextMenu')}
              disabled={Boolean(disabled)}
              onOpenChange={handleContextMenuOpenChange}
            >
              <div
                className={part('content', { className: 'fkc-rich-text-editor__editable' }).className}
                style={part('content').style}
                id={editorId}
                ref={contentRef}
                contentEditable={false}
                role="textbox"
                aria-multiline="true"
                aria-labelledby={labelId}
                aria-describedby={describedBy}
                aria-invalid={invalid ? true : undefined}
                data-fkc-empty={empty ? '' : undefined}
                data-placeholder={placeholderText}
                onContextMenu={handleEditorContextMenu}
                onKeyDown={handleContextMenuKey}
                onPointerDown={handleEditorPointerDown}
              >
                {readOnlyContent}
              </div>
            </ContextMenu>
          ) : renderEditor ? (
            <ContextMenu
              items={contextMenuItems}
              label={textOf('contextMenu')}
              disabled={Boolean(disabled)}
              onOpenChange={handleContextMenuOpenChange}
            >
              <div
                className={part('editor').className}
                style={part('editor').style}
                ref={contentRef}
                data-fkc-empty={empty ? '' : undefined}
                aria-describedby={describedBy}
                aria-invalid={invalid ? true : undefined}
                onContextMenu={handleEditorContextMenu}
                onKeyDown={handleContextMenuKey}
                onPointerDown={handleEditorPointerDown}
              >
                {renderEditor(editorApi)}
                {empty ? (
                  <span className="fkc-rich-text-editor__placeholder" aria-hidden="true">
                    {placeholderText}
                  </span>
                ) : null}
              </div>
            </ContextMenu>
          ) : sourceMode ? (
            <textarea
              className={part('source').className}
              style={part('source').style}
              aria-label={textOf('source')}
              aria-describedby={describedBy}
              value={sourceDraft}
              spellCheck={false}
              disabled={disabled}
              onChange={(event) => setSourceDraft(event.target.value)}
            />
          ) : (
            <ContextMenu
              items={contextMenuItems}
              label={textOf('contextMenu')}
              disabled={Boolean(disabled)}
              onOpenChange={handleContextMenuOpenChange}
            >
              <div
                className={part('editor', { className: 'fkc-rich-text-editor__editable' }).className}
                style={part('editor').style}
                id={editorId}
                ref={setBuiltInRef}
                contentEditable={disabled ? 'false' : 'true'}
                role="textbox"
                aria-multiline="true"
                aria-labelledby={labelId}
                aria-describedby={describedBy}
                aria-invalid={invalid ? true : undefined}
                aria-disabled={disabled ? true : undefined}
                data-fkc-empty={empty ? '' : undefined}
                data-placeholder={placeholderText}
                suppressContentEditableWarning
                spellCheck
                onInput={handleInput}
                onPaste={handlePaste}
                onCopy={handleCopy}
                onClick={handleContentClick}
                onContextMenu={handleEditorContextMenu}
                onKeyDown={handleContextMenuKey}
                onPointerDown={handleEditorPointerDown}
                onDragOver={handleEditorDragOver}
                onDrop={handleEditorDrop}
              />
            </ContextMenu>
          )}
          {tableToolbarNode}
          {imageToolbarNode}
          {showCount ? (
            <div className="fkc-rich-text-editor__footer" aria-live="polite">
              {countText}
            </div>
          ) : null}
        </div>
        {clipboardHint ? (
          <span className="fkc-rich-text-editor__clipboard-hint" role="status">
            {clipboardHint}
          </span>
        ) : null}
        {hint ? (
          <span className={part('hint').className} style={part('hint').style} id={hintId}>
            {hint}
          </span>
        ) : null}
        {message ? (
          <span className={part('error').className} style={part('error').style} id={errorId}>
            {message}
          </span>
        ) : null}
        {name ? <input type="hidden" name={name} value={sanitized} /> : null}
      </div>
    );
  }
);

RichTextEditor.displayName = 'RichTextEditor';
