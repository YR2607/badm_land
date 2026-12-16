type AmplitudeModule = typeof import('@amplitude/analytics-browser');

let client: AmplitudeModule | null = null;
let loading: Promise<void> | null = null;

/**
 * Initializes Amplitude once per session. No-op without an API key, so
 * local development and CI never send events unless explicitly configured.
 *
 * The SDK (~100 kB gzip) is loaded with a dynamic import after the initial
 * render, so analytics never blocks LCP or hydration.
 *
 * Key: VITE_AMPLITUDE_API_KEY env var (compile-time for this static SPA).
 */
export function initAnalytics(): void {
  if (loading) return;
  const apiKey = import.meta.env.VITE_AMPLITUDE_API_KEY;
  if (!apiKey) return;

  const load = () => {
    loading = import('@amplitude/analytics-browser').then((amplitude) => {
      amplitude.init(apiKey, {
        autocapture: {
          attribution: true,
          pageViews: true,
          sessions: true,
          formInteractions: true,
          fileDownloads: true,
          elementInteractions: true,
        },
      });
      client = amplitude;
    });
  };

  // Defer off the critical path: after load when idle, with a hard fallback.
  if (typeof window === 'undefined') return;
  const w = window as Window & {
    requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
  };
  if (typeof w.requestIdleCallback === 'function') {
    w.requestIdleCallback(load, { timeout: 3000 });
  } else {
    w.addEventListener('load', () => setTimeout(load, 0), { once: true });
  }
}

export function trackEvent(eventName: string, properties?: Record<string, unknown>): void {
  if (!client) return;
  client.track(eventName, properties);
}

export function isAnalyticsEnabled(): boolean {
  return client !== null;
}
