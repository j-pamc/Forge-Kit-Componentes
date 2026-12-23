'use client';

import { messagesFor } from '@forgekc/core';
import { isRtl } from './dir';
import { CloseButton } from './CloseButton';
import { Icon } from './Icon';
import { LiveRegion } from './LiveRegion';
import { useForgeKC } from './context';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent as ReactDragEvent,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode
} from 'react';

export interface TabItem {
  id: string;
  label: ReactNode;
  badge?: ReactNode;
  disabled?: boolean;
  content?: ReactNode;
  /** Shows a close control (when `onClose` is set) and enables Delete / Mod+W. */
  closable?: boolean;
  /** decorative icon before the label. */
  icon?: ReactNode;
  /** Marks the tab as unsaved; the marker is text plus a dot, never colour alone. */
  dirty?: boolean;
}

export interface TabsTexts {
  label?: string;
  close?: string;
  add?: string;
  moveLeft?: string;
  moveRight?: string;
  unsaved?: string;
  reordered?: string;
}

/** Real parts of the component, from the `fkc-tabs__*` classes it renders. */
export type TabsPart =
  | 'viewport'
  | 'list'
  | 'scroll'
  | 'tab'
  | 'icon'
  | 'label'
  | 'badge'
  | 'dirty'
  | 'close'
  | 'item'
  | 'panel'
  | 'add';
type TabsPartsProps = PartsProps<TabsPart>;

/** Any HTML props not listed below land on the root element. */
export interface TabsProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'onChange' | 'defaultValue'>,
    TabsPartsProps {
  /** Tabs: `{ id, label, content?, badge?, disabled?, closable?, icon?, dirty? }`. */
  items: TabItem[];
  /** Id of the selected tab (controlled). An unknown id selects the first item. */
  value?: string;
  /** Id of the initially selected tab (uncontrolled). */
  defaultValue?: string;
  /** Called with the id of the newly selected tab. */
  onChange?: (id: string) => void;
  /** Visual style. `document` is the editor-style strip (formerly WorkspaceTabs). */
  variant?: 'line' | 'pill' | 'enclosed' | 'document';
  /** `horizontal` or `vertical` (changes the arrow keys). */
  orientation?: 'horizontal' | 'vertical';
  /** 'auto' selects while moving focus; 'manual' needs Enter/Space (spec rule 3). */
  activation?: 'auto' | 'manual';
  /** Render only the selected panel (default). */
  lazy?: boolean;
  /** Render every panel, hiding the inactive ones with `hidden`. */
  keepMounted?: boolean;
  /** Scroll the focused tab into view when the list scrolls. */
  scrollable?: boolean;
  /** Called when a closable tab is closed; the active tab moves to its neighbour. */
  onClose?: (id: string) => void;
  /** Shows the "+" button at the end of the strip. */
  onAdd?: () => void;
  /** Enables pointer drag reordering (keyboard reordering follows `onReorder`). */
  reorderable?: boolean;
  /** Called with the ordered ids after a keyboard or pointer reorder. */
  onReorder?: (ids: string[]) => void;
  /** Names the tablist when it needs one. */
  label?: string;
  /** Overrides for the close, add, unsaved, move and reorder texts. */
  texts?: TabsTexts;
  /** Text color, feeding `--fkc-tabs-fg`. */
  color?: string;
  /** Surface color, feeding `--fkc-tabs-bg`. */
  background?: string;
  /** Per-part class names: root, viewport, list, scroll, tab, icon, label, badge, dirty, close, item, panel and add. */
  classNames?: Partial<Record<TabsPart | 'root', string>>;
  /** Per-part inline styles; `root` targets the root element. */
  styles?: Partial<Record<TabsPart | 'root', CSSProperties>>;
  /** Drops the fkc-* classes (data-* and ARIA stay). */
  unstyled?: boolean;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('workspaceTabs');
const SCROLL_TEXTS = messagesFor('pagination');

type TextKey = keyof TabsTexts;

const format = (template: string, values: Record<string, string>) =>
  Object.entries(values).reduce(
    (text, [key, value]) => text.replace(`{${key}}`, value),
    template
  );

const labelText = (item: TabItem): string =>
  typeof item.label === 'string' || typeof item.label === 'number'
    ? String(item.label)
    : item.id;

/** APG tabs (spec/components/Tabs.md): roving tabindex, arrows, optional lazy panels and document tabs. */
export const Tabs = forwardRef<HTMLDivElement, TabsProps>(function Tabs(inputProps, ref) {
  const props = useDefaults('Tabs', inputProps);
  const part = useParts<TabsPart>('tabs', props);
  const {
    items,
    value,
    defaultValue,
    onChange,
    variant = 'line',
    orientation = 'horizontal',
    activation = 'auto',
    lazy = true,
    keepMounted = false,
    scrollable = false,
    onClose,
    onAdd,
    reorderable,
    onReorder,
    label,
    texts,
    color,
    background,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    ...rest
  } = props;
  const { texts: ctxTexts } = useForgeKC();
  const rootRef = useRef<HTMLDivElement>(null);
  useContrastWarning('Tabs', rootRef, color, background);
  const setRootRef = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );
  const reactId = useId();
  const documentVariant = variant === 'document';
  const firstId = items[0]?.id ?? '';
  const firstEnabledId = items.find((item) => !item.disabled)?.id ?? firstId;
  const [uncontrolled, setUncontrolled] = useState<string>(() =>
    defaultValue !== undefined && items.some((item) => item.id === defaultValue && !item.disabled)
      ? defaultValue
      : firstEnabledId
  );

  // T1299: a controlled id that is not in the list (or points at a disabled tab) selects the
  // first enabled item instead of leaving a tab that cannot be reached.
  const selected =
    value === undefined
      ? items.some((item) => item.id === uncontrolled && !item.disabled)
        ? uncontrolled
        : firstEnabledId
      : items.some((item) => item.id === value && !item.disabled)
        ? value
        : firstEnabledId;

  const [focusIndex, setFocusIndex] = useState<number>(() =>
    Math.max(
      0,
      items.findIndex((item) => item.id === selected && !item.disabled)
    )
  );

  const textOf = (key: TextKey): string =>
    texts?.[key] ?? ctxTexts?.[`workspaceTabs.${key}`] ?? DEFAULT_TEXTS[key];

  const scrollTextOf = (key: 'prev' | 'next'): string =>
    ctxTexts?.[`pagination.${key}`] ?? SCROLL_TEXTS[key];

  const [announcement, setAnnouncement] = useState('');
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const [overflow, setOverflow] = useState({ any: false, start: false, end: false });

  // The tab stop follows the selection when it changes from outside (a controlled value) or the list changes.
  useEffect(() => {
    const index = items.findIndex((item) => item.id === selected && !item.disabled);
    if (index >= 0) setFocusIndex(index);
    else setFocusIndex((current) => Math.min(Math.max(0, current), Math.max(0, items.length - 1)));
  }, [selected, items]);

  const select = (index: number) => {
    const item = items[index];
    if (!item || item.disabled) return;
    setFocusIndex(index);
    if (value === undefined) setUncontrolled(item.id);
    // Spec rule 5: onChange fires on every selection, including a reselect.
    onChange?.(item.id);
  };

  /** Closing the active tab activates the next enabled tab (right, else left). */
  const neighbourOf = (index: number): number => {
    for (let i = index + 1; i < items.length; i++) if (!items[i]!.disabled) return i;
    for (let i = index - 1; i >= 0; i--) if (!items[i]!.disabled) return i;
    return -1;
  };

  const close = (index: number) => {
    const item = items[index];
    if (!item || !item.closable || !onClose) return;
    onClose(item.id);
    if (item.id !== selected) return;
    const nextIndex = neighbourOf(index);
    if (nextIndex < 0) return;
    setFocusIndex(nextIndex);
    if (value === undefined) setUncontrolled(items[nextIndex]!.id);
    onChange?.(items[nextIndex]!.id);
  };

  const move = (from: number, delta: number): number => {
    let index = from;
    for (let step = 0; step < items.length; step++) {
      index = (index + delta + items.length) % items.length;
      if (!items[index]!.disabled) return index;
    }
    return from;
  };

  const firstEnabled = items.findIndex((item) => !item.disabled);
  const lastEnabled = items.map((item) => !item.disabled).lastIndexOf(true);

  // Keyboard reordering follows `onReorder` unless it is explicitly disabled;
  // pointer dragging is opt-in via `reorderable`.
  const canReorder = Boolean(onReorder && reorderable !== false);
  const canDrag = Boolean(onReorder && reorderable === true);

  const reorder = (from: number, to: number, step: number) => {
    if (!onReorder || from < 0 || to < 0 || from >= items.length || to >= items.length) return;
    const next = items.slice();
    const [moved] = next.splice(from, 1);
    if (!moved) return;
    next.splice(to, 0, moved);
    onReorder(next.map((item) => item.id));
    setAnnouncement(
      format(textOf('reordered'), {
        action: step > 0 ? textOf('moveRight') : textOf('moveLeft'),
        label: labelText(moved),
        position: String(to + 1),
        count: String(items.length)
      })
    );
    pendingFocus.current = true;
    setFocusIndex(to);
  };

  const indexFromEvent = (event: ReactKeyboardEvent<HTMLDivElement>): number => {
    const target = event.target as HTMLElement | null;
    const tabElement = target?.closest?.('[role="tab"]') as HTMLElement | null;
    if (!tabElement || !listRef.current) return focusIndex;
    const index = Array.from(listRef.current.querySelectorAll<HTMLElement>('[role="tab"]')).indexOf(
      tabElement
    );
    return index >= 0 ? index : focusIndex;
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    // A close button (or any other sibling control) owns its own keys: never treat it as a tab.
    if (!(event.target as HTMLElement).closest('[role="tab"]')) return;
    const index = indexFromEvent(event);
    const item = items[index];
    const horizontal = orientation === 'horizontal';
    const rtl = horizontal && isRtl(event.currentTarget);
    const forward = horizontal ? (rtl ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown';
    const backward = horizontal ? (rtl ? 'ArrowRight' : 'ArrowLeft') : 'ArrowUp';
    let target = -1;

    if (
      event.altKey &&
      canReorder &&
      (event.key === 'ArrowLeft' || event.key === 'ArrowRight')
    ) {
      if (!item || item.disabled) return;
      event.preventDefault();
      const step = event.key === 'ArrowRight' ? (rtl ? -1 : 1) : rtl ? 1 : -1;
      const to = index + step;
      if (to < 0 || to >= items.length) return;
      reorder(index, to, step);
      return;
    }

    const closeShortcut =
      event.key === 'Delete' ||
      ((event.ctrlKey || event.metaKey) && (event.key === 'w' || event.key === 'W'));
    if (closeShortcut && item?.closable && onClose) {
      event.preventDefault();
      close(index);
      return;
    }

    switch (event.key) {
      case forward:
        target = move(index, 1);
        break;
      case backward:
        target = move(index, -1);
        break;
      case 'Home':
        target = firstEnabled;
        break;
      case 'End':
        target = lastEnabled;
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        select(index);
        return;
      default:
        return;
    }
    event.preventDefault();
    if (target < 0 || target === index) return;
    pendingFocus.current = true;
    setFocusIndex(target);
    if (activation === 'auto') select(target);
  };

  // Keep the roving focus on the active tab and scroll it into view (rule 6).
  // Only after keyboard interaction — never steal focus on mount.
  const listRef = useRef<HTMLDivElement>(null);
  const pendingFocus = useRef(false);
  useEffect(() => {
    if (!pendingFocus.current) return;
    pendingFocus.current = false;
    const tab = listRef.current?.querySelector<HTMLElement>('[tabindex="0"]');
    tab?.focus();
    if (scrollable && typeof tab?.scrollIntoView === 'function') {
      tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }, [focusIndex, selected, scrollable]);

  // Fade edges and scroll buttons appear only when the strip does not fit.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      const width = list.clientWidth;
      const total = list.scrollWidth;
      const any = total - width > 1;
      const next = {
        any,
        start: any && list.scrollLeft > 1,
        end: any && !(list.scrollLeft + width >= total - 1)
      };
      setOverflow((current) =>
        current.any === next.any && current.start === next.start && current.end === next.end
          ? current
          : next
      );
    };
    measure();
    const observer =
      typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure);
    observer?.observe(list);
    list.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      list.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
    };
  }, [items]);

  const scrollStrip = (direction: -1 | 1) => {
    const list = listRef.current;
    if (!list) return;
    list.scrollLeft += direction * Math.max(list.clientWidth / 2, 1);
    setOverflow((current) => ({
      ...current,
      start: list.scrollLeft > 1,
      end: !(list.scrollLeft + list.clientWidth >= list.scrollWidth - 1)
    }));
  };

  const onDragStart = (event: ReactDragEvent<HTMLElement>, item: TabItem, index: number) => {
    if (!canDrag || item.disabled) {
      event.preventDefault();
      return;
    }
    setDragId(item.id);
    setDropIndex(index);
    event.dataTransfer?.setData('text/plain', item.id);
    if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
  };

  const onDragOver = (event: ReactDragEvent<HTMLElement>, index: number) => {
    if (!canDrag || dragId === null) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
    setDropIndex(index);
  };

  const onDrop = (event: ReactDragEvent<HTMLElement>, index: number) => {
    if (!canDrag || dragId === null) return;
    event.preventDefault();
    const from = items.findIndex((item) => item.id === dragId);
    if (from >= 0 && from !== index) reorder(from, index, index > from ? 1 : -1);
    setDragId(null);
    setDropIndex(null);
  };

  const onDragEnd = () => {
    setDragId(null);
    setDropIndex(null);
  };

  const dropSide = (index: number): 'before' | 'after' | undefined => {
    if (!canDrag || dragId === null || dropIndex !== index) return undefined;
    const from = items.findIndex((item) => item.id === dragId);
    if (from < 0 || from === index) return undefined;
    return index > from ? 'after' : 'before';
  };

  const rootPart = part('root', {
    className: documentVariant ? 'fkc-workspace-tabs' : undefined,
    style: colorStyle('tabs', color, background)
  });

  // A tablist may own only tabs (ARIA 1.2). With close buttons beside the tabs, the strip is a plain
  // box and a sibling tablist owns the tabs by id, so the buttons stay reachable outside the list.
  const hasCloseButtons = Boolean(onClose) && items.some((item) => item.closable);
  const tablistProps = {
    role: 'tablist',
    'aria-orientation': orientation,
    'aria-label': label ?? (documentVariant ? textOf('label') : undefined)
  };

  return (
    <div
      {...rest}
      {...rootPart}
      ref={setRootRef}
      data-fkc-variant={variant}
      data-fkc-orientation={orientation}
    >
      <div
        {...part('viewport', {
          className: documentVariant ? 'fkc-workspace-tabs__viewport' : undefined
        })}
        data-fkc-overflow-start={overflow.start ? '' : undefined}
        data-fkc-overflow-end={overflow.end ? '' : undefined}
      >
        {overflow.any ? (
          <button
            type="button"
            {...part('scroll', {
              className: documentVariant ? 'fkc-workspace-tabs__scroll' : undefined
            })}
            data-fkc-side="start"
            aria-label={scrollTextOf('prev')}
            disabled={!overflow.start}
            onClick={() => scrollStrip(-1)}
          >
            <Icon name="chevron-left" size="sm" directional />
          </button>
        ) : null}
        {hasCloseButtons ? (
          <div
            {...tablistProps}
            className="fkc-visually-hidden"
            aria-owns={items.map((item) => `${reactId}-tab-${item.id}`).join(' ')}
          />
        ) : null}
        <div
          ref={listRef}
          {...part('list', {
            className: documentVariant ? 'fkc-workspace-tabs__strip' : undefined
          })}
          {...(hasCloseButtons ? null : tablistProps)}
          onKeyDown={onKeyDown}
        >
          {items.map((item, index) => {
            const isSelected = item.id === selected;
            const isFocusable = index === focusIndex;
            const canClose = Boolean(item.closable && onClose);
            const hasPanel = item.content !== undefined && item.content !== null;
            // lazy tabs have no panel in the DOM yet — never point at a missing id (axe)
            const panelMounted = hasPanel && (isSelected || keepMounted || !lazy);
            const drop = dropSide(index);
            const tab = (
              <button
                key={item.id}
                type="button"
                role="tab"
                {...part('tab', {
                  className: documentVariant ? 'fkc-workspace-tabs__tab' : undefined
                })}
                id={`${reactId}-tab-${item.id}`}
                aria-controls={panelMounted ? `${reactId}-panel-${item.id}` : undefined}
                aria-selected={isSelected}
                aria-disabled={item.disabled ? 'true' : undefined}
                tabIndex={isFocusable ? 0 : -1}
                data-fkc-state={isSelected ? 'active' : undefined}
                data-fkc-dirty={item.dirty ? '' : undefined}
                data-fkc-drop={drop}
                data-fkc-dragging={dragId === item.id ? '' : undefined}
                draggable={canDrag && !item.disabled ? true : undefined}
                onDragStart={(event) => onDragStart(event, item, index)}
                onDragOver={(event) => onDragOver(event, index)}
                onDrop={(event) => onDrop(event, index)}
                onDragEnd={onDragEnd}
                onAuxClick={(event) => {
                  if (event.button !== 1 || !canClose) return;
                  event.preventDefault();
                  close(index);
                }}
                onClick={() => select(index)}
              >
                {item.icon !== undefined && item.icon !== null ? (
                  <span {...part('icon')}>{item.icon}</span>
                ) : null}
                <span {...part('label')}>{item.label}</span>
                {item.badge !== undefined && item.badge !== null ? (
                  <span {...part('badge')}>{item.badge}</span>
                ) : null}
                {item.dirty ? (
                  <span
                    {...part('dirty', {
                      className: documentVariant ? 'fkc-workspace-tabs__dirty' : undefined
                    })}
                  >
                    {textOf('unsaved')}
                  </span>
                ) : null}
              </button>
            );
            if (!documentVariant && !canClose) return tab;
            const closeButton = canClose ? (
              <CloseButton
                {...part('close', {
                  className: documentVariant ? 'fkc-workspace-tabs__close' : undefined
                })}
                size="sm"
                label={`${textOf('close')} ${labelText(item)}`}
                unstyled={_unstyled}
                onClick={(event) => {
                  event.stopPropagation();
                  close(index);
                }}
              />
            ) : null;
            return documentVariant ? (
              <div
                key={item.id}
                {...part('item', { className: 'fkc-workspace-tabs__item' })}
                role="presentation"
                data-fkc-drop={drop}
              >
                {tab}
                {closeButton}
              </div>
            ) : (
              <span key={item.id} role="presentation">
                {tab}
                {closeButton}
              </span>
            );
          })}
        </div>
        {overflow.any ? (
          <button
            type="button"
            {...part('scroll', {
              className: documentVariant ? 'fkc-workspace-tabs__scroll' : undefined
            })}
            data-fkc-side="end"
            aria-label={scrollTextOf('next')}
            disabled={!overflow.end}
            onClick={() => scrollStrip(1)}
          >
            <Icon name="chevron-right" size="sm" directional />
          </button>
        ) : null}
      </div>

      {onAdd ? (
        <button
          type="button"
          {...part('add', {
            className: documentVariant ? 'fkc-workspace-tabs__add' : undefined
          })}
          aria-label={textOf('add')}
          onClick={onAdd}
        >
          <span aria-hidden="true">
            <Icon name="plus" size="sm" />
          </span>
        </button>
      ) : null}

      {items.map((item) => {
        const isSelected = item.id === selected;
        if (item.content === undefined || item.content === null) return null;
        // lazy mounts only the selected panel; keepMounted (or lazy=false)
        // mounts everything and hides the inactive ones with `hidden` (rule 4).
        if (lazy && !keepMounted && !isSelected) return null;
        return (
          <div
            key={item.id}
            role="tabpanel"
            id={`${reactId}-panel-${item.id}`}
            aria-labelledby={`${reactId}-tab-${item.id}`}
            {...part('panel')}
            tabIndex={0}
            hidden={isSelected ? undefined : true}
          >
            {item.content}
          </div>
        );
      })}
      <LiveRegion message={announcement} />
    </div>
  );
});

Tabs.displayName = 'Tabs';
