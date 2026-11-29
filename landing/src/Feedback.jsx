// App-wide feedback: a thin loading bar while MotoDoc talks to the server, a spinner on the
// button that started it, an offline notice, a "session ended" notice, and a shared
// loading placeholder for pages. api.js sends the activity events.
import { useEffect, useRef, useState } from 'react';
import { WifiSlashIcon, WarningCircleIcon, ArrowClockwiseIcon } from '@phosphor-icons/react';
import { toast } from './Toasts.jsx';

export function FeedbackLayer() {
  const [busy, setBusy] = useState(false);
  const [offline, setOffline] = useState(() => navigator.onLine === false);
  const showTimer = useRef(0);
  const lastPress = useRef({ el: null, at: 0 });
  const pressed = useRef(new Set());

  useEffect(() => {
    const opened = Date.now();
    // Remember the last button pressed, so the request it starts can mark it busy.
    const onClick = (e) => {
      const el = e.target.closest?.('button, a.button, [role="button"]');
      if (el && !el.closest('.mdl-customer, .mdl-garage')) lastPress.current = { el, at: Date.now() };
    };
    const onActivity = ({ detail }) => {
      const { el, at } = lastPress.current;
      if (detail.delta > 0 && el && Date.now() - at < 400 && el.isConnected) {
        el.setAttribute('aria-busy', 'true');
        pressed.current.add(el);
        lastPress.current = { el: null, at: 0 };
      }
      if (detail.active > 0) {
        // Only show the bar for requests that take a noticeable moment.
        if (!showTimer.current) showTimer.current = setTimeout(() => setBusy(true), 250);
      } else {
        clearTimeout(showTimer.current);
        showTimer.current = 0;
        setBusy(false);
        pressed.current.forEach((b) => b.removeAttribute('aria-busy'));
        pressed.current.clear();
      }
    };
    const goOffline = () => setOffline(true);
    const goOnline = () => {
      setOffline((was) => {
        if (was) toast('You’re back online.');
        return false;
      });
    };
    let sessionToastShown = false;
    const onSessionEnded = () => {
      const inApp = /^\/(app|onboarding)/.test(location.pathname);
      if (!inApp || sessionToastShown || Date.now() - opened < 4000) return;
      sessionToastShown = true;
      toast('Your session has ended. Please log in again.', 'error', {
        href: '/login',
        label: 'Log in',
      });
    };
    document.addEventListener('click', onClick, true);
    window.addEventListener('motodoc-activity', onActivity);
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    window.addEventListener('motodoc-session-ended', onSessionEnded);
    return () => {
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('motodoc-activity', onActivity);
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
      window.removeEventListener('motodoc-session-ended', onSessionEnded);
      clearTimeout(showTimer.current);
    };
  }, []);

  return (
    <>
      <div className={`md-progress${busy ? ' is-on' : ''}`} aria-hidden="true">
        <span />
      </div>
      {offline && (
        <div className="md-offline" role="status">
          <WifiSlashIcon size={18} aria-hidden="true" />
          <span>You’re offline. Changes will work again when you reconnect.</span>
        </div>
      )}
    </>
  );
}

// A loading placeholder: a few soft bars and a short label, announced to screen readers.
export function Loading({ label = 'Loading…', rows = 3, compact = false }) {
  return (
    <div className={`md-loading${compact ? ' compact' : ''}`} role="status" aria-live="polite">
      <span className="md-spinner" aria-hidden="true" />
      <span className="md-loading-label">{label}</span>
      {!compact && (
        <div className="md-loading-rows" aria-hidden="true">
          {Array.from({ length: rows }, (_, i) => (
            <span key={i} style={{ width: `${92 - i * 14}%` }} />
          ))}
        </div>
      )}
    </div>
  );
}

// An error box with an optional "Try again" button.
export function ErrorNote({ children, onRetry, retryLabel = 'Try again' }) {
  const [trying, setTrying] = useState(false);
  return (
    <div className="dash-error md-error" role="alert">
      <WarningCircleIcon size={20} weight="fill" aria-hidden="true" />
      <span>{children}</span>
      {onRetry && (
        <button
          type="button"
          className="md-error-retry"
          aria-busy={trying ? 'true' : undefined}
          onClick={async () => {
            setTrying(true);
            try {
              await onRetry();
            } finally {
              setTrying(false);
            }
          }}
        >
          <ArrowClockwiseIcon size={15} aria-hidden="true" />
          {retryLabel}
        </button>
      )}
    </div>
  );
}
