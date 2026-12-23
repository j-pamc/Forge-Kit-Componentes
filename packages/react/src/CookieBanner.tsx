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
import { useForgeKC } from './context';
import { useHydrating } from './shared/hydration';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import { Button } from './Button';
import { Switch } from './Switch';
import { messagesFor } from '@forgekc/core';

export interface CookieBannerCategory {
  /** Stable id returned in the accepted list. */
  id: string;
  /** Visible category name. */
  label: string;
  /** Supporting text shown under the category name. */
  description?: string;
  /** Always accepted, checked and disabled in the customise view. */
  required?: boolean;
}

export type CookieBannerPart =
  | 'content'
  | 'title'
  | 'description'
  | 'actions'
  | 'action'
  | 'categories'
  | 'legend'
  | 'category'
  | 'field'
  | 'label'
  | 'text';
type CookieBannerPartsProps = PartsProps<CookieBannerPart>;

export interface CookieBannerProps
  extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'title'>,
    CookieBannerPartsProps {
  /** Categories offered in the customise view. */
  categories: CookieBannerCategory[];
  /** Called with the accepted category ids after a choice, and on mount when a returning visitor already chose. */
  onConsent: (accepted: string[]) => void;
  /** localStorage key that remembers the answer (default `fkc-consent`). */
  storageKey?: string;
  /** Heading shown in the banner and used as its accessible name. */
  title?: string;
  /** Supporting text shown under the title. */
  description?: string;
  /** Banner placement on the viewport, bottom by default. */
  position?: 'bottom' | 'top';
  /** Overrides for the visible action texts. */
  texts?: { acceptAll?: string; rejectAll?: string; customize?: string; save?: string };
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('cookieBanner');

const STORAGE_DEFAULT = 'fkc-consent';

type ActionTextKey = 'acceptAll' | 'rejectAll' | 'customize' | 'save';

/** What is stored: the accepted ids and every id the visitor was asked about, so a new category is asked again. */
interface Answer {
  accepted: string[];
  asked: string[];
}

const isIdList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((id) => typeof id === 'string');

/** Reads the stored answer; a truncated, empty or foreign value is not an answer. Safe during SSR. */
const readAnswer = (storageKey: string): Answer | null => {
  if (typeof window === 'undefined') return null;
  try {
    const stored = JSON.parse(window.localStorage.getItem(storageKey) ?? 'null') as Partial<Answer> | null;
    return stored && isIdList(stored.accepted) && isIdList(stored.asked)
      ? { accepted: stored.accepted, asked: stored.asked }
      : null;
  } catch {
    return null;
  }
};

export const CookieBanner = forwardRef<HTMLDivElement, CookieBannerProps>(function CookieBanner(
  inputProps,
  ref
) {
  const props = useDefaults('CookieBanner', inputProps);
  const part = useParts<CookieBannerPart>('cookie-banner', props);
  const {
    categories,
    onConsent,
    storageKey = STORAGE_DEFAULT,
    title,
    description,
    position = 'bottom',
    texts,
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
  const rootRef = useRef<HTMLDivElement>(null);
  useContrastWarning('CookieBanner', rootRef, color, background);
  const setRootRef = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );
  // A returning visitor never sees the banner flash on a client mount. The server has no
  // storage, so SSR renders the banner and hydration keeps it until the effect below reads storage.
  const hydrating = useHydrating();
  const [answer, setAnswer] = useState(() => (hydrating ? null : readAnswer(storageKey)));
  // A category added after the answer needs its own: the banner comes back with the earlier choices ticked.
  const answered =
    answer !== null && categories.every((category) => category.required || answer.asked.includes(category.id));
  const [customizing, setCustomizing] = useState(false);
  const [optional, setOptional] = useState<Record<string, boolean>>({});
  const latest = useRef({ categories, onConsent });
  latest.current = { categories, onConsent };
  /** The key whose answer the app already has: one report per key, in StrictMode too. */
  const reportedKey = useRef<string | null>(null);

  // A different storage key is a different question: read it again, and tell the app what was chosen before.
  useEffect(() => {
    const stored = readAnswer(storageKey);
    setAnswer(stored);
    if (!stored) return;
    setOptional(Object.fromEntries(stored.accepted.map((id) => [id, true])));
    if (reportedKey.current === storageKey) return;
    reportedKey.current = storageKey;
    latest.current.onConsent?.(
      latest.current.categories
        .filter((category) => category.required || stored.accepted.includes(category.id))
        .map((category) => category.id)
    );
  }, [storageKey]);

  // Ticks of categories that no longer exist must not come back when an id is added again.
  useEffect(() => {
    setOptional((current) => {
      const ids = new Set(categories.map((category) => category.id));
      const kept = Object.keys(current).filter((id) => ids.has(id));
      return kept.length === Object.keys(current).length
        ? current
        : Object.fromEntries(kept.map((id) => [id, current[id]!]));
    });
  }, [categories]);

  const categoriesId = useId();

  const textOf = (key: keyof typeof DEFAULT_TEXTS) =>
    ctxTexts?.[`cookieBanner.${key}`] ?? DEFAULT_TEXTS[key];
  const actionText = (key: ActionTextKey) => texts?.[key] ?? textOf(key);

  const persist = (accepted: string[]) => {
    const next: Answer = { accepted, asked: categories.map((category) => category.id) };
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      /* storage unavailable — the answer only lasts for this mount */
    }
    setAnswer(next);
    reportedKey.current = storageKey;
    onConsent?.(accepted);
  };

  const acceptAll = () => persist(categories.map((category) => category.id));
  const rejectAll = () =>
    persist(categories.filter((category) => category.required).map((category) => category.id));
  const saveChoices = () =>
    persist(
      categories
        .filter((category) => category.required || optional[category.id])
        .map((category) => category.id)
    );

  if (answered) return null;

  const titleText = title ?? textOf('title');
  const descriptionText = description ?? textOf('description');

  return (
    <div
      {...rest}
      {...part('root', { style: colorStyle('cookie-banner', color, background) })}
      ref={setRootRef}
      role="region"
      aria-label={rest['aria-label'] ?? titleText}
      data-fkc-position={position}
    >
      <div className={part('content').className}>
        <p className={part('title').className}>{titleText}</p>
        {descriptionText ? (
          <p className={part('description').className}>{descriptionText}</p>
        ) : null}
      </div>
      {customizing ? (
        <fieldset id={categoriesId} className={part('categories').className}>
          <legend className={part('legend').className}>{textOf('categories')}</legend>
          {categories.map((category) => (
            <div className={part('category').className} key={category.id}>
              <Switch
                checked={Boolean(category.required || optional[category.id])}
                disabled={category.required}
                label={category.label}
                hint={category.description}
                size="sm"
                onChange={(checked) =>
                  setOptional((current) => ({ ...current, [category.id]: checked }))
                }
              />
            </div>
          ))}
        </fieldset>
      ) : null}
      <div className={part('actions').className}>
        <Button
          variant="secondary"
          className={part('action').className}
          onClick={acceptAll}
        >
          {actionText('acceptAll')}
        </Button>
        <Button
          variant="secondary"
          className={part('action').className}
          onClick={rejectAll}
        >
          {actionText('rejectAll')}
        </Button>
        <Button
          variant="secondary"
          className={part('action').className}
          aria-expanded={customizing}
          aria-controls={customizing ? categoriesId : undefined}
          onClick={() => setCustomizing((current) => !current)}
        >
          {actionText('customize')}
        </Button>
        {customizing ? (
          <Button
            variant="secondary"
            className={part('action').className}
            onClick={saveChoices}
          >
            {actionText('save')}
          </Button>
        ) : null}
      </div>
    </div>
  );
});

CookieBanner.displayName = 'CookieBanner';
