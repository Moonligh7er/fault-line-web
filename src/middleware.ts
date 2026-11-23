import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { buildCsp, generateNonce } from '@/lib/csp';
import { isMutationOriginAllowed } from '@/lib/origin-check';

type CookieToSet = { name: string; value: string; options?: CookieOptions };

const PROTECTED_PATHS = ['/dashboard', '/profile', '/submit'];
const MUTATION_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const MACHINE_PREFIXES = ['/api/webhooks/', '/api/cron/', '/api/v1/', '/open311/'];

function isMachinePath(pathname: string): boolean {
  return MACHINE_PREFIXES.some((p) => pathname.startsWith(p));
}

export async function middleware(request: NextRequest) {
  const url = request.nextUrl;
  const isDev = process.env.NODE_ENV !== 'production';
  const nonce = generateNonce();

  // --- CSRF / origin check on mutating requests ---
  // Fails closed: a browser always sends Origin on POST/PUT/PATCH/DELETE, so a
  // missing or foreign Origin is refused (except on the mobile app's routes,
  // see lib/origin-check.ts). Machine-to-machine endpoints that authenticate
  // by signature or secret (webhooks, cron, keyed API, Open311) are exempt.
  if (MUTATION_METHODS.has(request.method) && !isMachinePath(url.pathname)) {
    const allowed = isMutationOriginAllowed({
      pathname: url.pathname,
      origin: request.headers.get('origin'),
      host: request.headers.get('host'),
      expectedOrigin: process.env.NEXT_PUBLIC_APP_ORIGIN,
      secFetchSite: request.headers.get('sec-fetch-site'),
    });
    if (!allowed) return new NextResponse('Forbidden', { status: 403 });
  }

  // Build headers with nonce so server components can read it
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);
  const csp = buildCsp({ nonce, isDev, embeddable: url.pathname.startsWith('/embed/') });
  requestHeaders.set('content-security-policy', csp);

  let response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set('content-security-policy', csp);
  response.headers.set('x-nonce', nonce);

  // --- Supabase session refresh (cookies) ---
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: CookieToSet[]) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({
            request: { headers: requestHeaders },
          });
          response.headers.set('content-security-policy', csp);
          response.headers.set('x-nonce', nonce);
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, {
              ...options,
              httpOnly: true,
              secure: !isDev,
              sameSite: 'lax',
              path: '/',
            });
          }
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // --- Protected route guard ---
  if (PROTECTED_PATHS.some((p) => url.pathname.startsWith(p)) && !user) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('next', url.pathname + url.search);
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico, robots.txt, sitemap.xml
     * - public files
     */
    '/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};
