'use client';

import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode
} from 'react';
import { Icon } from './Icon';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, type PartsProps } from './shared/contract';

export interface AccordionItem {
  id: string;
  title: ReactNode;
  content: ReactNode;
  disabled?: boolean;
}

/** Real parts of the component, from the `fkc-accordion__*` classes it renders. */
export type AccordionPart =
  | 'item'
  | 'heading'
  | 'trigger'
  | 'title'
  | 'icon'
  | 'panel'
  | 'content';
type AccordionPartsProps = PartsProps<AccordionPart>;

/** Any HTML props not listed below land on the root element. */
export interface AccordionProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'onChange' | 'defaultValue'>,
    AccordionPartsProps {
  /** Panels: `{ id, title, content, disabled? }`. */
  items: AccordionItem[];
  /** `single` keeps one panel open; `multiple` allows several. */
  type?: 'single' | 'multiple';
  /** single mode: the open item can close itself (default keeps one open). */
  collapsible?: boolean;
  /** Ids of the panels open initially (uncontrolled). */
  defaultValue?: string | string[];
  /** Ids of the open panels (controlled); pair with `onChange`. */
  value?: string[];
  /** Called with the ids of the open panels. */
  onChange?: (open: string[]) => void;
  /** Heading level that wraps each trigger button (1..6). */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** Accessible name of the accordion region. */
  label?: string;
  /** Text color, feeding `--fkc-accordion-fg`. */
  color?: string;
  /** Surface color, feeding `--fkc-accordion-bg`. */
  background?: string;
  /** Per-part class names: root, item, heading, trigger, title, icon, panel and content. */
  classNames?: Partial<Record<AccordionPart | 'root', string>>;
  /** Per-part inline styles; `root` targets the root element. */
  styles?: Partial<Record<AccordionPart | 'root', CSSProperties>>;
  /** Drops the fkc-* classes (data-* and ARIA stay). */
  unstyled?: boolean;
}

const toIds = (value: string | string[] | undefined): string[] =>
  value === undefined ? [] : Array.isArray(value) ? value : [value];

const toDomIdPart = (value: string): string => {
  const normalised = value.trim().replace(/[^A-Za-z0-9_-]+/g, '-');
  return normalised || 'item';
};

/** APG accordion (spec/components/Accordion.md): button inside a heading. */
export function Accordion(inputProps: AccordionProps) {
  const props = useDefaults('Accordion', inputProps);
  const part = useParts<AccordionPart>('accordion', props);
  const {
    items,
    type = 'single',
    collapsible = false,
    defaultValue,
    value,
    onChange,
    headingLevel = 3,
    label,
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
  const rootRef = useRef<HTMLDivElement>(null);
  useContrastWarning('Accordion', rootRef, color, background);
  const reactId = useId();
  const rootId = `fkc-accordion-${toDomIdPart(reactId)}`;
  const [uncontrolled, setUncontrolled] = useState<string[]>(() => toIds(defaultValue));
  const current = value ?? uncontrolled;
  const present = new Set(items.map((item) => item.id));
  const known = current.filter((id) => present.has(id));
  const open = type === 'single' ? known.slice(0, 1) : known;

  const itemKey = items.map((item) => item.id).join('\u0000');
  const previousItemKey = useRef(itemKey);

  // Keep state in step with the item list: an id that no item owns is dropped and reported.
  useEffect(() => {
    if (previousItemKey.current === itemKey) return;
    previousItemKey.current = itemKey;
    const ids = new Set(items.map((item) => item.id));
    const next = current.filter((id) => ids.has(id));
    if (next.length === current.length) return;
    if (value === undefined) setUncontrolled(next);
    onChange?.(next);
  }, [itemKey, items, value, current, onChange]);

  const setOpen = (next: string[]) => {
    if (value === undefined) setUncontrolled(next);
    onChange?.(next);
  };

  const toggle = (id: string) => {
    const isOpen = open.includes(id);
    if (type === 'single') {
      if (isOpen) {
        if (collapsible) setOpen([]);
        return; // not collapsible: stays open (spec rule 2)
      }
      setOpen([id]);
      return;
    }
    setOpen(isOpen ? open.filter((openId) => openId !== id) : [...open, id]);
  };

  const Heading = `h${headingLevel}` as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';

  return (
    <div
      {...rest}
      {...part('root', { style: colorStyle('accordion', color, background) })}
      ref={rootRef}
      data-fkc-type={type}
      role="group"
      aria-label={label}
    >
      {items.map((item, index) => {
        const isOpen = open.includes(item.id);
        const itemPart = toDomIdPart(item.id);
        const panelId = `${rootId}-panel-${index}-${itemPart}`;
        const triggerId = `${rootId}-trigger-${index}-${itemPart}`;
        return (
          <div
            key={`${index}-${item.id}`}
            {...part('item')}
            data-fkc-open={isOpen ? '' : undefined}
          >
            <Heading {...part('heading')}>
              <button
                type="button"
                id={triggerId}
                {...part('trigger')}
                aria-expanded={isOpen}
                aria-controls={panelId}
                disabled={item.disabled}
                onClick={() => toggle(item.id)}
              >
                <span {...part('title')}>{item.title}</span>
                <span {...part('icon')} aria-hidden="true">
                  <Icon name="chevron-down" size="sm" />
                </span>
              </button>
            </Heading>
            <div
              {...part('panel')}
              id={panelId}
              role="region"
              aria-labelledby={triggerId}
              hidden={isOpen ? undefined : true}
            >
              <div {...part('content')}>{item.content}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

Accordion.displayName = 'Accordion';
