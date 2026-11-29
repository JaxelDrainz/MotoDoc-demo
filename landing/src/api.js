// One place for talking to the MotoDoc API, with clear messages when something goes wrong.
// Every request also reports start/end events, which Feedback.jsx turns into the top
// loading bar and busy buttons.

const TIMEOUT_MS = 20000;
let active = 0;
const announce = (delta) => {
  active = Math.max(0, active + delta);
  window.dispatchEvent(new CustomEvent('motodoc-activity', { detail: { active, delta } }));
};

// Plain-language messages by HTTP status. Specific server messages (400, 409, 422…)
// are kept, because they say exactly what to fix.
const byStatus = {
  401: 'Your session has ended. Please log in again.',
  403: 'You don’t have access to this.',
  404: 'We couldn’t find that. It may have been removed.',
  413: 'That file is too large. Try a smaller one.',
  429: 'Too many tries in a short time. Please wait a minute and try again.',
};
const serverTrouble = 'MotoDoc is having trouble right now. Please try again in a moment.';

export async function api(path, { method = 'GET', body, signal } = {}) {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, TIMEOUT_MS);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort);
  announce(1);
  let response;
  try {
    try {
      response = await fetch(`/api${path}`, {
        method,
        credentials: 'same-origin',
        signal: controller.signal,
        headers:
          body !== undefined ? { 'Content-Type': 'application/json', 'X-MotoDoc-Request': '1' } : {},
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      });
    } catch (error) {
      if (signal?.aborted) throw error;
      if (timedOut)
        throw Object.assign(new Error('This is taking longer than usual. Please try again.'), {
          status: 0,
          retry: true,
        });
      throw Object.assign(
        new Error(
          navigator.onLine === false
            ? 'You’re offline. Check your internet connection and try again.'
            : 'MotoDoc could not connect. Please check your connection and try again.',
        ),
        { status: 0, retry: true },
      );
    }
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const status = response.status;
      const fromServer = data?.error;
      const sessionEnded = status === 401 && (!fromServer || fromServer === 'Please log in to continue.');
      const message =
        status >= 500 || !data
          ? serverTrouble
          : sessionEnded
            ? byStatus[401]
            : fromServer ||
              byStatus[status] ||
              (status < 500 ? 'Please check the details and try again.' : serverTrouble);
      if (sessionEnded) window.dispatchEvent(new CustomEvent('motodoc-session-ended'));
      throw Object.assign(new Error(message), { status, retry: status >= 500 || status === 429 });
    }
    return data ?? {};
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
    announce(-1);
  }
}
