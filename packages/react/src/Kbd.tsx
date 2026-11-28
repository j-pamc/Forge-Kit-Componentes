'use client';

import { forwardRef, useCallback, useRef, type HTMLAttributes } from 'react';
import { colorStyle, useContrastWarning } from './color-props';
import { useDefaults, useParts, withTooltip, type PartsProps } from './shared/contract';

type KbdPartsProps = PartsProps<'root'>;

export interface KbdProps extends HTMLAttributes<HTMLElement>, KbdPartsProps {
  /** Key names; `Mod` becomes ⌘ on mac and Ctrl elsewhere. */
  keys: string[];
  /** Platform used to render `Mod`. Detected from the browser when omitted. */
  platform?: 'mac' | 'other';
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

type NavigatorWithUAData = Navigator & { userAgentData?: { platform?: string } };

/** The platform of the running browser, for surfaces that render only on the client (dialogs, palettes). */
export const currentPlatform = (): 'mac' | 'other' => {
  if (typeof navigator === 'undefined') return 'other';
  // `userAgentData` is the supported replacement for the deprecated `navigator.platform`.
  const nav = navigator as NavigatorWithUAData;
  return /mac|iphone|ipad|ipod/i.test(nav.userAgentData?.platform ?? nav.platform ?? '') ? 'mac' : 'other';
};

const isMod = (key: string) => /^(mod|cmd|command)$/i.test(key);

/** Platform-aware shortcut rendering (spec rule 4): Mod → ⌘ on mac, Ctrl elsewhere. */
export const Kbd = forwardRef<HTMLElement, KbdProps>(function Kbd(inputProps, ref) {
  const props = useDefaults('Kbd', inputProps);
  const part = useParts<'root'>('kbd', props);
  const {
    keys,
    platform,
    color,
    background,
    // Consumed by useParts; kept out of the DOM rest props.
    className: _className,
    style: _style,
    classNames: _classNames,
    styles: _styles,
    unstyled: _unstyled,
    tooltip,
    ...rest
  } = props;
  const rootRef = useRef<HTMLElement>(null);
  useContrastWarning('Kbd', rootRef, color, background);
  const setRootRef = useCallback(
    (node: HTMLElement | null) => {
      rootRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );
  const resolved = platform ?? currentPlatform();
  const rendered = keys.map((key) => {
    if (isMod(key)) return resolved === 'mac' ? '⌘' : 'Ctrl';
    return key;
  });
  const root = part('root', { style: colorStyle('kbd', color, background) });

  return withTooltip(
    <kbd {...rest} ref={setRootRef} className={root.className} style={root.style}>
      {/* mac writes the command symbol glued to the next key (⌘K); every other pair is joined with "+" */}
      {rendered.map((key, index) => (index === 0 ? key : (resolved === 'mac' && isMod(keys[index - 1]!) ? '' : '+') + key)).join('')}
    </kbd>,
    tooltip
  );
});

Kbd.displayName = 'Kbd';
