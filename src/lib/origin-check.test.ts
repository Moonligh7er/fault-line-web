import { describe, it, expect } from 'vitest';
import { isMutationOriginAllowed, type OriginCheckInput } from './origin-check';

const base: OriginCheckInput = {
  pathname: '/api/tts',
  origin: null,
  host: 'app.fault-line.dev',
  expectedOrigin: 'https://app.fault-line.dev',
  secFetchSite: null,
};

describe('isMutationOriginAllowed', () => {
  it('allows our own origin', () => {
    expect(isMutationOriginAllowed({ ...base, origin: 'https://app.fault-line.dev' })).toBe(true);
    expect(
      isMutationOriginAllowed({ ...base, pathname: '/report', origin: 'https://app.fault-line.dev' }),
    ).toBe(true);
  });

  it('allows an origin matching the Host header (preview deployments)', () => {
    expect(
      isMutationOriginAllowed({
        ...base,
        origin: 'https://preview-abc.vercel.app',
        host: 'preview-abc.vercel.app',
      }),
    ).toBe(true);
  });

  it('refuses foreign and opaque origins, including on the TTS route', () => {
    expect(isMutationOriginAllowed({ ...base, origin: 'https://evil.example' })).toBe(false);
    expect(isMutationOriginAllowed({ ...base, origin: 'null' })).toBe(false);
    expect(
      isMutationOriginAllowed({ ...base, origin: 'https://evil.example', secFetchSite: 'cross-site' }),
    ).toBe(false);
  });

  it('allows the native app (no Origin, no Sec-Fetch-Site) on /api/tts', () => {
    expect(isMutationOriginAllowed(base)).toBe(true);
  });

  it('refuses a missing Origin when a browser sent fetch metadata', () => {
    expect(isMutationOriginAllowed({ ...base, secFetchSite: 'cross-site' })).toBe(false);
    expect(isMutationOriginAllowed({ ...base, secFetchSite: 'same-origin' })).toBe(false);
  });

  it('still refuses a missing Origin everywhere else', () => {
    for (const pathname of ['/report', '/api/tts/x', '/api/ttsx', '/login', '/api/export']) {
      expect(isMutationOriginAllowed({ ...base, pathname })).toBe(false);
    }
  });
});
