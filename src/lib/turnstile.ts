// Cloudflare Turnstile (the CAPTCHA Supabase Auth checks on sign-in).
// The site key is public. The secret key lives only in Supabase:
// Auth → Attack Protection → CAPTCHA. Widget hostnames: app.fault-line.dev,
// fault-line.dev and localhost.
export const TURNSTILE_SITE_KEY = '0x4AAAAAAGi0k4AaXqo9T9nr';

export const TURNSTILE_ORIGIN = 'https://challenges.cloudflare.com';
export const TURNSTILE_SCRIPT = `${TURNSTILE_ORIGIN}/turnstile/v0/api.js?render=explicit`;

// Turnstile tokens are at most 2048 characters.
export const MAX_CAPTCHA_TOKEN_LENGTH = 2048;
