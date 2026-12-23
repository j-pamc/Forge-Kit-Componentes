'use client';

import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactElement
} from 'react';
import { useForgeKC } from './context';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import { messagesFor } from '@forgekc/core';
import { isRtl } from './dir';
import { Button } from './Button';
import { Icon } from './Icon';
import { Menu, type MenuItem } from './Menu';
import { colorStyle } from './color-props';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ThemeSwitcherVariant = 'segmented' | 'toggle' | 'menu';
export type ThemeSwitcherSize = 'sm' | 'md' | 'lg';
export type ThemeContrast = 'normal' | 'high';
export type ThemeDensity = 'comfortable' | 'compact';

export type ThemeSwitcherPart = 'option' | 'toggle';
type ThemeSwitcherPartsProps = PartsProps<ThemeSwitcherPart>;

export interface ThemeSwitcherProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue' | 'value'>,
    ThemeSwitcherPartsProps {
  /** Modes offered to the user, in display order. */
  modes?: ThemeMode[];
  /** Controlled selected mode. */
  value?: ThemeMode;
  /** Initial selected mode when uncontrolled. */
  defaultValue?: ThemeMode;
  /** Called with the selected mode. */
  onChange?: (mode: ThemeMode) => void;
  /** Segmented icons in a pill, a single icon toggle, or a header dropdown menu. */
  variant?: ThemeSwitcherVariant;
  /** Show the mode name next to its icon in the segmented control. */
  showLabels?: boolean;
  /** Optional contrast axis; renders as an extra group in the menu variant. */
  contrast?: ThemeContrast;
  /** Initial contrast when `contrast` is not used as a controlled value. */
  defaultContrast?: ThemeContrast;
  onContrastChange?: (contrast: ThemeContrast) => void;
  /** Optional density axis; renders as an extra group in the menu variant. */
  density?: ThemeDensity;
  /** Initial density when `density` is not used as a controlled value. */
  defaultDensity?: ThemeDensity;
  onDensityChange?: (density: ThemeDensity) => void;
  /** Accessible name of the group or toggle. */
  label?: string;
  /** Applies the mode to the page and remembers it in the fkc-mode cookie; `false` leaves both to the app. */
  applyToPage?: boolean;
  /** Control height and text token. */
  size?: ThemeSwitcherSize;
  /** Animate the page theme change; set to false for an instant switch. */
  animation?: boolean;
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('themeSwitcher');

const ALL_MODES: ThemeMode[] = ['light', 'dark', 'system'];
const CONTRASTS: ThemeContrast[] = ['normal', 'high'];
const DENSITIES: ThemeDensity[] = ['comfortable', 'compact'];
const MODE_ICON: Record<ThemeMode, 'sun' | 'moon' | 'monitor'> = {
  light: 'sun',
  dark: 'moon',
  system: 'monitor'
};

/** Custom properties consumed by the sliding indicator in the stylesheet. */
type ThemeSwitcherStyle = CSSProperties & Record<`--fkc-theme-switcher-${string}`, string | number>;

const LONG_PRESS_MS = 500;
const THEME_TRANSITION_CLASS = 'fkc-theme-transition';
const THEME_TRANSITION_MS = 200;

type TransitionOrigin = { x: number; y: number };
type PendingThemeTransition = { mode: ThemeMode; origin: TransitionOrigin };
type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => unknown;
};

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Centre of the control the user activated — the origin of the circular reveal. */
const originOf = (node: Element | null): TransitionOrigin | null => {
  if (!node || typeof node.getBoundingClientRect !== 'function') return null;
  const rect = node.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
};

/** A small pill-shaped radiogroup used for the optional contrast and density axes. */
function AxisGroup<T extends string>({
  name,
  options,
  labels,
  active,
  size,
  optionClassName,
  onSelect
}: {
  name: string;
  options: readonly T[];
  labels: Record<T, string>;
  active: T;
  size: ThemeSwitcherSize;
  optionClassName?: string;
  onSelect: (value: T) => void;
}) {
  const optionRefs = useRef(new Map<T, HTMLButtonElement>());
  const index = Math.max(0, options.indexOf(active));

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, position: number) => {
    if (!options.length) return;
    const rtl = isRtl(event.currentTarget);
    const next = event.key === 'ArrowDown' || event.key === (rtl ? 'ArrowLeft' : 'ArrowRight');
    const previous = event.key === 'ArrowUp' || event.key === (rtl ? 'ArrowRight' : 'ArrowLeft');

    let target = position;
    if (event.key === 'Home') target = 0;
    else if (event.key === 'End') target = options.length - 1;
    else if (next) target = (position + 1) % options.length;
    else if (previous) target = (position - 1 + options.length) % options.length;
    else return;

    event.preventDefault();
    const value = options[target]!;
    onSelect(value);
    optionRefs.current.get(value)?.focus();
  };

  return (
    <div
      className="fkc-theme-switcher__axis"
      role="radiogroup"
      aria-label={name}
      data-fkc-size={size}
      style={{ '--fkc-theme-switcher-count': options.length } as ThemeSwitcherStyle}
    >
      <span className="fkc-theme-switcher__indicator" aria-hidden="true" data-fkc-index={index} />
      {options.map((option, position) => (
        <Button
          key={option}
          type="button"
          role="radio"
          variant="ghost"
          size={size}
          className={optionClassName}
          aria-label={labels[option]}
          aria-checked={active === option}
          tabIndex={active === option ? 0 : -1}
          ref={(node) => {
            if (node) optionRefs.current.set(option, node);
            else optionRefs.current.delete(option);
          }}
          onClick={() => onSelect(option)}
          onKeyDown={(event) => handleKeyDown(event, position)}
        >
          {labels[option]}
        </Button>
      ))}
    </div>
  );
}

export const ThemeSwitcher = forwardRef<HTMLDivElement, ThemeSwitcherProps>(function ThemeSwitcher(
  inputProps,
  ref
) {
  const props = useDefaults('ThemeSwitcher', inputProps);
  const part = useParts<ThemeSwitcherPart>('theme-switcher', props);
  const {
    modes = ALL_MODES,
    value,
    defaultValue = 'system',
    onChange,
    variant = 'segmented',
    showLabels = false,
    contrast,
    defaultContrast = 'normal',
    onContrastChange,
    density,
    defaultDensity = 'comfortable',
    onDensityChange,
    label,
    applyToPage = true,
    size = 'md',
    animation = true,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip: _tooltip,
    color: _color,
    background: _background,
    ...rest
  } = props;
  const { texts: ctxTexts } = useForgeKC();
  const controlled = value !== undefined;
  const [inner, setInner] = useState<ThemeMode>(defaultValue);
  const current = controlled ? value : inner;
  const optionRefs = useRef(new Map<ThemeMode, HTMLButtonElement>());
  const toggleRef = useRef<HTMLButtonElement | null>(null);
  const menuTriggerRef = useRef<HTMLButtonElement | null>(null);
  const pendingTransition = useRef<PendingThemeTransition | null>(null);
  const fadeTimer = useRef<number | null>(null);
  const fadeOwner = useRef(false);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const [innerContrast, setInnerContrast] = useState<ThemeContrast>(contrast ?? defaultContrast);
  const [innerDensity, setInnerDensity] = useState<ThemeDensity>(density ?? defaultDensity);
  useEffect(() => {
    if (contrast !== undefined) setInnerContrast(contrast);
  }, [contrast]);
  useEffect(() => {
    if (density !== undefined) setInnerDensity(density);
  }, [density]);

  const textOf = (key: keyof typeof DEFAULT_TEXTS) =>
    ctxTexts?.[`themeSwitcher.${key}`] ?? DEFAULT_TEXTS[key];

  // Reads the applied mode only after mount, so the server and the first client output match.
  useEffect(() => {
    if (controlled) return;
    const applied = document.documentElement.getAttribute('data-mode');
    if (applied === 'light' || applied === 'dark') setInner(applied);
  }, [controlled]);

  useEffect(() => {
    if (!applyToPage || typeof document === 'undefined') return;
    const root = document.documentElement;
    const stopFade = () => {
      if (fadeTimer.current !== null) {
        window.clearTimeout(fadeTimer.current);
        fadeTimer.current = null;
      }
      if (fadeOwner.current) {
        root.classList.remove(THEME_TRANSITION_CLASS);
        fadeOwner.current = false;
      }
    };
    const resolve = (mode: ThemeMode): 'light' | 'dark' =>
      mode === 'system'
        ? window.matchMedia?.('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light'
        : mode;
    const write = () => {
      const resolved = resolve(current);
      root.setAttribute('data-mode', resolved);
      document.cookie = `fkc-mode=${resolved}; path=/; max-age=31536000; samesite=lax`;
    };

    const pending = pendingTransition.current;
    pendingTransition.current = null;
    if (animation && !prefersReducedMotion() && pending?.mode === current) {
      const doc = document as ViewTransitionDocument;
      if (typeof doc.startViewTransition === 'function') {
        // The stylesheet turns these into the centre of the clip-path reveal.
        root.style.setProperty('--fkc-theme-reveal-x', `${pending.origin.x}px`);
        root.style.setProperty('--fkc-theme-reveal-y', `${pending.origin.y}px`);
        doc.startViewTransition(write);
      } else {
        stopFade();
        root.classList.add(THEME_TRANSITION_CLASS);
        fadeOwner.current = true;
        // Apply the transition settings before the colours change, otherwise the
        // browser coalesces both style changes and the cross-fade is skipped.
        void root.offsetWidth;
        write();
        fadeTimer.current = window.setTimeout(() => {
          fadeTimer.current = null;
          root.classList.remove(THEME_TRANSITION_CLASS);
          fadeOwner.current = false;
        }, THEME_TRANSITION_MS);
      }
    } else {
      stopFade();
      write();
    }

    if (current !== 'system' || typeof window.matchMedia !== 'function') return stopFade;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChangeMedia = () => write();
    if (media.addEventListener) media.addEventListener('change', onChangeMedia);
    else media.addListener?.(onChangeMedia);

    return () => {
      if (media.removeEventListener) media.removeEventListener('change', onChangeMedia);
      else media.removeListener?.(onChangeMedia);
      stopFade();
    };
  }, [current, applyToPage, animation]);

  const clearPress = useCallback(() => {
    if (pressTimer.current) {
      clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
  }, []);
  useEffect(() => clearPress, [clearPress]);

  const select = (mode: ThemeMode, origin?: Element | null) => {
    const node = mode === current ? null : originOf(origin ?? null);
    pendingTransition.current =
      animation && !prefersReducedMotion() && node ? { mode, origin: node } : null;
    if (!controlled) setInner(mode);
    onChange?.(mode);
  };

  const focusMode = (mode: ThemeMode) => optionRefs.current.get(mode)?.focus();

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
    if (modes.length === 0) return;
    const key = event.key;
    const rtl = isRtl(event.currentTarget);
    const next = key === 'ArrowDown' || key === (rtl ? 'ArrowLeft' : 'ArrowRight');
    const previous = key === 'ArrowUp' || key === (rtl ? 'ArrowRight' : 'ArrowLeft');

    let target = index;
    if (key === 'Home') target = 0;
    else if (key === 'End') target = modes.length - 1;
    else if (next) target = (index + 1) % modes.length;
    else if (previous) target = (index - 1 + modes.length) % modes.length;
    else return;

    event.preventDefault();
    const mode = modes[target]!;
    select(mode, event.currentTarget);
    focusMode(mode);
  };

  const setRootRef = useCallback(
    (node: HTMLDivElement | null) => {
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );

  const groupLabel = label ?? textOf('label');
  const currentIndex = Math.max(0, modes.indexOf(current));
  const activeMode = modes.includes(current) ? current : modes[0];
  const resolved: 'light' | 'dark' =
    current === 'dark'
      ? 'dark'
      : current === 'light'
        ? 'light'
        : typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light';
  const flip: 'light' | 'dark' = resolved === 'dark' ? 'light' : 'dark';
  const modeIcon = MODE_ICON[current] ?? 'monitor';

  const rootStyle: ThemeSwitcherStyle = {
    ...(colorStyle('theme-switcher', props.color, props.background) ?? {}),
    '--fkc-theme-switcher-count': modes.length,
    '--fkc-theme-switcher-index': currentIndex
  };

  const menuLabel = (mode: ThemeMode) => (
    <span className="fkc-theme-switcher__menu-content">
      <Icon
        name={MODE_ICON[mode]}
        size={size}
        className={`fkc-theme-switcher__menu-icon fkc-theme-switcher__icon--${MODE_ICON[mode]}`}
      />
      <span className="fkc-theme-switcher__menu-label">{textOf(mode)}</span>
      {current === mode ? (
        <Icon name="check" size={size} className="fkc-theme-switcher__check" />
      ) : null}
    </span>
  );

  const toggleItems: MenuItem[] = [
    {
      type: 'radio',
      id: 'system',
      label: menuLabel('system'),
      textValue: textOf('system'),
      checked: current === 'system',
      onChange: () => select('system', toggleRef.current)
    }
  ];
  const modeItems: MenuItem[] = modes.map((mode) => ({
    type: 'radio',
    id: mode,
    label: menuLabel(mode),
    textValue: textOf(mode),
    checked: current === mode,
    onChange: () => select(mode, menuTriggerRef.current)
  }));

  const toggleClick = (event: ReactMouseEvent<HTMLButtonElement>) => {
    // A plain click flips the mode; the menu is reserved for long-press/right-click.
    event.preventDefault();
    clearPress();
    select(flip, event.currentTarget);
  };
  const toggleContextMenu = (event: ReactMouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    clearPress();
    setMenuOpen(true);
  };
  const startPress = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    clearPress();
    pressTimer.current = setTimeout(() => {
      pressTimer.current = null;
      setMenuOpen(true);
    }, LONG_PRESS_MS);
  };

  const toggleTrigger: ReactElement = (
    <Button
      type="button"
      variant="ghost"
      size={size}
      iconOnly
      aria-label={textOf('next').replace('{mode}', textOf(flip))}
      className={part('toggle').className}
      ref={toggleRef}
      onClick={toggleClick}
      onContextMenu={toggleContextMenu}
      onPointerDown={startPress}
      onPointerUp={clearPress}
      onPointerLeave={clearPress}
      onPointerCancel={clearPress}
    >
      <span className="fkc-theme-switcher__swap" data-fkc-mode={resolved}>
        <Icon
          className="fkc-theme-switcher__icon fkc-theme-switcher__icon--sun"
          name="sun"
          size={size}
        />
        <Icon
          className="fkc-theme-switcher__icon fkc-theme-switcher__icon--moon"
          name="moon"
          size={size}
        />
      </span>
    </Button>
  );

  const menuTrigger: ReactElement = (
    <Button
      type="button"
      variant="ghost"
      size={size}
      iconOnly
      icon={<Icon name={modeIcon} size={size} />}
      aria-label={groupLabel}
      className="fkc-theme-switcher__trigger"
      ref={menuTriggerRef}
    />
  );

  const contrastLabels: Record<ThemeContrast, string> = {
    normal: textOf('contrastNormal'),
    high: textOf('contrastHigh')
  };
  const densityLabels: Record<ThemeDensity, string> = {
    comfortable: textOf('densityComfortable'),
    compact: textOf('densityCompact')
  };
  const showContrast = variant === 'menu' && (contrast !== undefined || defaultContrast !== 'normal');
  const showDensity = variant === 'menu' && (density !== undefined || defaultDensity !== 'comfortable');

  return (
    <div
      {...rest}
      {...part('root', { style: rootStyle })}
      ref={setRootRef}
      data-fkc-variant={variant}
      data-fkc-size={size}
      data-fkc-active-index={currentIndex}
      data-fkc-show-labels={showLabels ? '' : undefined}
      data-fkc-contrast={showContrast ? innerContrast : undefined}
      data-fkc-density={showDensity ? innerDensity : undefined}
      role={variant === 'segmented' ? 'radiogroup' : 'group'}
      aria-label={(rest as { 'aria-label'?: string })['aria-label'] ?? groupLabel}
    >
      {variant === 'segmented' ? (
        <>
          <span
            className="fkc-theme-switcher__indicator"
            aria-hidden="true"
            data-fkc-index={currentIndex}
          />
          {modes.map((mode, index) => (
            <Button
              key={mode}
              type="button"
              role="radio"
              variant="ghost"
              size={size}
              iconOnly={!showLabels}
              icon={
                <Icon
                  name={MODE_ICON[mode]}
                  size={size}
                  className={`fkc-theme-switcher__icon fkc-theme-switcher__icon--${MODE_ICON[mode]}`}
                />
              }
              className={part('option').className}
              aria-label={textOf(mode)}
              aria-checked={current === mode}
              tabIndex={mode === activeMode ? 0 : -1}
              ref={(node) => {
                if (node) optionRefs.current.set(mode, node);
                else optionRefs.current.delete(mode);
              }}
              onClick={(event) => select(mode, event.currentTarget)}
              onKeyDown={(event) => handleKeyDown(event, index)}
            >
              {showLabels ? textOf(mode) : null}
            </Button>
          ))}
        </>
      ) : variant === 'toggle' ? (
        <Menu
          items={toggleItems}
          trigger={toggleTrigger}
          label={groupLabel}
          open={menuOpen}
          onOpenChange={setMenuOpen}
        />
      ) : (
        <>
          <Menu
            items={modeItems}
            trigger={menuTrigger}
            label={groupLabel}
            open={menuOpen}
            onOpenChange={setMenuOpen}
          />
          {showContrast || showDensity ? (
            <div className="fkc-theme-switcher__axes">
              {showContrast ? (
                <AxisGroup
                  name={textOf('contrast')}
                  options={CONTRASTS}
                  labels={contrastLabels}
                  active={innerContrast}
                  size={size}
                  optionClassName={part('option').className}
                  onSelect={(next) => {
                    setInnerContrast(next);
                    onContrastChange?.(next);
                  }}
                />
              ) : null}
              {showDensity ? (
                <AxisGroup
                  name={textOf('density')}
                  options={DENSITIES}
                  labels={densityLabels}
                  active={innerDensity}
                  size={size}
                  optionClassName={part('option').className}
                  onSelect={(next) => {
                    setInnerDensity(next);
                    onDensityChange?.(next);
                  }}
                />
              ) : null}
            </div>
          ) : null}
        </>
      )}
    </div>
  );
});

ThemeSwitcher.displayName = 'ThemeSwitcher';
