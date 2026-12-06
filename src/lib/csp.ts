import { TURNSTILE_ORIGIN } from './turnstile';

// Our Supabase project only (REST, storage, realtime), never *.supabase.co.
export const SUPABASE_ORIGIN = 'https://dzewklljiksyivsfpunt.supabase.co';
const SUPABASE_WS_ORIGIN = 'wss://dzewklljiksyivsfpunt.supabase.co';

export function generateNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  // Base64 encode without Buffer (Edge Runtime has no Node Buffer)
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary);
}

interface BuildCspOptions {
  nonce: string;
  isDev: boolean;
  /** /embed/* pages may be framed by any site (city websites). */
  embeddable?: boolean;
}

/**
 * Build a strict CSP. No unsafe-inline, no unsafe-eval (dev needs unsafe-eval
 * for React Fast Refresh). Scripts use per-request nonces.
 */
export function buildCsp({ nonce, isDev, embeddable = false }: BuildCspOptions): string {
  const scriptSrc = [
    "'self'",
    `'nonce-${nonce}'`,
    "'strict-dynamic'",
    // GA4
    'https://www.googletagmanager.com',
    'https://www.google-analytics.com',
    // Cloudflare Turnstile (sign-in CAPTCHA)
    TURNSTILE_ORIGIN,
  ];

  if (isDev) {
    // Next.js dev overlay needs eval for Fast Refresh
    scriptSrc.push("'unsafe-eval'");
  }

  const connectSrc = [
    "'self'",
    SUPABASE_ORIGIN,
    SUPABASE_WS_ORIGIN,
    'https://www.google-analytics.com',
    'https://analytics.google.com',
    // Formspree — feedback/feature-request/bug-report submissions
    'https://formspree.io',
  ];

  if (isDev) {
    connectSrc.push('ws://localhost:*', 'http://localhost:*');
  }

  const policy = [
    `default-src 'self'`,
    `script-src ${scriptSrc.join(' ')}`,
    `script-src-elem ${scriptSrc.join(' ')}`,
    `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com`,
    `img-src 'self' data: blob: ${SUPABASE_ORIGIN} https://tile.openstreetmap.org https://unpkg.com`,
    `font-src 'self' data: https://fonts.gstatic.com`,
    `connect-src ${connectSrc.join(' ')}`,
    `media-src 'self' blob: ${SUPABASE_ORIGIN}`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    embeddable ? `frame-ancestors *` : `frame-ancestors 'none'`,
    `frame-src ${TURNSTILE_ORIGIN}`,
    `worker-src 'self' blob:`,
    `manifest-src 'self'`,
    `upgrade-insecure-requests`,
  ];

  return policy.join('; ');
}
