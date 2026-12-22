'use client';

import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type HTMLAttributes
} from 'react';
import { messagesFor } from '@forgekc/core';
import { useForgeKC } from './context';
import { useDefaults, useParts, type PartsProps } from './shared/contract';
import { Dialog } from './Dialog';
import { colorStyle } from './color-props';

export type SessionTimeoutPart = 'message' | 'countdown' | 'live';
type SessionTimeoutPartsProps = PartsProps<SessionTimeoutPart>;

export interface SessionTimeoutProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'children'>,
    SessionTimeoutPartsProps {
  /** Total inactivity, in minutes, before the session expires. */
  timeoutMinutes: number;
  /** How long before expiry, in minutes, the warning appears. */
  warnMinutes?: number;
  /** Called when the user chooses to stay signed in. */
  onExtend?: () => void;
  /** Called once when the countdown reaches zero or the user signs out. */
  onExpire?: () => void;
  /** Whether the inactivity timer runs. */
  active?: boolean;
  /** Overrides for the visible texts. */
  texts?: { title?: string; message?: string; extend?: string; signOut?: string };
  /** Text color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  color?: string;
  /** Surface color: a token name (`--my-token`), `var(--my-token)` or any CSS color. */
  background?: string;
}

/** English defaults come from the registry (@forgekc/core, T3.5). */
const DEFAULT_TEXTS = messagesFor('sessionTimeout');

/** Events that count as user activity while the warning is not shown. */
const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'scroll', 'touchstart'] as const;

/** Remaining time as mm:ss (the visible countdown and the live announcement share it). */
const formatTime = (totalSeconds: number) => {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};

/** Countdown announcements are made every 30 seconds and at 10 seconds, never every tick. */
const isAnnouncementTick = (remaining: number) => remaining % 30 === 0 || remaining === 10;

export const SessionTimeout = forwardRef<HTMLDivElement, SessionTimeoutProps>(
  function SessionTimeout(inputProps, ref) {
  const props = useDefaults('SessionTimeout', inputProps);
  const part = useParts<SessionTimeoutPart>('session-timeout', props);
  const {
    timeoutMinutes,
    warnMinutes = 2,
    onExtend,
    onExpire,
    active = true,
    texts,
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
  const [open, setOpen] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState('');

  const hostRef = useRef<HTMLDivElement>(null);
  const setHostRef = useCallback(
    (node: HTMLDivElement | null) => {
      hostRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );
  const extendRef = useRef<HTMLButtonElement | null>(null);
  const inactivityTimer = useRef<number | null>(null);
  const deadline = useRef(0);
  const expired = useRef(false);
  const onExpireRef = useRef(onExpire);

  const timeoutSeconds = Math.max(0, Math.round(timeoutMinutes * 60));
  const warnSeconds = Math.max(0, Math.min(timeoutSeconds, Math.round(warnMinutes * 60)));

  const textOf = (key: 'title' | 'message' | 'extend' | 'signOut') =>
    texts?.[key] ?? ctxTexts?.[`sessionTimeout.${key}`] ?? DEFAULT_TEXTS[key];
  const remainingText = ctxTexts?.['sessionTimeout.remaining'] ?? DEFAULT_TEXTS.remaining;
  const remainingTextRef = useRef(remainingText);

  useEffect(() => {
    remainingTextRef.current = remainingText;
  }, [remainingText]);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  // the alert dialog owns its footer buttons, so the wrapper scopes the query to this instance:
  // the confirm action ("Stay signed in") receives the initial focus (spec rule 4).
  useEffect(() => {
    extendRef.current =
      hostRef.current?.querySelector<HTMLButtonElement>('[data-fkc-action="confirm"]') ?? null;
  }, []);

  const clearInactivityTimer = useCallback(() => {
    if (inactivityTimer.current !== null) {
      window.clearTimeout(inactivityTimer.current);
      inactivityTimer.current = null;
    }
  }, []);

  const startInactivityTimer = useCallback(() => {
    clearInactivityTimer();
    const delay = Math.max(0, timeoutSeconds - warnSeconds) * 1000;
    inactivityTimer.current = window.setTimeout(() => {
      inactivityTimer.current = null;
      expired.current = false;
      deadline.current = Date.now() + warnSeconds * 1000;
      setRemaining(warnSeconds);
      setOpen(true);
      setAnnouncement(
        warnSeconds > 0 && isAnnouncementTick(warnSeconds)
          ? remainingTextRef.current.replace('{time}', formatTime(warnSeconds))
          : ''
      );
    }, delay);
  }, [clearInactivityTimer, timeoutSeconds, warnSeconds]);

  // Inactivity timer: runs only while active and while the warning is not shown.
  useEffect(() => {
    if (!active || remaining !== null) return;
    startInactivityTimer();
    return clearInactivityTimer;
  }, [active, remaining, startInactivityTimer, clearInactivityTimer]);

  // Deactivation clears everything and closes the dialog.
  useEffect(() => {
    if (active) return;
    clearInactivityTimer();
    setOpen(false);
    setRemaining(null);
    setAnnouncement('');
  }, [active, clearInactivityTimer]);

  // Actual user activity resets the inactivity timer only before the warning appears.
  useEffect(() => {
    if (!active || remaining !== null) return;
    const reset = () => startInactivityTimer();
    for (const type of ACTIVITY_EVENTS) window.addEventListener(type, reset, true);
    return () => {
      for (const type of ACTIVITY_EVENTS) window.removeEventListener(type, reset, true);
    };
  }, [active, remaining, startInactivityTimer]);

  // Countdown ticks every second once the warning phase starts, even if the dialog is dismissed.
  // The deadline keeps the clock honest when the tab throttles timers; milestones are announced
  // only every 30 seconds and at 10 seconds, never on every tick.
  const counting = remaining !== null && remaining > 0;
  useEffect(() => {
    if (!counting) return;
    const id = window.setInterval(() => {
      const next = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000));
      setRemaining(next);
      if (isAnnouncementTick(next) || next === 0) {
        setAnnouncement(remainingTextRef.current.replace('{time}', formatTime(next)));
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [counting]);

  // Expiry: the dialog closes and onExpire runs once (the server still enforces the real expiry).
  useEffect(() => {
    if (remaining !== 0) return;
    setOpen(false);
    if (expired.current) return;
    expired.current = true;
    onExpireRef.current?.();
  }, [remaining]);

  const staySignedIn = () => {
    setOpen(false);
    setRemaining(null);
    setAnnouncement('');
    onExtend?.();
  };

  const signOut = () => {
    setOpen(false);
    setRemaining(0);
  };

  return (
    <div {...rest} ref={setHostRef} {...part('root', { style: colorStyle('session-timeout', props.color, props.background) })}>
      <Dialog
        role="alertdialog"
        open={open}
        color={props.color}
        background={props.background}
        onOpenChange={(next) => {
          if (!next) setOpen(false);
        }}
        title={textOf('title')}
        message={
          <div {...part('message')}>
            <span>{textOf('message')}</span>
            {remaining !== null ? (
              <span {...part('countdown')} aria-hidden="true">
                {formatTime(remaining)}
              </span>
            ) : null}
          </div>
        }
        confirmLabel={textOf('extend')}
        cancelLabel={textOf('signOut')}
        onConfirm={staySignedIn}
        onCancel={signOut}
        initialFocus={extendRef}
        size="sm"
      />
      {/*
       * The live region lives outside the dialog: at 0:00 the dialog closes in the same
       * commit, and a region inside it would never be announced.
       */}
      <span
        {...part('live', { className: 'fkc-visually-hidden' })}
        role="status"
        aria-live="polite"
      >
        {announcement}
      </span>
    </div>
  );
  }
);

SessionTimeout.displayName = 'SessionTimeout';
