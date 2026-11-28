'use client';

import {
  forwardRef,
  useCallback,
  useRef,
  type HTMLAttributes,
  type ReactNode
} from 'react';
import { colorStyle, useContrastWarning } from './color-props';
import { useForgeKC } from './context';
import { icons, messagesFor, type IconName } from '@forgekc/core';
import { Icon } from './Icon';
import {
  useDefaults,
  useParts,
  withTooltip,
  type PartsProps
} from './shared/contract';

export type TimelineTone = 'neutral' | 'success' | 'warning' | 'danger';
export type TimelineAlign = 'start' | 'alternate';
export type TimelinePart =
  | 'item'
  | 'marker'
  | 'connector'
  | 'content'
  | 'time'
  | 'title'
  | 'description';
type TimelinePartsProps = PartsProps<TimelinePart>;

export interface TimelineItem {
  /** Stable id of the event. */
  id: string;
  /** Visible event title. */
  title: string;
  /** Displayed time; rendered as a date when it parses as one. */
  time?: string;
  /** Supporting text shown under the title. */
  description?: string;
  /** Decorative content inside the marker: a node or the name of a core Icon. */
  icon?: ReactNode | IconName | (string & {});
  /** Semantic emphasis of the event, never the only information. */
  tone?: TimelineTone;
}

export interface TimelineProps
  extends Omit<HTMLAttributes<HTMLOListElement>, 'children'>,
    TimelinePartsProps {
  /** Ordered events of the timeline. */
  items: TimelineItem[];
  /** Accessible name of the list. */
  label?: string;
  /** Places every marker on the start side or alternates the sides on wide containers. */
  align?: TimelineAlign;
  /** Renders the items newest first without changing the data. */
  reverse?: boolean;
  /** Overrides for the built-in texts. */
  texts?: { label?: string };
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('timeline');

const datetimeOf = (time: string | undefined): string | undefined => {
  if (!time) return undefined;
  return Number.isNaN(Date.parse(time)) ? undefined : time;
};

export const Timeline = forwardRef<HTMLOListElement, TimelineProps>(function Timeline(
  inputProps,
  ref
) {
  const props = useDefaults('Timeline', inputProps);
  const part = useParts<TimelinePart>('timeline', props);
  const {
    items,
    label,
    align = 'start',
    reverse = false,
    texts,
    color,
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
  const rootRef = useRef<HTMLOListElement | null>(null);
  const setRootRef = useCallback(
    (node: HTMLOListElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );
  useContrastWarning('Timeline', rootRef, color, undefined);
  const textLabel = label ?? texts?.label ?? ctxTexts?.['timeline.label'] ?? DEFAULT_TEXTS.label;
  const ordered = reverse ? items.slice().reverse() : items;
  const root = part('root', { style: colorStyle('timeline', color, undefined) });
  const itemPart = part('item');
  const marker = part('marker');
  const connector = part('connector');
  const content = part('content');
  const time = part('time');
  const title = part('title');
  const description = part('description');

  return withTooltip(
    <ol
      {...rest}
      ref={setRootRef}
      className={root.className}
      style={root.style}
      aria-label={
        (rest as { 'aria-labelledby'?: string })['aria-labelledby']
          ? undefined
          : ((rest as { 'aria-label'?: string })['aria-label'] ?? textLabel)
      }
      data-fkc-align={align}
      data-fkc-reverse={reverse ? '' : undefined}
    >
      {ordered.map((item, index) => {
        const tone = item.tone ?? 'neutral';
        const datetime = datetimeOf(item.time);
        const isLast = index === ordered.length - 1;

        return (
          <li key={item.id} {...itemPart} data-fkc-tone={tone}>
            <span {...marker} aria-hidden="true">
              {typeof item.icon === 'string' && item.icon in icons ? (
                <Icon name={item.icon} size="sm" />
              ) : (
                item.icon ?? null
              )}
            </span>
            {isLast ? null : <span {...connector} aria-hidden="true" />}
            <span {...content}>
              {item.time ? (
                <time {...time} dateTime={datetime}>
                  {item.time}
                </time>
              ) : null}
              <span {...title}>{item.title}</span>
              {item.description ? (
                <span {...description}>{item.description}</span>
              ) : null}
            </span>
          </li>
        );
      })}
    </ol>,
    tooltip
  );
});

Timeline.displayName = 'Timeline';
