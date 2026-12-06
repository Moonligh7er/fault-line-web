import { headers } from 'next/headers';
import { TURNSTILE_SITE_KEY } from '@/lib/turnstile';

// The mobile app's sign-in CAPTCHA. The app shows this page in a WebView;
// Turnstile only runs on a hostname it was set up for, and the app itself has
// none, so the widget lives here. The token goes back to the app with
// window.ReactNativeWebView.postMessage and the app sends it to Supabase Auth.
// A bare page (no site header or links) so the WebView can't wander off.
export const dynamic = 'force-dynamic';

export async function GET() {
  const nonce = (await headers()).get('x-nonce') ?? '';
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Security check</title>
<style>
  html, body { margin: 0; background: transparent; }
  body { display: flex; justify-content: center; align-items: flex-start; padding: 4px 0; }
</style>
</head>
<body>
<div id="w"></div>
<script nonce="${nonce}">
  function send(msg) {
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(msg));
  }
  window.onTurnstileLoad = function () {
    window.turnstile.render('#w', {
      sitekey: ${JSON.stringify(TURNSTILE_SITE_KEY)},
      action: 'login-app',
      theme: 'dark',
      callback: function (token) { send({ type: 'token', token: token }); },
      'expired-callback': function () { send({ type: 'expired' }); },
      'error-callback': function () { send({ type: 'error' }); }
    });
  };
</script>
<script nonce="${nonce}" src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTurnstileLoad" async defer></script>
</body>
</html>`;
  return new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex',
    },
  });
}
