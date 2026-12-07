// CSRF / origin check for mutating requests (used by proxy.ts, formerly middleware.ts).
//
// Fails closed: a browser always sends Origin on POST/PUT/PATCH/DELETE, so a
// foreign Origin is refused, and so is a missing one — except on the few
// routes the native mobile app calls. React Native's fetch sends neither
// Origin nor Sec-Fetch-* headers; a browser that omits Origin still sends
// Sec-Fetch-Site, so a request carrying that header without Origin is
// refused even there. Non-browser clients can forge any of these headers, so
// those routes rely on their own rate limits, not on this check.

/** POST routes the Fault Line mobile app calls directly (no Origin header). */
export const NATIVE_APP_PATHS: readonly string[] = ['/api/tts'];

export interface OriginCheckInput {
  pathname: string;
  origin: string | null;
  host: string | null;
  /** NEXT_PUBLIC_APP_ORIGIN, if set. */
  expectedOrigin: string | undefined;
  secFetchSite: string | null;
}

export function isMutationOriginAllowed({
  pathname,
  origin,
  host,
  expectedOrigin,
  secFetchSite,
}: OriginCheckInput): boolean {
  if (origin) {
    try {
      const originHost = new URL(origin).host;
      return (!!expectedOrigin && originHost === new URL(expectedOrigin).host) || originHost === host;
    } catch {
      return false;
    }
  }
  return NATIVE_APP_PATHS.includes(pathname) && !secFetchSite;
}
