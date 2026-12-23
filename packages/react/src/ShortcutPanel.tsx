'use client';

import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type HTMLAttributes
} from 'react';
import { messagesFor, type ShortcutInfo, type ShortcutScope } from '@forgekc/core';
import { useForgeKC, useShortcutEngine } from './context';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import { Dialog } from './Dialog';
import { Icon } from './Icon';
import { Input } from './Input';
import { Kbd, currentPlatform } from './Kbd';
import { LiveRegion } from './LiveRegion';
import { colorStyle } from './color-props';

export type ShortcutPanelGroupBy = 'scope' | 'none';

type ShortcutPanelTextKey =
  | 'title'
  | 'search'
  | 'empty'
  | 'change'
  | 'recording'
  | 'conflict';

type ShortcutPanelExtraTextKey = 'results' | 'scopeGlobal' | 'scopePage' | 'scopeComponent';

export type ShortcutPanelPart =
  | 'search'
  | 'status'
  | 'list'
  | 'group'
  | 'grouplabel'
  | 'row'
  | 'description'
  | 'keys'
  | 'change'
  | 'recording'
  | 'conflict'
  | 'empty';
type ShortcutPanelPartsProps = PartsProps<ShortcutPanelPart>;

export interface ShortcutPanelProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'onChange'>,
    ShortcutPanelPartsProps {
  /** Whether the shortcuts dialog is open (required). */
  open: boolean;
  /** Called with the requested open state when the dialog is dismissed (required). */
  onOpenChange: (open: boolean) => void;
  /** Dialog heading; defaults to the shortcutPanel.title text. */
  title?: string;
  /** Shows the search field that filters the rows (default true). */
  searchable?: boolean;
  /** Key overrides by shortcut id, applied to the rendered keys. */
  overrides?: Record<string, string[]>;
  /** When given, every row gets a Change button and the captured chord is reported here. */
  onRemap?: (id: string, keys: string[]) => void;
  /** `scope` groups rows under global, page and component headings; `none` keeps one list. */
  groupBy?: ShortcutPanelGroupBy;
  /** Overrides for the visible texts. */
  texts?: {
    title?: string;
    search?: string;
    empty?: string;
    change?: string;
    recording?: string;
    conflict?: string;
  };
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('shortcutPanel');

const SCOPE_ORDER: ShortcutScope[] = ['global', 'page', 'component'];

const MODIFIER_KEYS = new Set([
  'Alt',
  'AltGraph',
  'CapsLock',
  'Control',
  'Fn',
  'FnLock',
  'Hyper',
  'Meta',
  'NumLock',
  'ScrollLock',
  'Shift',
  'Super',
  'Symbol',
  'SymbolLock'
]);

const normalizeToken = (token: string): string => {
  const value = token.trim().toLowerCase();
  if (value === 'ctrl' || value === 'control' || value === 'meta' || value === 'cmd') return 'mod';
  if (value === 'command' || value === '⌘') return 'mod';
  if (value === 'option') return 'alt';
  if (value === 'esc') return 'escape';
  if (value === ' ' || value === 'spacebar') return 'space';
  return value;
};

/** Canonical signature of one chord, independent of modifier order and platform names. */
const chordSignature = (parts: string[]): string => {
  const modifiers = new Set<string>();
  let key = '';
  for (const part of parts) {
    const token = normalizeToken(part);
    if (!token) continue;
    if (token === 'mod' || token === 'alt' || token === 'shift') modifiers.add(token);
    else key = token;
  }
  return `${[...modifiers].sort().join('+')}|${key}`;
};

/** Chords inside one binding string (space-separated sequences). */
const signaturesOfBinding = (binding: string): string[] =>
  binding
    .split(/\s+/)
    .filter(Boolean)
    .map((chord) => chordSignature(chord.split('+')));

const keysFromEvent = (event: KeyboardEvent): string[] | null => {
  if (MODIFIER_KEYS.has(event.key)) return null;
  const keys: string[] = [];
  if (event.ctrlKey || event.metaKey) keys.push('Mod');
  if (event.altKey) keys.push('Alt');
  if (event.shiftKey) keys.push('Shift');
  if (event.key === ' ') keys.push('Space');
  else if (event.key.length === 1) keys.push(event.key.toUpperCase());
  else keys.push(event.key);
  return keys;
};

const scopeTextKey = (scope: ShortcutScope): ShortcutPanelExtraTextKey => {
  if (scope === 'page') return 'scopePage';
  if (scope === 'component') return 'scopeComponent';
  return 'scopeGlobal';
};

export const ShortcutPanel = forwardRef<HTMLDivElement, ShortcutPanelProps>(function ShortcutPanel(
  inputProps,
  ref
) {
  const props = useDefaults('ShortcutPanel', inputProps);
  const part = useParts<ShortcutPanelPart>('shortcut-panel', props);
  const {
    open,
    onOpenChange,
    title,
    searchable = true,
    overrides,
    onRemap,
    groupBy = 'scope',
    texts,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled = false,
    tooltip: _tooltip,
    color: _color,
    background: _background,
    ...rest
  } = props;
  const { texts: ctxTexts } = useForgeKC();
  const engine = useShortcutEngine();
  const reactId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [recordingId, setRecordingId] = useState<string | null>(null);
  const [pendingKeys, setPendingKeys] = useState<string[] | null>(null);
  const [conflict, setConflict] = useState(false);

  const allText = (key: keyof typeof DEFAULT_TEXTS) =>
    ctxTexts?.[`shortcutPanel.${key}`] ?? DEFAULT_TEXTS[key];
  const textOf = (key: ShortcutPanelTextKey) => texts?.[key] ?? allText(key);
  const extraText = (key: ShortcutPanelExtraTextKey) => allText(key);

  const titleText = title ?? textOf('title');
  const searchText = textOf('search');
  const emptyText = textOf('empty');
  const changeText = textOf('change');
  const recordingText = textOf('recording');
  const conflictText = textOf('conflict');

  const rows: ShortcutInfo[] = open && engine ? engine.list() : [];
  const keysOf = (row: ShortcutInfo) => overrides?.[row.id] ?? row.keys;

  useEffect(() => {
    if (open) return;
    setQuery('');
    setRecordingId(null);
    setPendingKeys(null);
    setConflict(false);
  }, [open]);

  useEffect(() => {
    if (!open || !recordingId) return;
    const dialog = rootRef.current?.closest('dialog');
    if (!dialog) return;

    const collides = (keys: string[]): boolean => {
      const target = chordSignature(keys);
      return rows.some((row) => {
        if (row.id === recordingId) return false;
        return keysOf(row).some((binding) => signaturesOfBinding(binding).includes(target));
      });
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Enter') {
        if (!pendingKeys) return;
        event.preventDefault();
        event.stopPropagation();
        if (collides(pendingKeys)) {
          setConflict(true);
          return;
        }
        onRemap?.(recordingId, [pendingKeys.join('+')]);
        setRecordingId(null);
        setPendingKeys(null);
        setConflict(false);
        return;
      }

      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setRecordingId(null);
        setPendingKeys(null);
        setConflict(false);
        return;
      }

      const captured = keysFromEvent(event);
      if (!captured) return;
      event.preventDefault();
      event.stopPropagation();
      setPendingKeys(captured);
      setConflict(false);
    };

    dialog.addEventListener('keydown', onKeyDown);
    return () => dialog.removeEventListener('keydown', onKeyDown);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- keysOf only reads overrides
  }, [open, recordingId, pendingKeys, rows, overrides, onRemap]);

  const normalizedQuery = query.trim().toLowerCase();
  const visibleRows = rows
    .map((row) => ({ row, keys: keysOf(row) }))
    .filter(({ row, keys }) => {
      if (normalizedQuery.length === 0) return true;
      return [row.description ?? row.id, row.id, keys.join(' ')]
        .join(' ')
        .toLowerCase()
        .includes(normalizedQuery);
    });

  const groups =
    groupBy === 'scope'
      ? SCOPE_ORDER.map((scope) => ({
          key: scope,
          label: extraText(scopeTextKey(scope)),
          rows: visibleRows.filter(({ row }) => row.scope === scope)
        })).filter((group) => group.rows.length > 0)
      : [{ key: 'all', label: null, rows: visibleRows }];

  const resultsText = extraText('results').replace('{count}', String(visibleRows.length));

  const startRecording = (id: string) => {
    setRecordingId(id);
    setPendingKeys(null);
    setConflict(false);
  };

  const renderKeys = (bindings: string[]) =>
    bindings.flatMap((binding, bindingIndex) =>
      binding
        .split(/\s+/)
        .filter(Boolean)
        .map((chord, chordIndex) => (
          <Kbd
            key={`${bindingIndex}-${chordIndex}`}
            keys={chord.split('+')}
            platform={currentPlatform()}
          />
        ))
    );

  const setRootRef = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );

  return (
    <Dialog
      open={open}
      color={props.color}
      background={props.background}
      onOpenChange={onOpenChange}
      title={titleText}
      size="sm"
      unstyled={unstyled}
    >
      {open ? (
        <div {...rest} ref={setRootRef} {...part('root', { style: colorStyle('shortcut-panel', props.color, props.background) })}>
          {searchable ? (
            <Input
              unstyled={unstyled}
              classNames={{ root: part('search').className }}
              styles={{ root: part('search').style }}
              type="search"
              size="sm"
              fullWidth
              clearable
              prefix={<Icon name="search" size="sm" />}
              aria-label={searchText}
              placeholder={searchText}
              value={query}
              onChange={setQuery}
              autoComplete="off"
            />
          ) : null}

          {searchable ? (
            <LiveRegion politeness="polite" message={resultsText} visible {...part('status')} />
          ) : null}

          <div {...part('list')}>
            {visibleRows.length === 0 ? (
              <p {...part('empty')}>{emptyText}</p>
            ) : (
              groups.map((group) => {
                const headingId = group.label ? `${reactId}-${group.key}` : undefined;
                return (
                  <section key={group.key} {...part('group')} aria-labelledby={headingId}>
                    {group.label ? (
                      <h3 id={headingId} {...part('grouplabel')}>
                        {group.label}
                      </h3>
                    ) : null}
                    <ul className={unstyled ? undefined : 'fkc-shortcut-panel__rows'}>
                      {group.rows.map(({ row, keys }) => {
                        const recording = recordingId === row.id;
                        return (
                          <li
                            {...part('row')}
                            key={row.id}
                            data-fkc-recording={recording ? '' : undefined}
                            data-fkc-conflict={recording && conflict ? '' : undefined}
                          >
                            <span {...part('description')}>
                              {row.description ?? row.id}
                            </span>
                            <span {...part('keys')}>{renderKeys(keys)}</span>
                            {recording ? (
                              <>
                                <span {...part('recording')} aria-live="polite">
                                  {recordingText}
                                </span>
                                {pendingKeys ? (
                                  <span {...part('keys')}>
                                    <Kbd keys={pendingKeys} platform={currentPlatform()} />
                                  </span>
                                ) : null}
                                {conflict ? (
                                  <span {...part('conflict')} role="alert">
                                    {conflictText}
                                  </span>
                                ) : null}
                              </>
                            ) : null}
                            {onRemap ? (
                              <button
                                {...part('change')}
                                type="button"
                                aria-pressed={recording}
                                onClick={() => startRecording(row.id)}
                              >
                                {changeText}
                              </button>
                            ) : null}
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                );
              })
            )}
          </div>
        </div>
      ) : null}
    </Dialog>
  );
});

ShortcutPanel.displayName = 'ShortcutPanel';
