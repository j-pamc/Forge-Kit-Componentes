'use client';

import { forwardRef, type ButtonHTMLAttributes, type MouseEvent } from 'react';
import { messagesFor } from '@forgekc/core';
import { useForgeKC } from './context';
import { Icon } from './Icon';
import {
  useDefaults,
  useParts,
  withTooltip,
  type PartsProps
} from './shared/contract';
import { colorStyle } from './color-props';

export type CloseButtonSize = 'sm' | 'md' | 'lg';
export type CloseButtonPart = 'icon';
type CloseButtonPartsProps = PartsProps<CloseButtonPart>;

export interface CloseButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'onClick' | 'type'>,
    CloseButtonPartsProps {
  /** Called when the button is activated. */
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
  /** Accessible name of the button; defaults to the registry text. */
  label?: string;
  /** Control size token. */
  size?: CloseButtonSize;
  /** Disables the button. */
  disabled?: boolean;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('closeButton');

export const CloseButton = forwardRef<HTMLButtonElement, CloseButtonProps>(function CloseButton(
  inputProps,
  ref
) {
  const props = useDefaults('CloseButton', inputProps);
  const part = useParts<CloseButtonPart>('close-button', props);
  const {
    onClick,
    label,
    size = 'md',
    disabled = false,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip,
    color: _color,
    background: _background,
    ...rest
  } = props;
  const { texts: ctxTexts } = useForgeKC();
  const name =
    label ||
    (rest['aria-label'] as string | undefined) ||
    ctxTexts?.['closeButton.close'] ||
    ctxTexts?.['dialog.close'] ||
    DEFAULT_TEXTS.close;
  const root = part('root', { style: colorStyle('close-button', props.color, props.background) });
  const icon = part('icon');

  return withTooltip(
    <button
      {...rest}
      ref={ref}
      type="button"
      className={root.className}
      style={root.style}
      data-fkc-size={size}
      aria-label={name}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon name="x" size={size} className={icon.className} />
    </button>,
    tooltip
  );
});

CloseButton.displayName = 'CloseButton';
