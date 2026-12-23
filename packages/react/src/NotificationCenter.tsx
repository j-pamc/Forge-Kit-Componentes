'use client';

import {
  Fragment,
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes
} from 'react';
import { useForgeKC } from './context';
import { SafeLink } from './shared/safe-link';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import { Icon } from './Icon';
import { messagesFor } from '@forgekc/core';

export type NotificationCenterSize = 'sm' | 'md';

export interface NotificationCenterItem {
  /** Stable id of the notification. */
  id: string;
  /** Main notification text. */
  title: string;
  /** Supporting text shown under the title. */
  description?: string;
  /** Relative or absolute time shown next to the title. */
  time?: string;
  /** Date used to group the item under Today, Yesterday or its calendar day. */
  date?: Date | string | number;
  /** Alias for `date`, for data coming from an API payload. */
  timestamp?: Date | string | number;
  /** Marks the notification as already read. */
  read?: boolean;
  /** Turns the notification into a link to this address. */
  href?: string;
}

export type NotificationCenterPart =
  | 'header'
  | 'count'
  | 'action'
  | 'list'
  | 'item'
  | 'content'
  | 'title'
  | 'description'
  | 'time'
  | 'new'
  | 'dismiss'
  | 'empty'
  | 'live';
type NotificationCenterPartsProps = PartsProps<NotificationCenterPart>;

export interface NotificationCenterProps
  extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'onChange'>,
    NotificationCenterPartsProps {
  /** Notifications shown in the list, newest first. */
  items: NotificationCenterItem[];
  /** Called with the item id when the notification is activated. */
  onRead?: (id: string) => void;
  /** Called when the mark-all-as-read action is activated. */
  onReadAll?: () => void;
  /** Called with the item id when its dismiss button is activated. */
  onDismiss?: (id: string) => void;
  /** Accessible name of the notifications region. */
  label?: string;
  /** Text shown when the list has no items. */
  emptyText?: string;
  /** Maximum block size of the list; the list scrolls inside when set. */
  maxHeight?: string;
  /** Spacing and text size token. */
  size?: NotificationCenterSize;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('notificationCenter');

const dayKey = (date: Date): string =>
  `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

const itemDate = (item: NotificationCenterItem): Date => {
  const value = item.date ?? item.timestamp;
  const parsed = value instanceof Date ? value : value === undefined ? null : new Date(value);
  if (parsed && !Number.isNaN(parsed.getTime())) return parsed;

  const label = typeof item.time === 'string' ? item.time.trim().toLowerCase() : '';
  if (label === 'today') return new Date();
  if (label === 'yesterday') {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    return yesterday;
  }
  if (label) {
    const fromTime = new Date(label);
    if (!Number.isNaN(fromTime.getTime())) return fromTime;
  }
  return new Date();
};

export const NotificationCenter = forwardRef<HTMLElement, NotificationCenterProps>(
  function NotificationCenter(inputProps, ref) {
    const props = useDefaults('NotificationCenter', inputProps);
    const part = useParts<NotificationCenterPart>('notification-center', props);
    const {
      items,
      onRead,
      onReadAll,
      onDismiss,
      label,
      emptyText,
      maxHeight,
      size = 'md',
      color,
      background,
      // Consumed by useParts; kept out of the DOM rest props.
      className: _className,
      style: _style,
      classNames: _classNames,
      styles: _styles,
      unstyled: _unstyled,
      tooltip: _tooltip,
      ...rest
    } = props;
    const { texts: ctxTexts } = useForgeKC();
    const rootRef = useRef<HTMLElement>(null);
    const setRootRef = useCallback(
      (node: HTMLElement | null) => {
        rootRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      },
      [ref]
    );
    useContrastWarning('NotificationCenter', rootRef, color, background);
    const [announcement, setAnnouncement] = useState('');
    const knownIds = useRef<Set<string> | null>(null);

    const textOf = (key: keyof typeof DEFAULT_TEXTS) =>
      ctxTexts?.[`notificationCenter.${key}`] ?? DEFAULT_TEXTS[key];

    const addedText = textOf('added');

    useEffect(() => {
      const ids = new Set(items.map((item) => item.id));
      const previous = knownIds.current;
      knownIds.current = ids;

      if (previous === null) {
        setAnnouncement('');
        return;
      }

      const added = items.filter((item) => !previous.has(item.id));
      // A re-render without news must not empty the announcement that is being read.
      if (added.length === 0) return;
      setAnnouncement(
        added.map((item) => addedText.replace('{title}', item.title)).join(' ')
      );
    }, [items, addedText]);

    const unreadCount = items.filter((item) => !item.read).length;
    const unreadText = textOf('unread').replace('{count}', String(unreadCount));
    const dismissText = textOf('dismiss');
    const newText = textOf('new');
    const todayText = textOf('today');
    const yesterdayText = textOf('yesterday');
    const listStyle = maxHeight
      ? ({ '--fkc-notification-center-max-height': maxHeight } as CSSProperties)
      : undefined;

    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const todayKey = dayKey(today);
    const yesterdayKey = dayKey(yesterday);
    const groups: Array<{ key: string; label: string; items: NotificationCenterItem[] }> = [];
    const groupByDay = new Map<string, (typeof groups)[number]>();
    for (const item of items) {
      const date = itemDate(item);
      const key = dayKey(date);
      let group = groupByDay.get(key);
      if (!group) {
        group = {
          key,
          label:
            key === todayKey
              ? todayText
              : key === yesterdayKey
                ? yesterdayText
                : date.toLocaleDateString(),
          items: []
        };
        groupByDay.set(key, group);
        groups.push(group);
      }
      group.items.push(item);
    }

    return (
      <section
        {...rest}
        {...part('root', {
          style: colorStyle('notification-center', color, background)
        })}
        ref={setRootRef}
        aria-label={rest['aria-label'] ?? label ?? textOf('label')}
        data-fkc-size={size}
      >
        <div className={part('header').className}>
          <span className={part('count').className}>{unreadText}</span>
          <button
            type="button"
            className={part('action').className}
            onClick={() => onReadAll?.()}
            disabled={unreadCount === 0 || !onReadAll}
          >
            {textOf('markAllRead')}
          </button>
        </div>
        <span className={part('live').className} aria-live="polite">
          {announcement}
        </span>
        {items.length === 0 ? (
          <p className={part('empty').className}>{emptyText ?? textOf('empty')}</p>
        ) : (
          <ul
            {...part('list', { style: listStyle })}
            tabIndex={maxHeight ? 0 : undefined}
          >
            {groups.map((group) => (
              <Fragment key={group.key}>
                {/* A plain list item: role="presentation" on an <li> breaks the list for assistive tech. */}
                <li className="fkc-notification-center__group fkc-notification-center__group-label">
                  {group.label}
                </li>
                {group.items.map((item) => {
                  const unread = !item.read;
                  const content = (
                    <>
                      <span className={part('title').className}>{item.title}</span>
                      {item.description ? (
                        <span className={part('description').className}>
                          {item.description}
                        </span>
                      ) : null}
                      {item.time ? (
                        <span className={part('time').className}>{item.time}</span>
                      ) : null}
                      {unread ? (
                        <span className={part('new').className}>{newText}</span>
                      ) : null}
                    </>
                  );

                  return (
                    <li
                      key={item.id}
                      className={part('item').className}
                      data-fkc-unread={unread ? '' : undefined}
                    >
                      {item.href ? (
                        <SafeLink
                          className={part('content').className}
                          href={item.href}
                          onClick={(event) => {
                            // Opening in a new tab or window is not reading it here.
                            if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey) return;
                            onRead?.(item.id);
                          }}
                        >
                          {content}
                        </SafeLink>
                      ) : (
                        <button
                          type="button"
                          className={part('content').className}
                          onClick={() => onRead?.(item.id)}
                        >
                          {content}
                        </button>
                      )}
                      {onDismiss ? (
                        <button
                          type="button"
                          className={part('dismiss').className}
                          aria-label={dismissText.replace('{title}', item.title)}
                          onClick={(event) => {
                            // The row (and this button) disappears: hand focus to a neighbour instead of the body.
                            const row = event.currentTarget.closest('li');
                            const rows = Array.from(row?.parentElement?.children ?? []).filter(
                              (element) => element.classList.contains('fkc-notification-center__item')
                            );
                            const index = row ? rows.indexOf(row) : -1;
                            const neighbourRow = rows[index + 1] ?? rows[index - 1];
                            const neighbour = neighbourRow?.querySelector<HTMLElement>(
                              '.fkc-notification-center__content'
                            );
                            onDismiss(item.id);
                            queueMicrotask(() => neighbour?.focus());
                          }}
                        >
                          <span aria-hidden="true">
                            <Icon name="x" size="sm" />
                          </span>
                        </button>
                      ) : null}
                    </li>
                  );
                })}
              </Fragment>
            ))}
          </ul>
        )}
      </section>
    );
  }
);

NotificationCenter.displayName = 'NotificationCenter';
