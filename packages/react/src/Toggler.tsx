'use client';

import {
  forwardRef,
  useState,
  type ButtonHTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode
} from 'react';
import {
  useDefaults,
  useParts,
  withTooltip,
  type PartsProps
} from './shared/contract';
import { colorStyle } from './color-props';

export type TogglerVariant = 'outline' | 'ghost' | 'filled';
export type TogglerSize = 'sm' | 'md' | 'lg';
export type TogglerPart = 'label';
type TogglerPartsProps = PartsProps<TogglerPart>;

export interface TogglerProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'type' | 'aria-pressed'>,
    TogglerPartsProps {
  /** Controlled pressed state. */
  pressed?: boolean;
  /** Initial pressed state when the component is uncontrolled. */
  defaultPressed?: boolean;
  /** Called with the next pressed state. */
  onPressedChange?: (pressed: boolean) => void;
  /** Visible label or icon inside the button. */
  children?: ReactNode;
  /** Accessible name when the children are only an icon. */
  label?: string;
  /** Visual treatment of the button. */
  variant?: TogglerVariant;
  /** Control height, padding and text token. */
  size?: TogglerSize;
  /** Disables the button and blocks toggling. */
  disabled?: boolean;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

export const Toggler = forwardRef<HTMLButtonElement, TogglerProps>(function Toggler(
  inputProps,
  ref
) {
  const props = useDefaults('Toggler', inputProps);
  const part = useParts<TogglerPart>('toggler', props);
  const {
    pressed,
    defaultPressed = false,
    onPressedChange,
    children,
    label,
    variant = 'outline',
    size = 'md',
    disabled = false,
    onClick,
    onKeyDown,
    'aria-label': ariaLabel,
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
  const isControlled = pressed !== undefined;
  const [inner, setInner] = useState(defaultPressed);
  const current = isControlled ? pressed : inner;

  const toggle = () => {
    if (disabled) return;
    const next = !current;
    if (!isControlled) setInner(next);
    onPressedChange?.(next);
  };

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    toggle();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (event.repeat) {
      // Holding the key must not flip the state on every auto-repeat.
      if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') event.preventDefault();
      return;
    }
    if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
      event.preventDefault();
      toggle();
    }
  };

  return withTooltip(
    <button
      {...rest}
      ref={ref}
      type="button"
      className={part('root').className}
      style={part('root', { style: colorStyle('toggler', props.color, props.background) }).style}
      aria-pressed={current}
      aria-label={ariaLabel ?? label}
      disabled={disabled}
      data-fkc-pressed={current ? 'true' : 'false'}
      data-fkc-variant={variant}
      data-fkc-size={size}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      <span {...part('label')}>{children}</span>
    </button>,
    tooltip
  );
});

Toggler.displayName = 'Toggler';
