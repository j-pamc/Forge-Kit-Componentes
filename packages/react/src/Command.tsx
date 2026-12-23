'use client';

import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent
} from 'react';
import { messagesFor } from '@forgekc/core';
import { foldText } from '@forgekc/behaviors';
import { useForgeKC, useShortcutEngine } from './context';
import { useComponentShortcuts, type ComponentShortcutsProp } from './shared/shortcuts';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import { Dialog } from './Dialog';
import { Icon } from './Icon';
import { Input } from './Input';
import { Kbd, currentPlatform } from './Kbd';
import { LiveRegion } from './LiveRegion';

export interface CommandItem {
  /** Stable identifier of the command. */
  id: string;
  /** Visible command name and primary search text. */
  label: string;
  /** Group heading shown above the command. */
  group?: string;
  /** Extra search terms that also match the command. */
  keywords?: string[];
  /** Key names rendered by Kbd, for example ['Mod', 'K']. */
  shortcut?: string[];
  /** Runs when the command is activated. */
  onSelect: () => void;
  /** Disables the command without removing it from the list. */
  disabled?: boolean;
}

export type CommandPart = 'search' | 'list' | 'group' | 'option' | 'shortcut' | 'empty';
type CommandPartsProps = PartsProps<CommandPart>;

export interface CommandProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>,
    CommandPartsProps {
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
  /** Controlled open state of the palette. */
  open?: boolean;
  /** Initial open state when the palette is uncontrolled. */
  defaultOpen?: boolean;
  /** Called with the requested open state when the palette opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Actions shown in the palette, in display order before filtering. */
  commands: CommandItem[];
  /** Keyboard binding that toggles the palette, `Mod+K` by default. */
  shortcut?: string;
  /** Per-instance shortcut overrides keyed by action; `false` disables an action. */
  shortcuts?: ComponentShortcutsProp;
  /** Placeholder of the search field. */
  placeholder?: string;
  /** Accessible name of the dialog and the command list. */
  label?: string;
  /** Overrides for the built-in texts. */
  texts?: { empty?: string; placeholder?: string };
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('command');

const FUZZY_NONE = -1;


/** Characters of `query` must appear in order in `text`; earlier, tighter matches score higher. */
function fuzzyScore(text: string, query: string): number {
  const haystack = foldText(text);
  const needle = foldText(query);
  if (needle.length === 0) return 0;

  let qi = 0;
  let score = 0;
  let lastMatch = -2;
  let streak = 0;

  for (let i = 0; i < haystack.length && qi < needle.length; i += 1) {
    if (haystack[i] !== needle[qi]) continue;
    qi += 1;
    streak = lastMatch === i - 1 ? streak + 1 : 0;
    score += 1 + streak * 2;
    if (i === 0 || /[\s\-_/]/.test(haystack[i - 1] ?? '')) score += 4;
    lastMatch = i;
  }

  if (qi < needle.length) return FUZZY_NONE;
  return score - haystack.length * 0.01;
}

function commandScore(command: CommandItem, query: string): number {
  if (query.trim().length === 0) return 0;
  let best = fuzzyScore(command.label, query);
  for (const keyword of command.keywords ?? []) {
    const score = fuzzyScore(keyword, query);
    if (score > best) best = score;
  }
  return best;
}

/** Native-keyboard matcher for the no-provider fallback (single chord). */
function matchesShortcut(event: KeyboardEvent<HTMLElement> | globalThis.KeyboardEvent, binding: string): boolean {
  const chord = binding.trim().split(/\s+/).pop();
  if (!chord) return false;
  const parts = chord.split('+');
  const key = parts.pop();
  if (!key) return false;
  const modifiers = new Set(parts.map((part) => part.toLowerCase()));
  const mac = currentPlatform() === 'mac';
  const wantCtrl = modifiers.has('ctrl') || modifiers.has('control') || (modifiers.has('mod') && !mac);
  const wantMeta = modifiers.has('meta') || modifiers.has('cmd') || modifiers.has('command') || (modifiers.has('mod') && mac);
  const wantAlt = modifiers.has('alt') || modifiers.has('option');
  const wantShift = modifiers.has('shift');
  return (
    event.ctrlKey === wantCtrl &&
    event.metaKey === wantMeta &&
    event.altKey === wantAlt &&
    event.shiftKey === wantShift &&
    event.key.toLowerCase() === key.toLowerCase()
  );
}

function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  return /^(input|textarea|select)$/i.test(target.tagName) || Boolean(target.closest('[contenteditable="true"]'));
}

/** A bare key such as `k` must be typed in the palette field, never treated as a toggle there. */
function shortcutHasModifiers(binding: string): boolean {
  const chord = binding.trim().split(/\s+/).pop() ?? '';
  return chord.split('+').length > 1;
}

interface IndexedCommand {
  command: CommandItem;
  index: number;
}

interface CommandGroup {
  name: string;
  id: string;
  items: IndexedCommand[];
}

export const Command = forwardRef<HTMLDivElement, CommandProps>(function Command(inputProps, ref) {
  const props = useDefaults('Command', inputProps);
  const part = useParts<CommandPart>('command', props);
  const {
    open,
    defaultOpen = false,
    onOpenChange,
    commands,
    shortcut = 'Mod+K',
    shortcuts,
    placeholder,
    label,
    texts,
    color,
    background,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled = false,
    tooltip: _tooltip,
    ...rest
  } = props;
  const { texts: ctxTexts } = useForgeKC();
  const rootRef = useRef<HTMLDivElement>(null);
  useContrastWarning('Command', rootRef, color, background);
  const engine = useShortcutEngine();
  const reactId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const controlled = open !== undefined;
  const [innerOpen, setInnerOpen] = useState(defaultOpen);
  const isOpen = controlled ? open : innerOpen;
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);

  const labelText = label ?? ctxTexts?.['command.label'] ?? DEFAULT_TEXTS.label;
  const textOf = (key: 'empty' | 'placeholder') =>
    texts?.[key] ?? ctxTexts?.[`command.${key}`] ?? DEFAULT_TEXTS[key];
  const placeholderText = placeholder ?? textOf('placeholder');
  const emptyText = textOf('empty');
  const groupFallback = ctxTexts?.['command.group'] ?? DEFAULT_TEXTS.group;

  const optionId = (index: number) => `${reactId}-option-${index}`;
  const listId = `${reactId}-list`;

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActive(0);
    }
  }, [isOpen]);

  const setPaletteOpen = (next: boolean) => {
    if (!controlled) setInnerOpen(next);
    onOpenChange?.(next);
  };

  const togglePalette = () => setPaletteOpen(!isOpen);

  const runCommand = (command: CommandItem) => {
    if (command.disabled) return;
    command.onSelect();
    setPaletteOpen(false);
  };

  useComponentShortcuts(
    'Command',
    {
      open: { keys: 'Mod+K', handler: () => togglePalette(), scope: 'global' }
    },
    {
      ...(shortcut.trim().length === 0
        ? { open: false as const }
        : shortcut !== 'Mod+K'
          ? { open: shortcut }
          : {}),
      ...shortcuts
    }
  );

  useEffect(() => {
    if (engine || shortcut.trim().length === 0) return;
    const handleKey = (event: globalThis.KeyboardEvent) => {
      if (!matchesShortcut(event, shortcut)) return;
      if (isEditable(event.target)) return; // the palette's own input handles the binding in React
      event.preventDefault();
      setPaletteOpen(!isOpen);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- setPaletteOpen only reads controlled and onOpenChange
  }, [engine, shortcut, isOpen, controlled, onOpenChange]);

  const filtered = useMemo(() => {
    const trimmed = query.trim();
    if (trimmed.length === 0) return commands;
    return commands
      .map((command, position) => ({ command, position, score: commandScore(command, trimmed) }))
      .filter((entry) => entry.score > FUZZY_NONE)
      .sort((a, b) => b.score - a.score || a.position - b.position)
      .map((entry) => entry.command);
  }, [commands, query]);

  const groups = useMemo<CommandGroup[]>(() => {
    const map = new Map<string, IndexedCommand[]>();
    for (const command of filtered) {
      const name = command.group ?? groupFallback;
      const items = map.get(name);
      if (items) items.push({ command, index: 0 });
      else map.set(name, [{ command, index: 0 }]);
    }
    let position = 0;
    return [...map.entries()].map(([name, items], groupIndex) => ({
      name,
      id: `${reactId}-group-${groupIndex}`,
      items: items.map((item) => {
        const indexed = { ...item, index: position };
        position += 1;
        return indexed;
      })
    }));
  }, [filtered, groupFallback, reactId]);

  const ordered = useMemo(() => groups.flatMap((group) => group.items.map((item) => item.command)), [groups]);
  const activeIndex = ordered.length === 0 ? -1 : Math.min(active, ordered.length - 1);

  // Clamp the stored index too: otherwise the highlight jumps back to a stale row when the
  // filtered list grows again (T1278).
  useEffect(() => {
    setActive((current) => (ordered.length === 0 ? 0 : Math.min(current, ordered.length - 1)));
  }, [ordered.length]);

  useEffect(() => {
    if (!isOpen || activeIndex < 0) return;
    document.getElementById(`${reactId}-option-${activeIndex}`)?.scrollIntoView?.({
      block: 'nearest'
    });
  }, [activeIndex, isOpen, reactId]);

  const moveActive = (next: number) => {
    if (ordered.length === 0) return;
    const wrapped = ((next % ordered.length) + ordered.length) % ordered.length;
    setActive(wrapped);
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (shortcutHasModifiers(shortcut) && matchesShortcut(event, shortcut)) {
      event.preventDefault();
      togglePalette();
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      moveActive(activeIndex + 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      moveActive(activeIndex - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      moveActive(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      moveActive(ordered.length - 1);
    } else if (event.key === 'Enter') {
      const command = ordered[activeIndex];
      if (!command) return;
      event.preventDefault();
      runCommand(command);
    } else if (event.key === 'Escape') {
      // A non-empty search field is cleared by Input itself (type="search"); otherwise close.
      if (query.length > 0) return;
      event.preventDefault();
      event.stopPropagation();
      setPaletteOpen(false);
    }
  };

  const handleMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    // keep the combobox focused while clicking an option, but let text in a label be selected
    const target = event.target as HTMLElement;
    if (target.closest?.('.fkc-command__optionlabel')) return;
    event.preventDefault();
  };

  const setSearchRef = (node: HTMLInputElement | null) => {
    inputRef.current = node;
    // Input forwards aria-* to its control but `role` lands on the root; the combobox
    // role belongs on the native field that owns aria-activedescendant.
    node?.setAttribute('role', 'combobox');
  };

  const setRootRef = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );

  // Non-contract classes are library modifiers: unstyled drops them with the base classes.
  const legacy = (name: string) => (unstyled ? undefined : `fkc-command__${name}`);
  const root = part('root', { style: colorStyle('command', color, background) });
  const search = part('search');

  return (
    <Dialog
      open={isOpen}
      onOpenChange={setPaletteOpen}
      title={labelText}
      size="sm"
      initialFocus={inputRef}
      unstyled={unstyled}
    >
      {isOpen ? (
        <div {...rest} ref={setRootRef} {...root}>
          <Input
            ref={setSearchRef}
            className={legacy('search-root')}
            unstyled
            classNames={{
              wrap: legacy('search-wrap'),
              field: search.className,
              prefix: legacy('search-icon'),
              clear: legacy('search-clear')
            }}
            styles={{ field: search.style }}
            type="search"
            fullWidth
            clearable
            prefix={<Icon name="search" size="sm" />}
            aria-autocomplete="list"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={activeIndex >= 0 ? optionId(activeIndex) : undefined}
            aria-label={labelText}
            placeholder={placeholderText}
            value={query}
            onChange={(value) => {
              setQuery(value);
              setActive(0);
            }}
            onKeyDown={handleInputKeyDown}
            autoComplete="off"
          />
          <div id={listId} {...part('list')} role="listbox" aria-label={labelText}>
            {groups.map((group) => (
              <div key={group.id} {...part('group')} role="group" aria-labelledby={group.id}>
                <div id={group.id} className={legacy('grouplabel')}>
                  {group.name}
                </div>
                {group.items.map((item) => (
                  <div
                    {...part('option')}
                    key={item.command.id}
                    id={optionId(item.index)}
                    role="option"
                    aria-selected={item.index === activeIndex}
                    aria-disabled={item.command.disabled ? true : undefined}
                    onMouseDown={handleMouseDown}
                    onMouseEnter={() => {
                      if (!item.command.disabled) setActive(item.index);
                    }}
                    onClick={() => runCommand(item.command)}
                  >
                    <span className={legacy('optionlabel')}>{item.command.label}</span>
                    {item.command.shortcut && item.command.shortcut.length > 0 ? (
                      <span {...part('shortcut')} aria-hidden="true">
                        <Kbd keys={item.command.shortcut} platform={currentPlatform()} />
                      </span>
                    ) : null}
                  </div>
                ))}
              </div>
            ))}
          </div>
          {ordered.length === 0 ? (
            <div {...part('empty')}>
              <LiveRegion politeness="polite" message={emptyText} visible />
            </div>
          ) : null}
        </div>
      ) : null}
    </Dialog>
  );
});

Command.displayName = 'Command';
