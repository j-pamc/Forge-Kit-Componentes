'use client';

import {
  forwardRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode
} from 'react';
import { messagesFor } from '@forgekc/core';
import { useForgeKC } from './context';
import { Button } from './Button';
import { ButtonGroup } from './ButtonGroup';
import { DropdownMenu } from './DropdownMenu';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import { colorStyle } from './color-props';

export type SplitButtonVariant = 'primary' | 'secondary' | 'outline';
export type SplitButtonSize = 'sm' | 'md' | 'lg';
export type SplitButtonPart = 'action' | 'menu' | 'menu-button' | 'caret';
type SplitButtonPartsProps = PartsProps<SplitButtonPart>;

export interface SplitButtonItem {
  /** Stable id of the secondary action. */
  id: string;
  /** Visible text of the secondary action. */
  label: string;
  /** Called when the secondary action is selected. */
  onSelect: () => void;
  /** Prevents the secondary action from being selected. */
  disabled?: boolean;
}

export interface SplitButtonProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onClick' | 'children'>,
    SplitButtonPartsProps {
  /** Visible text of the primary action. */
  label: ReactNode;
  /** Called when the primary action button is clicked. */
  onClick?: () => void;
  /** Secondary actions shown in the attached menu. */
  items: SplitButtonItem[];
  /** Visual style shared by both buttons. */
  variant?: SplitButtonVariant;
  /** Height and text size token shared by both buttons. */
  size?: SplitButtonSize;
  /** Disables the primary action and the menu button. */
  disabled?: boolean;
  /** Accessible name of the menu button. */
  menuLabel?: string;
  /** Controlled open state of the secondary menu. */
  open?: boolean;
  /** Initial open state when the menu is uncontrolled. */
  defaultOpen?: boolean;
  /** Called with the requested open state whenever the menu opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('splitButton');

export const SplitButton = forwardRef<HTMLDivElement, SplitButtonProps>(function SplitButton(
  inputProps,
  ref
) {
  const props = useDefaults('SplitButton', inputProps);
  const part = useParts<SplitButtonPart>('split-button', props);
  const {
    label,
    onClick,
    items,
    variant = 'primary',
    size = 'md',
    disabled = false,
    menuLabel,
    open,
    defaultOpen = false,
    onOpenChange,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled = false,
    tooltip: _tooltip,
    color: _color,
    background: _background,
    ...rest
  } = props;
  const { texts: ctxTexts } = useForgeKC();
  const controlled = open !== undefined;
  const [innerOpen, setInnerOpen] = useState(defaultOpen);
  const [menuInstance, setMenuInstance] = useState(0);
  const menuOpen = controlled ? open : innerOpen;

  const textOfMenuLabel =
    menuLabel ?? ctxTexts?.['splitButton.menuLabel'] ?? DEFAULT_TEXTS.menuLabel;
  const groupLabel = typeof label === 'string' ? label : textOfMenuLabel;

  const setMenuOpen = (next: boolean) => {
    if (!controlled) setInnerOpen(next);
    onOpenChange?.(next);
  };

  const openMenu = () => {
    if (disabled || items.length === 0) return; // an empty menu would open with nothing to focus
    // A fresh instance resets DropdownMenu's initial focus to the first item.
    setMenuInstance((instance) => instance + 1);
    setMenuOpen(true);
  };

  const handleActionKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled || event.key !== 'ArrowDown') return;
    event.preventDefault();
    openMenu();
  };

  const root = part('root', { style: colorStyle('split-button', props.color, props.background) });
  const action = part('action');
  const menu = part('menu');
  const menuButton = part('menu-button');
  const caret = part('caret');

  return (
    <ButtonGroup
      {...rest}
      ref={ref}
      className={root.className}
      style={root.style}
      unstyled={unstyled}
      label={groupLabel}
      size={size}
      attached
    >
      <Button
        className={action.className}
        style={action.style}
        unstyled={unstyled}
        variant={variant}
        size={size}
        disabled={disabled}
        onClick={onClick}
        onKeyDown={handleActionKeyDown}
      >
        {label}
      </Button>
      <DropdownMenu
        key={menuInstance}
        color={props.color}
        background={props.background}
        className={menu.className}
        style={menu.style}
        unstyled={unstyled}
        items={items.map((item) => ({
          id: item.id,
          label: item.label,
          disabled: item.disabled,
          onSelect: () => item.onSelect()
        }))}
        open={menuOpen}
        onOpenChange={setMenuOpen}
        trigger={
          <Button
            className={menuButton.className}
            style={menuButton.style}
            unstyled={unstyled}
            variant={variant}
            size={size}
            disabled={disabled}
            aria-label={textOfMenuLabel}
          >
            <span className={caret.className} style={caret.style} aria-hidden="true" />
          </Button>
        }
      />
    </ButtonGroup>
  );
});

SplitButton.displayName = 'SplitButton';
