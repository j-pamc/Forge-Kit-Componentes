'use client';

import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode
} from 'react';
import { createDragSession, type DragSession, type Point } from '@forgekc/behaviors';
import { SafeLink } from './shared/safe-link';
import { colorStyle, useContrastWarning } from './color-props';
import { useForgeKC } from './context';
import { messagesFor } from '@forgekc/core';
import { Button } from './Button';
import { Icon } from './Icon';
import { fillTemplate as fill } from './shared/format';
import {
  useDefaults,
  useParts,
  withTooltip,
  type PartsProps
} from './shared/contract';

export type ListGroupVariant = 'plain' | 'bordered' | 'flush';
export type ListGroupSize = 'sm' | 'md';
export type ListGroupPart =
  | 'item'
  | 'button'
  | 'link'
  | 'text'
  | 'content'
  | 'title'
  | 'description'
  | 'icon'
  | 'trailing';
type ListGroupPartsProps = PartsProps<ListGroupPart>;
type ListGroupMove = 'up' | 'down' | 'top' | 'bottom';
type MoveTextKey = 'moveUp' | 'moveDown' | 'moveToTop' | 'moveToBottom';

const MOVE_KEYS: Record<string, ListGroupMove> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  Home: 'top',
  End: 'bottom'
};

export interface ListGroupItem {
  /** Stable id used by selected, defaultSelected and onSelect. */
  id: string;
  /** Visible title of the item. */
  title: string;
  /** Supporting text shown under the title. */
  description?: string;
  /** Decorative content shown before the title. */
  icon?: ReactNode;
  /** Content shown at the end of the item. */
  trailing?: ReactNode;
  /** Makes the item a link to this destination. */
  href?: string;
  /** Disables the item and removes it from the tab order. */
  disabled?: boolean;
}

export interface ListGroupProps
  extends Omit<HTMLAttributes<HTMLUListElement>, 'children' | 'onSelect'>,
    ListGroupPartsProps {
  /** Items shown in the list. */
  items: ListGroupItem[];
  /** Controlled id of the selected item. */
  selected?: string;
  /** Initial selected id when the component is uncontrolled. */
  defaultSelected?: string;
  /** Called with the item id when an item is activated. */
  onSelect?: (id: string) => void;
  /** Visual treatment of the list. */
  variant?: ListGroupVariant;
  /** Accessible name of the list. */
  label?: string;
  /** Text and spacing size token. */
  size?: ListGroupSize;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
  /** Numbers the items 1., 2., … and renders the list as an ordered list. */
  ordered?: boolean;
  /** Lets the user reorder items by the grip, or Alt with ArrowUp, ArrowDown, Home and End. */
  reorderable?: boolean;
  /** Controlled ids in display order; items missing from it keep their place at the end. */
  order?: string[];
  /** Initial id order when the order is uncontrolled. */
  defaultOrder?: string[];
  /** Called with the full id order after every move. */
  onReorder?: (ids: string[]) => void;
  /** Shows move buttons that act on the selected item. Needs `reorderable`. */
  reorderControls?: boolean;
}

type DragHooks = {
  ids: string[];
  rowAt: (point: Point) => string | null;
  canDrop: (from: string, to: string) => boolean;
  drop: (from: string, to: string) => void;
};

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('listGroup');

function sortByOrder(items: ListGroupItem[], order: string[]): ListGroupItem[] {
  const rank = new Map(order.map((id, index) => [id, index]));
  return [...items].sort(
    (a, b) => (rank.get(a.id) ?? Infinity) - (rank.get(b.id) ?? Infinity)
  );
}

export const ListGroup = forwardRef<HTMLUListElement, ListGroupProps>(function ListGroup(
  inputProps,
  ref
) {
  const props = useDefaults('ListGroup', inputProps);
  const part = useParts<ListGroupPart>('list-group', props);
  const {
    items,
    selected,
    defaultSelected,
    onSelect,
    variant = 'bordered',
    label,
    size = 'md',
    color,
    background,
    ordered = false,
    reorderable = false,
    order,
    defaultOrder,
    onReorder,
    reorderControls = false,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip,
    ...rest
  } = props;
  const { texts: ctxTexts } = useForgeKC();
  const controlled = selected !== undefined;
  const [inner, setInner] = useState(() => defaultSelected);
  const value = controlled ? selected : inner;
  const selectable = controlled || defaultSelected !== undefined || onSelect !== undefined;
  const [innerOrder, setInnerOrder] = useState(() => defaultOrder);
  const currentOrder = order ?? innerOrder;
  const visible = currentOrder ? sortByOrder(items, currentOrder) : items;
  const [announcement, setAnnouncement] = useState('');
  const [drop, setDrop] = useState<{ id: string; edge: 'before' | 'after' } | null>(null);
  const pendingFocus = useRef<string | null>(null);
  const itemRefs = useRef(new Map<string, HTMLElement>());
  const rootRef = useRef<HTMLUListElement | null>(null);
  const setRootRef = useCallback(
    (node: HTMLUListElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );
  useContrastWarning('ListGroup', rootRef, color, background);

  const textLabel = label ?? ctxTexts?.['listGroup.label'] ?? DEFAULT_TEXTS.label;
  const textOf = (key: keyof typeof DEFAULT_TEXTS) =>
    ctxTexts?.[`listGroup.${key}`] ?? DEFAULT_TEXTS[key];

  const activate = (id: string) => {
    if (!controlled) setInner(id);
    onSelect?.(id);
  };

  const moveFocus = (fromId: string, direction: 1 | -1) => {
    const enabled = visible.filter(
      (item) => !item.disabled && (Boolean(item.href) || Boolean(onSelect))
    );
    const currentIndex = enabled.findIndex((item) => item.id === fromId);
    if (currentIndex < 0) return;
    const nextIndex = (currentIndex + direction + enabled.length) % enabled.length;
    itemRefs.current.get(enabled[nextIndex]!.id)?.focus();
  };

  const indexOf = (id: string) => visible.findIndex((item) => item.id === id);

  /** The final index for a move, or null when the item is disabled or a disabled item lies in the way. */
  const planMove = (from: number, to: number): number | null => {
    if (from < 0 || to < 0 || to >= visible.length || to === from) return null;
    if (visible[from]!.disabled) return null;
    for (let index = Math.min(from, to); index <= Math.max(from, to); index += 1) {
      if (visible[index]!.disabled) return null;
    }
    return to;
  };

  const moveTarget = (id: string, kind: ListGroupMove): number | null => {
    const from = indexOf(id);
    let to = from;
    if (kind === 'up') to = from - 1;
    else if (kind === 'down') to = from + 1;
    else if (kind === 'top') {
      while (to > 0 && !visible[to - 1]!.disabled) to -= 1;
    } else {
      while (to < visible.length - 1 && !visible[to + 1]!.disabled) to += 1;
    }
    return planMove(from, to);
  };

  const place = (from: number, to: number) => {
    const next = visible.map((item) => item.id);
    const [id] = next.splice(from, 1);
    next.splice(to, 0, id!);
    if (order === undefined) setInnerOrder(next);
    onReorder?.(next);
    setAnnouncement(
      fill(textOf('moved'), { label: visible[from]!.title, position: to + 1, total: visible.length })
    );
  };

  const moveBy = (id: string, kind: ListGroupMove, fromKeyboard: boolean) => {
    const to = moveTarget(id, kind);
    if (to === null) return;
    if (fromKeyboard) pendingFocus.current = id;
    place(indexOf(id), to);
  };

  // The drag session reads the latest render through this ref, so its callbacks never go stale.
  const hooks = useRef<DragHooks>({
    ids: [],
    rowAt: () => null,
    canDrop: () => false,
    drop: () => {}
  });
  hooks.current = {
    ids: visible.map((item) => item.id),
    rowAt: (point) =>
      visible.find((item) => {
        const rect = itemRefs.current.get(item.id)?.getBoundingClientRect();
        return rect !== undefined && point.y >= rect.top && point.y <= rect.bottom;
      })?.id ?? null,
    canDrop: (from, to) => planMove(indexOf(from), indexOf(to)) !== null,
    drop: (from, to) => {
      const next = planMove(indexOf(from), indexOf(to));
      if (next !== null) place(indexOf(from), next);
    }
  };
  const [drag] = useState<DragSession<string, string>>(() =>
    createDragSession<string, string>({
      targets: () => hooks.current.ids,
      targetAt: (point) => hooks.current.rowAt(point),
      canDrop: (from, to) => hooks.current.canDrop(from, to),
      onDrop: (from, to) => hooks.current.drop(from, to)
    })
  );
  const syncDrop = () => {
    const held = drag.item;
    const target = drag.target;
    setDrop(
      held === null || target === null
        ? null
        : { id: target, edge: indexOf(target) < indexOf(held) ? 'before' : 'after' }
    );
  };

  const beginDrag = (event: PointerEvent<HTMLElement>, id: string) => {
    if (visible[indexOf(id)]?.disabled) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    drag.pointerDown(id, { x: event.clientX, y: event.clientY });
  };

  const keyActivated = useRef(false);

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>, item: ListGroupItem) => {
    if (item.disabled) return;
    const kind = reorderable && event.altKey ? MOVE_KEYS[event.key] : undefined;
    if (kind) {
      event.preventDefault();
      moveBy(item.id, kind, true);
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      moveFocus(item.id, event.key === 'ArrowDown' ? 1 : -1);
      return;
    }
    if (
      onSelect &&
      !item.href &&
      (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar')
    ) {
      event.preventDefault();
      // Some browsers still dispatch the native click after a prevented Space: swallow it until the key is up.
      keyActivated.current = true;
      activate(item.id);
    }
  };

  const handleKeyUp = () => {
    if (keyActivated.current) window.setTimeout(() => (keyActivated.current = false), 0);
  };

  const handleClick = (id: string) => {
    if (keyActivated.current) return;
    activate(id);
  };

  const registerRef = (id: string) => (node: HTMLElement | null) => {
    if (node) itemRefs.current.set(id, node);
    else itemRefs.current.delete(id);
  };

  useEffect(() => {
    if (pendingFocus.current === null) return;
    itemRefs.current.get(pendingFocus.current)?.focus();
    pendingFocus.current = null;
  });

  const root = part('root', { style: colorStyle('list-group', color, background) });
  const itemPart = part('item');
  const itemButton = part('button');
  const link = part('link');
  const text = part('text');
  const content = part('content');
  const title = part('title');
  const description = part('description');
  const icon = part('icon');
  const trailing = part('trailing');
  const Tag = (ordered ? 'ol' : 'ul') as 'ul';

  const arrows = (name: 'chevron-up' | 'chevron-down') => (
    <span className="fkc-list-group__arrows" aria-hidden="true">
      <Icon name={name} size="sm" />
      <Icon name={name} size="sm" />
    </span>
  );

  const moveButton = (kind: ListGroupMove, key: MoveTextKey, iconNode: ReactNode) => {
    const id = value;
    const blocked = id === undefined || moveTarget(id, kind) === null;
    return (
      <Button
        variant="secondary"
        size="sm"
        iconOnly
        aria-label={textOf(key)}
        icon={iconNode}
        disabled={blocked}
        onClick={() => id !== undefined && moveBy(id, kind, false)}
      />
    );
  };

  const toolbar =
    reorderable && reorderControls ? (
      <div className="fkc-list-group__controls" role="toolbar" aria-label={textOf('reorderControls')}>
        {moveButton('top', 'moveToTop', arrows('chevron-up'))}
        {moveButton('up', 'moveUp', <Icon name="chevron-up" size="sm" />)}
        {moveButton('down', 'moveDown', <Icon name="chevron-down" size="sm" />)}
        {moveButton('bottom', 'moveToBottom', arrows('chevron-down'))}
      </div>
    ) : null;

  const list = (
    <Tag
      {...rest}
      ref={setRootRef}
      className={root.className}
      style={root.style}
      aria-label={textLabel}
      data-fkc-variant={variant}
      data-fkc-size={size}
      onPointerMove={(event) => {
        rest.onPointerMove?.(event);
        if (!reorderable) return;
        drag.pointerMove({ x: event.clientX, y: event.clientY });
        syncDrop();
      }}
      onPointerUp={(event) => {
        rest.onPointerUp?.(event);
        if (!reorderable) return;
        drag.pointerUp({ x: event.clientX, y: event.clientY });
        syncDrop();
      }}
      onPointerCancel={(event) => {
        rest.onPointerCancel?.(event);
        if (!reorderable) return;
        drag.pointerCancel();
        syncDrop();
      }}
    >
      {visible.map((item, index) => {
        const disabled = item.disabled === true;
        const isSelected = selectable && value === item.id;
        const itemContent = (
          <>
            {ordered ? (
              <span className="fkc-list-group__number" aria-hidden="true">
                {index + 1}.
              </span>
            ) : null}
            {item.icon != null ? (
              <span {...icon} aria-hidden="true">
                {item.icon}
              </span>
            ) : null}
            <span {...content}>
              <span {...title}>{item.title}</span>
              {item.description ? (
                <span {...description}>{item.description}</span>
              ) : null}
            </span>
            {item.trailing != null ? (
              <span {...trailing}>{item.trailing}</span>
            ) : null}
          </>
        );

        let control: ReactNode;
        if (item.href) {
          const handleClick = disabled
            ? (event: MouseEvent<HTMLAnchorElement>) => event.preventDefault()
            : undefined;
          control = (
            <SafeLink
              href={item.href}
              className={link.className}
              style={link.style}
              ref={registerRef(item.id)}
              aria-disabled={disabled ? 'true' : undefined}
              tabIndex={disabled ? -1 : undefined}
              onClick={handleClick}
              onKeyDown={(event) => handleKeyDown(event, item)}
            >
              {itemContent}
            </SafeLink>
          );
        } else if (onSelect) {
          control = (
            <button
              type="button"
              className={itemButton.className}
              style={itemButton.style}
              ref={registerRef(item.id)}
              disabled={disabled}
              aria-disabled={disabled ? 'true' : undefined}
              onClick={() => handleClick(item.id)}
              onKeyDown={(event) => handleKeyDown(event, item)}
              onKeyUp={handleKeyUp}
            >
              {itemContent}
            </button>
          );
        } else {
          control = (
            <span
              className={text.className}
              style={text.style}
              ref={registerRef(item.id)}
              tabIndex={reorderable && !disabled ? 0 : undefined}
              onKeyDown={reorderable ? (event) => handleKeyDown(event, item) : undefined}
            >
              {itemContent}
            </span>
          );
        }

        return (
          <li
            key={item.id}
            {...itemPart}
            aria-current={isSelected ? 'true' : undefined}
            aria-disabled={disabled ? 'true' : undefined}
            data-fkc-selected={isSelected ? '' : undefined}
            data-fkc-disabled={disabled ? '' : undefined}
            data-fkc-drop={drop?.id === item.id ? drop.edge : undefined}
          >
            {reorderable ? (
              <span
                className="fkc-list-group__grip"
                aria-hidden="true"
                onPointerDown={(event) => beginDrag(event, item.id)}
              >
                <Icon name="grip" size="sm" />
              </span>
            ) : null}
            {control}
          </li>
        );
      })}
    </Tag>
  );

  return (
    <>
      {toolbar}
      {withTooltip(list, tooltip)}
      {reorderable ? (
        <span className="fkc-visually-hidden" role="status" aria-live="polite" aria-atomic="true">
          {announcement}
        </span>
      ) : null}
    </>
  );
});

ListGroup.displayName = 'ListGroup';
