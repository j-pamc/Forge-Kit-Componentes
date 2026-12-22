'use client';

import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode
} from 'react';
import { Icon } from './Icon';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

export type CollapsePart = 'trigger' | 'label' | 'icon' | 'region' | 'content';
type CollapsePartsProps = PartsProps<CollapsePart>;

export interface CollapseProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>,
    CollapsePartsProps {
  /** Visible label of the toggle button. */
  trigger: ReactNode;
  /** Controlled open state; pair with `onOpenChange`. */
  open?: boolean;
  /** Initial open state when the component is uncontrolled. */
  defaultOpen?: boolean;
  /** Called with the next open state after the button is activated. */
  onOpenChange?: (open: boolean) => void;
  /** Content revealed while the component is open. */
  children?: ReactNode;
  /** Keeps the content in the DOM while closed (default true). */
  keepMounted?: boolean;
  /** Disables the toggle button. */
  disabled?: boolean;
}

export const Collapse = forwardRef<HTMLDivElement, CollapseProps>(function Collapse(
  inputProps,
  ref
) {
  const props = useDefaults('Collapse', inputProps);
  const part = useParts<CollapsePart>('collapse', props);
  const {
    trigger,
    open,
    defaultOpen = false,
    onOpenChange,
    children,
    keepMounted = true,
    disabled = false,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip,
    ...rest
  } = props;
  const reactId = useId();
  const triggerId = `${reactId}-trigger`;
  const regionId = `${reactId}-region`;

  const isControlled = open !== undefined;
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const isOpen = open ?? uncontrolledOpen;

  const triggerRef = useRef<HTMLButtonElement>(null);
  const regionRef = useRef<HTMLDivElement>(null);
  // Content that is not kept mounted survives the closing transition and leaves at its end.
  const [closing, setClosing] = useState(false);
  const [wasOpen, setWasOpen] = useState(isOpen);

  // Adjusting state during render is intentional here: the content must stay mounted in the same
  // render where `open` flips false, so the exit transition can play and focus can be restored.
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    if (isOpen) setClosing(false);
    else if (!keepMounted) setClosing(true);
  }

  useEffect(() => {
    if (isOpen) return;
    const active = document.activeElement;
    if (active && regionRef.current?.contains(active)) triggerRef.current?.focus();
  }, [isOpen]);

  // Without a transition there is no transitionend (reduced motion, disabled transitions or a
  // background tab), so a timeout matching the CSS duration always clears `closing` (T1291).
  useEffect(() => {
    if (isOpen || keepMounted || !closing) return;
    let duration = 220; // --fkc-duration-normal
    const region = regionRef.current;
    if (region && typeof window.getComputedStyle === 'function') {
      const declared = window
        .getComputedStyle(region)
        .getPropertyValue('--fkc-collapse-duration')
        .trim();
      const parsed = /^([\d.]+)ms$/i.exec(declared);
      if (parsed) duration = Number(parsed[1]);
    }
    const timer = setTimeout(() => setClosing(false), duration);
    return () => clearTimeout(timer);
  }, [isOpen, keepMounted, closing]);

  useEffect(() => {
    if (isOpen || keepMounted || !closing) return;
    if (typeof window.matchMedia !== 'function') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setClosing(false);
  }, [isOpen, keepMounted, closing]);

  const toggle = () => {
    if (disabled) return;
    const next = !isOpen;
    if (!isControlled) setUncontrolledOpen(next);
    onOpenChange?.(next);
  };

  const handleRegionTransitionEnd = () => {
    if (!isOpen && !keepMounted) setClosing(false);
  };

  const root = part('root');
  const triggerPart = part('trigger');
  const label = part('label');
  const icon = part('icon');
  const region = part('region');
  const content = part('content');

  return withTooltip(
    <div
      ref={ref}
      className={root.className}
      style={root.style}
      data-fkc-open={isOpen ? '' : undefined}
      data-fkc-disabled={disabled ? '' : undefined}
      {...rest}
    >
      <button
        ref={triggerRef}
        type="button"
        id={triggerId}
        className={triggerPart.className}
        style={triggerPart.style}
        aria-expanded={isOpen}
        aria-controls={regionId}
        disabled={disabled}
        onClick={toggle}
      >
        <span {...label}>{trigger}</span>
        <span {...icon} aria-hidden="true">
          <Icon name="chevron-down" size="sm" />
        </span>
      </button>
      <div
        ref={regionRef}
        id={regionId}
        role="region"
        aria-labelledby={triggerId}
        className={region.className}
        style={region.style}
        hidden={!isOpen || undefined}
        onTransitionEnd={handleRegionTransitionEnd}
      >
        {keepMounted || isOpen || closing ? (
          <div {...content}>{children}</div>
        ) : null}
      </div>
    </div>,
    tooltip
  );
});

Collapse.displayName = 'Collapse';
