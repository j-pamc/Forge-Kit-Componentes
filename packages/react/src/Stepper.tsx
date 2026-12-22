'use client';

import {
  forwardRef,
  useCallback,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent
} from 'react';
import { colorStyle, useContrastWarning } from './color-props';
import { useForgeKC } from './context';
import { Icon } from './Icon';
import { messagesFor } from '@forgekc/core';
import {
  useDefaults,
  useParts,
  withTooltip,
  type PartsProps
} from './shared/contract';

export type StepperOrientation = 'horizontal' | 'vertical';
export type StepperSize = 'sm' | 'md' | 'lg';
export type StepperPart =
  | 'list'
  | 'item'
  | 'button'
  | 'marker'
  | 'connector'
  | 'content'
  | 'label'
  | 'description'
  | 'optional'
  | 'error'
  | 'sr';
type StepperPartsProps = PartsProps<StepperPart>;

export interface StepperStep {
  /** Stable id used by current, defaultCurrent and onChange. */
  id: string;
  /** Visible step name. */
  label: string;
  /** Supporting text shown under the label. */
  description?: string;
  /** Shows the Optional text and marks the step as not required. */
  optional?: boolean;
  /** Shows the error mark and places the item in the error state. */
  error?: boolean;
}

export interface StepperProps
  extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'onChange'>,
    StepperPartsProps {
  /** Ordered steps of the process. */
  steps: StepperStep[];
  /** Controlled id of the current step. */
  current?: string;
  /** Initial current step id when the component is uncontrolled. */
  defaultCurrent?: string;
  /** Called with the step id when a reachable step is activated. */
  onChange?: (id: string) => void;
  /** Layout direction, horizontal by default. */
  orientation?: StepperOrientation;
  /** Makes completed and current steps activatable. */
  clickable?: boolean;
  /** Marker and text size token. */
  size?: StepperSize;
  /** Accessible name of the navigation landmark. */
  label?: string;
  /** Overrides for the visible texts. */
  texts?: {
    label?: string;
    optional?: string;
    error?: string;
    completed?: string;
  };
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('stepper');

type StepperState = 'complete' | 'current' | 'upcoming' | 'error';

const stateOf = (step: StepperStep, index: number, currentIndex: number): StepperState => {
  if (step.error) return 'error';
  if (currentIndex >= 0 && index < currentIndex) return 'complete';
  if (index === currentIndex) return 'current';
  return 'upcoming';
};

const isRtl = (node: HTMLElement) => {
  const owner = node.ownerDocument;
  const closest = node.closest('[dir]');
  const dir =
    closest?.getAttribute('dir') ??
    owner?.documentElement?.getAttribute('dir') ??
    owner?.body?.getAttribute('dir');
  return dir === 'rtl';
};

export const Stepper = forwardRef<HTMLElement, StepperProps>(function Stepper(inputProps, ref) {
  const props = useDefaults('Stepper', inputProps);
  const part = useParts<StepperPart>('stepper', props);
  const {
    steps,
    current,
    defaultCurrent,
    onChange,
    orientation = 'horizontal',
    clickable = false,
    size = 'md',
    label,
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
  const controlled = current !== undefined;
  const [inner, setInner] = useState(() => defaultCurrent ?? steps[0]?.id ?? '');
  // Uncontrolled and the steps arrived after mount (or the current one was removed): start at the first step.
  const innerValid = steps.some((step) => step.id === inner);
  const requested = controlled ? current : innerValid ? inner : (steps[0]?.id ?? '');
  // A controlled `current` outside the list must not leave the Stepper with no reachable step.
  const value = steps.some((step) => step.id === requested) ? requested : (steps[0]?.id ?? '');
  const currentIndex = steps.findIndex((step) => step.id === value);
  const [focusId, setFocusId] = useState<string | null>(null);
  const buttonRefs = useRef(new Map<string, HTMLButtonElement>());
  const itemRefs = useRef(new Map<string, HTMLLIElement>());

  const textOf = (key: keyof typeof DEFAULT_TEXTS) =>
    texts?.[key] ?? ctxTexts?.[`stepper.${key}`] ?? DEFAULT_TEXTS[key];

  const activate = (id: string) => {
    if (!controlled) setInner(id);
    onChange?.(id);
  };

  const reachableIndices = steps
    .map((_step, index) => index)
    .filter((index) => currentIndex >= 0 && index <= currentIndex);
  const reachableIds = new Set(reachableIndices.map((index) => steps[index]!.id));

  const moveFocus = (fromIndex: number, direction: 1 | -1) => {
    if (reachableIndices.length === 0) return;
    const position = reachableIndices.indexOf(fromIndex);
    if (position < 0) return;
    const next = (position + direction + reachableIndices.length) % reachableIndices.length;
    buttonRefs.current.get(steps[reachableIndices[next]!]!.id)?.focus();
  };

  /** When steps are read-only the list itself carries the roving tab stop and arrows move focus. */
  const handleListKeyDown = (event: KeyboardEvent<HTMLOListElement>) => {
    if (clickable) return;
    const target = event.target as HTMLElement;
    const index = steps.findIndex((step) => step.id === target.closest('li')?.dataset.fkcStepId);
    if (index < 0) return;
    const rtl = isRtl(event.currentTarget);
    const forward = orientation === 'horizontal' ? (rtl ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown';
    const backward = orientation === 'horizontal' ? (rtl ? 'ArrowRight' : 'ArrowLeft') : 'ArrowUp';
    const next = event.key === forward ? index + 1 : event.key === backward ? index - 1 : -1;
    if (next < 0 || next >= steps.length) return;
    const destination = steps[next]!;
    event.preventDefault();
    setFocusId(destination.id);
    itemRefs.current.get(destination.id)?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const key = event.key;
    if (key === 'Enter' || key === ' ' || key === 'Spacebar') {
      event.preventDefault();
      activate(steps[index]!.id);
      return;
    }

    if (orientation === 'horizontal') {
      const rtl = isRtl(event.currentTarget);
      if (key === (rtl ? 'ArrowLeft' : 'ArrowRight')) moveFocus(index, 1);
      else if (key === (rtl ? 'ArrowRight' : 'ArrowLeft')) moveFocus(index, -1);
      return;
    }

    if (key === 'ArrowDown') moveFocus(index, 1);
    else if (key === 'ArrowUp') moveFocus(index, -1);
  };

  const rootRef = useRef<HTMLElement | null>(null);
  const setNavRef = useCallback(
    (node: HTMLElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );
  useContrastWarning('Stepper', rootRef, color, undefined);

  const root = part('root', { style: colorStyle('stepper', color, undefined) });
  const list = part('list');
  const item = part('item');
  const button = part('button');
  const marker = part('marker');
  const connector = part('connector');
  const content = part('content');
  const labelPart = part('label');
  const description = part('description');
  const optional = part('optional');
  const error = part('error');
  const sr = part('sr');

  return withTooltip(
    <nav
      {...rest}
      ref={setNavRef}
      className={root.className}
      style={root.style}
      aria-label={label ?? textOf('label')}
      data-fkc-orientation={orientation}
      data-fkc-size={size}
    >
      <ol {...list} onKeyDown={handleListKeyDown}>
        {steps.map((step, index) => {
          const state = stateOf(step, index, currentIndex);
          const isCurrent = index === currentIndex;
          const markerNode =
            state === 'complete' ? (
              <Icon name="check" size="sm" />
            ) : state === 'error' ? (
              <Icon name="alert-triangle" size="sm" />
            ) : (
              String(index + 1)
            );
          const contentNode = (
            <>
              <span {...marker} aria-hidden="true">
                {markerNode}
              </span>
              {orientation === 'vertical' && index < steps.length - 1 ? (
                <span {...connector} aria-hidden="true" />
              ) : null}
              <span {...content}>
                <span {...labelPart}>{step.label}</span>
                {step.description ? (
                  <span {...description}>{step.description}</span>
                ) : null}
                {step.optional ? (
                  <span {...optional}>{textOf('optional')}</span>
                ) : null}
                {state === 'error' ? (
                  <span {...error}>{textOf('error')}</span>
                ) : null}
                {state === 'complete' ? (
                  <span {...sr}>{textOf('completed')}</span>
                ) : null}
              </span>
            </>
          );

          const canActivate = clickable && reachableIds.has(step.id);

          return (
            <li
              key={step.id}
              ref={(node) => {
                if (node) itemRefs.current.set(step.id, node);
                else itemRefs.current.delete(step.id);
              }}
              {...item}
              data-fkc-state={state}
              data-fkc-step-id={step.id}
              tabIndex={
                !clickable
                  ? focusId
                    ? step.id === focusId
                      ? 0
                      : -1
                    : isCurrent
                      ? 0
                      : -1
                  : undefined
              }
              aria-current={isCurrent ? 'step' : undefined}
            >
              {canActivate ? (
                <button
                  type="button"
                  className={button.className}
                  style={button.style}
                  ref={(node) => {
                    if (node) buttonRefs.current.set(step.id, node);
                    else buttonRefs.current.delete(step.id);
                  }}
                  tabIndex={index === currentIndex ? 0 : -1}
                  onClick={() => activate(step.id)}
                  onKeyDown={(event) => handleKeyDown(event, index)}
                >
                  {contentNode}
                </button>
              ) : (
                <span className={button.className} style={button.style}>
                  {contentNode}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>,
    tooltip
  );
});

Stepper.displayName = 'Stepper';
