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
  type ReactNode
} from 'react';
import { useForgeKC } from './context';
import { CloseButton } from './CloseButton';
import { Icon } from './Icon';
import { messagesFor } from '@forgekc/core';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

export type ChipVariant = 'filled' | 'outlined';
export type ChipSize = 'sm' | 'md';
export type ChipPart = 'toggle' | 'icon' | 'check' | 'label' | 'remove';
type ChipPartsProps = PartsProps<ChipPart>;

/**
 * Use Chip for an interactive label: a filter to toggle, a value to remove, or a choice to click.
 * Use Badge for a static status or count.
 *
 * `className`, `style`, `classNames`, `styles` and `unstyled` follow the customization contract
 *: the root receives `className`/`style`, each part accepts `classNames.<part>`
 * and `styles.<part>`, and every other DOM prop lands on the root element.
 */
export interface ChipProps
  extends Omit<HTMLAttributes<HTMLElement>, 'children'>,
    ChipPartsProps {
  /** Visible text of the chip, also used in the remove button name. */
  label: string;
  /** Controlled selected state; turns the chip into a toggle button. */
  selected?: boolean;
  /** Initial selected state when the chip is uncontrolled. */
  defaultSelected?: boolean;
  /** Called with the next selected state when the chip is toggled. */
  onSelectedChange?: (selected: boolean) => void;
  /** Shows a separate remove button and handles Backspace/Delete. */
  onRemove?: () => void;
  /** Visual style of the chip surface. */
  variant?: ChipVariant;
  /** Height and text size token. */
  size?: ChipSize;
  /** Decorative content shown before the label. */
  icon?: ReactNode;
  /** Disables the toggle and remove controls. */
  disabled?: boolean;
  /** Overrides for the visible and announced texts. */
  texts?: { remove?: string };
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('chip');

export const Chip = forwardRef<HTMLElement, ChipProps>(function Chip(inputProps, ref) {
  const props = useDefaults('Chip', inputProps);
  const part = useParts<ChipPart>('chip', props);
  const {
    label,
    selected,
    defaultSelected = false,
    onSelectedChange,
    onRemove,
    variant = 'outlined',
    size = 'md',
    icon,
    disabled = false,
    texts,
    color,
    background,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip,
    onClick,
    onKeyDown,
    ...rest
  } = props;
  const { texts: ctxTexts } = useForgeKC();
  const rootRef = useRef<HTMLElement | null>(null);
  const removeRef = useRef<HTMLButtonElement>(null);
  const [innerSelected, setInnerSelected] = useState(defaultSelected);
  // Selection support follows the props: a static chip becomes a toggle when the
  // consumer starts passing selected/defaultSelected/onSelectedChange.
  const isSelectable =
    selected !== undefined || defaultSelected || onSelectedChange !== undefined;
  const wasSelectable = useRef(isSelectable);

  // A controlled chip keeps its last reported value when it becomes uncontrolled.
  useEffect(() => {
    if (selected !== undefined) setInnerSelected(selected);
  }, [selected]);

  useEffect(() => {
    if (!wasSelectable.current && isSelectable) {
      setInnerSelected(selected ?? defaultSelected);
    }
    wasSelectable.current = isSelectable;
  }, [isSelectable, selected, defaultSelected]);

  const isSelected = selected ?? innerSelected;
  const removeText = texts?.remove ?? ctxTexts?.['chip.remove'] ?? DEFAULT_TEXTS.remove;
  useContrastWarning('Chip', rootRef, color, background);

  const setRootRef = useCallback(
    (node: HTMLElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );

  const toggle = () => {
    const next = !isSelected;
    if (selected === undefined) setInnerSelected(next);
    onSelectedChange?.(next);
  };

  const handleClick = (event: MouseEvent<HTMLElement>) => {
    onClick?.(event);
    if (!isSelectable || disabled) return;
    toggle();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || disabled) return;

    // The remove control keeps the keyboard handling of a native button.
    const target = event.target as HTMLElement;
    const removeButton = removeRef.current;
    if (removeButton && (target === removeButton || removeButton.contains(target))) return;

    const key = event.key;
    if (isSelectable && (key === 'Enter' || key === ' ' || key === 'Spacebar')) {
      // Prevent the native click that follows so the toggle runs once.
      event.preventDefault();
      toggle();
      return;
    }

    if (onRemove && (key === 'Backspace' || key === 'Delete')) {
      event.preventDefault();
      onRemove();
    }
  };

  const handleRemove = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (disabled) return;
    onRemove?.();
  };

  const root = part('root', { style: colorStyle('chip', color, background) });
  const togglePart = part('toggle');
  const iconPart = part('icon');
  const checkPart = part('check');
  const labelPart = part('label');
  const removePart = part('remove');

  const rootProps = {
    ...rest,
    ref: setRootRef,
    className: root.className,
    style: root.style,
    'data-fkc-selected': isSelected ? 'true' : 'false',
    'data-fkc-variant': variant,
    'data-fkc-size': size,
    'data-fkc-disabled': disabled ? 'true' : undefined,
    onClick: handleClick,
    onKeyDown: handleKeyDown
  };

  const content = (
    <>
      {icon ? (
        <span className={iconPart.className} style={iconPart.style} aria-hidden="true">
          {icon}
        </span>
      ) : null}
      {isSelected ? (
        <span className={checkPart.className} style={checkPart.style} aria-hidden="true">
          <Icon name="check" size="sm" />
        </span>
      ) : null}
      <span className={labelPart.className} style={labelPart.style} title={label}>
        {label}
      </span>
    </>
  );

  // The remove control is a sibling of the toggle: a button inside a button is invalid.
  const remove = onRemove ? (
    <CloseButton
      ref={removeRef}
      className={removePart.className}
      style={removePart.style}
      size="sm"
      label={`${removeText} ${label}`}
      aria-disabled={disabled || undefined}
      disabled={disabled}
      unstyled={_unstyled}
      onClick={handleRemove}
    />
  ) : null;

  if (isSelectable) {
    return withTooltip(
      <span {...rootProps}>
        <button
          type="button"
          className={togglePart.className}
          style={togglePart.style}
          aria-pressed={isSelected}
          aria-disabled={disabled || undefined}
          disabled={disabled}
        >
          {content}
        </button>
        {remove}
      </span>,
      tooltip
    );
  }

  return withTooltip(
    <span {...rootProps}>
      {content}
      {remove}
    </span>,
    tooltip
  );
});

Chip.displayName = 'Chip';
