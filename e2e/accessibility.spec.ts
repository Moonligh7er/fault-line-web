import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// axe-core scan of the public routes against WCAG 2.0–2.2 A/AA, plus the
// 24px target-size rule (WCAG 2.5.8). Signed-in, admin and portal pages need
// an account and are covered by the jsx-a11y lint step instead.
const ROUTES = ['/', '/map', '/search', '/submit', '/feedback', '/accessibility', '/about', '/privacy', '/terms', '/login', '/authority'];

for (const route of ROUTES) {
  test(`no WCAG A/AA violations on ${route}`, async ({ page }) => {
    // Cloudflare's CAPTCHA (sign-in) is their code in a frame axe hangs on;
    // block it so the scan covers our own markup.
    await page.route('https://challenges.cloudflare.com/**', (r) => r.abort());
    await page.goto(route);
    await page.waitForLoadState('networkidle').catch(() => {});
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .options({ rules: { 'target-size': { enabled: true } } })
      // Map tiles are third-party imagery inside the Leaflet widget.
      .exclude('.leaflet-tile-pane')
      .analyze();
    const summary = results.violations.map(
      (v) => `${v.id} (${v.impact}): ${v.help} — ${v.nodes.length} node(s), e.g. ${v.nodes[0]?.target.join(' ')}`,
    );
    expect(summary).toEqual([]);
  });
}
