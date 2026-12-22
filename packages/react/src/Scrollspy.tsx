'use client';

import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type MouseEvent
} from 'react';
import { useForgeKC } from './context';
import { messagesFor } from '@forgekc/core';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import { colorStyle } from './color-props';

export type ScrollspyPart = 'title' | 'toggle' | 'toggle-label' | 'chevron' | 'list' | 'item' | 'link';
type ScrollspyPartsProps = PartsProps<ScrollspyPart>;

export interface ScrollspyItem {
  /** Id of the section element this link points to. */
  id: string;
  /** Visible text of the link. */
  label: string;
  /** Nesting level; levels 2 and 3 are indented progressively. */
  level?: 1 | 2 | 3;
}

export interface ScrollspyProps
  extends Omit<HTMLAttributes<HTMLElement>, 'onChange'>,
    ScrollspyPartsProps {
  /** Sections to link to, in document order. */
  items: ScrollspyItem[];
  /** Accessible name of the navigation landmark. */
  label?: string;
  /** Visible heading above the list; defaults to the `scrollspy.title` text. Pass '' to hide it. */
  title?: string;
  /** Distance in pixels from the top that counts as in view. */
  offset?: number;
  /** Called with the id of the section that becomes active. */
  onActiveChange?: (id: string) => void;
  /** CSS selector of the scrolling container; the window by default. */
  container?: string;
  /** Pin the index to the top of its scroll container. */
  sticky?: boolean;
  /** Turn the heading into a disclosure when the container is narrow. */
  collapsible?: boolean;
  /** With `collapsible`, start open on narrow containers (default false: only the toggle shows). */
  defaultExpanded?: boolean;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('scrollspy');

export const Scrollspy = forwardRef<HTMLElement, ScrollspyProps>(function Scrollspy(
  inputProps,
  ref
) {
  const props = useDefaults('Scrollspy', inputProps);
  const part = useParts<ScrollspyPart>('scrollspy', props);
  const {
    items,
    label,
    title,
    offset = 80,
    onActiveChange,
    container,
    sticky = false,
    collapsible = false,
    defaultExpanded = false,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip: _tooltip,
    color: _color,
    ...rest
  } = props;
  const { texts: ctxTexts } = useForgeKC();
  const root = part('root', { style: colorStyle('scrollspy', props.color, undefined) });
  const [active, setActive] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(defaultExpanded);
  const listId = useId();
  const activeRef = useRef<string | null>(null);
  const onActiveChangeRef = useRef(onActiveChange);

  useEffect(() => {
    onActiveChangeRef.current = onActiveChange;
  }, [onActiveChange]);

  const textOf = (key: keyof typeof DEFAULT_TEXTS) =>
    ctxTexts?.[`scrollspy.${key}`] ?? DEFAULT_TEXTS[key];

  const heading = title ?? textOf('title');
  const toggleLabel = heading || textOf('label');

  const activate = useCallback((id: string) => {
    if (activeRef.current === id) return;
    activeRef.current = id;
    setActive(id);
    onActiveChangeRef.current?.(id);
  }, []);

  const itemsRef = useRef(items);
  itemsRef.current = items;
  const itemKey = items.map((item) => item.id).join('|');

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    const panels = itemsRef.current
      .map((item) => document.getElementById(item.id))
      .filter((element): element is HTMLElement => element !== null);
    if (panels.length === 0) return;

    let root: HTMLElement | null = null;
    if (container) {
      try {
        root = document.querySelector<HTMLElement>(container);
      } catch {
        // An invalid selector must not crash the whole page: fall back to the window.
        root = null;
      }
    }
    const scrollTarget: EventTarget = root ?? window;
    const safeOffset = Math.max(0, offset);

    const updateFromScroll = () => {
      const origin = root ? root.getBoundingClientRect().top : 0;
      let candidate = panels[0]!.id;
      for (const panel of panels) {
        const top = panel.getBoundingClientRect().top - origin;
        if (top - safeOffset <= 0) candidate = panel.id;
      }
      activate(candidate);
    };

    let observer: IntersectionObserver | undefined;
    if (typeof IntersectionObserver !== 'undefined') {
      // A callback only lists the sections whose visibility changed, so keep the state of every
      // section and pick the first visible one in document order, not the first that changed.
      const visible = new Set<Element>();
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) visible.add(entry.target);
            else visible.delete(entry.target);
          }
          // The current section is the last visible one whose top has reached the reading line; before
          // any has, the first visible one. A section whose tail still shows above does not win.
          const shown = panels.filter((panel) => visible.has(panel));
          const reached = shown.filter((panel) => panel.getBoundingClientRect().top <= safeOffset + 8);
          const current = reached[reached.length - 1] ?? shown[0];
          if (current) activate(current.id);
        },
        { root: root ?? null, rootMargin: `-${safeOffset}px 0px 0px 0px`, threshold: 0 }
      );
      for (const panel of panels) observer.observe(panel);
    } else {
      scrollTarget.addEventListener('scroll', updateFromScroll, { passive: true });
      scrollTarget.addEventListener('resize', updateFromScroll);
    }

    return () => {
      observer?.disconnect();
      scrollTarget.removeEventListener('scroll', updateFromScroll);
      scrollTarget.removeEventListener('resize', updateFromScroll);
    };
  }, [activate, container, itemKey, offset]);

  const handleClick = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    activate(id);
    if (typeof document === 'undefined') return;

    const target = document.getElementById(id);
    if (!target) return;

    event.preventDefault();
    if (typeof window !== 'undefined') {
      const hash = `#${id}`;
      // Keep the deep link without triggering the browser's instant jump.
      if (window.location.hash !== hash) window.history.pushState(null, '', hash);
    }
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');

    const reduceMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    target.scrollIntoView?.({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    target.focus({ preventScroll: true });
  };

  return (
    <nav
      {...rest}
      ref={ref}
      className={root.className}
      style={root.style}
      aria-label={label ?? textOf('label')}
      data-fkc-sticky={sticky ? '' : undefined}
      data-fkc-collapsible={collapsible ? '' : undefined}
      data-fkc-expanded={collapsible && expanded ? '' : undefined}
    >
      {heading ? <p className={part('title').className} style={part('title').style}>{heading}</p> : null}
      {collapsible ? (
        <button
          type="button"
          className={part('toggle').className}
          style={part('toggle').style}
          aria-expanded={expanded}
          aria-controls={listId}
          onClick={() => setExpanded((value) => !value)}
        >
          <span className={part('toggle-label').className}>{toggleLabel}</span>
          <span className={part('chevron').className} aria-hidden="true">
            ▾
          </span>
        </button>
      ) : null}
      <ol id={listId} className={part('list').className} style={part('list').style}>
        {items.map((item) => {
          const level = item.level ?? 1;
          const current = active === item.id;
          return (
            <li
              key={item.id}
              className={part('item').className}
              style={part('item').style}
              data-fkc-level={level}
            >
              <a
                className={part('link').className}
                style={part('link').style}
                href={`#${item.id}`}
                aria-current={current ? 'location' : undefined}
                data-fkc-active={current ? '' : undefined}
                onClick={(event) => handleClick(event, item.id)}
              >
                {item.label}
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
});

Scrollspy.displayName = 'Scrollspy';
