import { Capacitor } from '@capacitor/core';

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'https://www.grseirefugeesports.org'
).replace(/\/+$/, '');

/**
 * The packaged Android app serves its UI from Capacitor's local WebView origin.
 * Route same-origin Worker API requests to the public GRSEI site origin instead.
 * Supabase URLs and all other absolute/external requests remain untouched.
 */
export function installNativeApiBridge(): void {
  if (!Capacitor.isNativePlatform()) return;

  const originalFetch = window.fetch.bind(window);

  window.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    let requestUrl = '';

    if (typeof input === 'string') {
      requestUrl = input;
    } else if (input instanceof URL) {
      requestUrl = input.toString();
    } else if (input instanceof Request) {
      requestUrl = input.url;
    }

    if (
      requestUrl.startsWith('/api/') ||
      requestUrl.startsWith('/talent-uploads/')
    ) {
      const absoluteUrl = new URL(requestUrl, API_BASE_URL).toString();
      if (input instanceof Request) {
        return originalFetch(new Request(absoluteUrl, input), init);
      }
      return originalFetch(absoluteUrl, init);
    }

    return originalFetch(input, init);
  }) as typeof window.fetch;
}
