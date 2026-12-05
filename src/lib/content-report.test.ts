import { describe, expect, it } from 'vitest';
import {
  CONTENT_REPORT_ENDPOINT,
  CONTENT_REPORT_REASONS,
  buildContentReportPayload,
  isContentReportReason,
  publicReportUrl,
} from './content-report';
import { buildCsp } from './csp';

const ID = '3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e';

describe('content report', () => {
  it('posts to the dedicated reports form, not the feedback form', () => {
    expect(CONTENT_REPORT_ENDPOINT).toBe('https://formspree.io/f/xkjonelw');
  });

  it('the endpoint origin is allowed by the CSP connect-src', () => {
    const csp = buildCsp({ nonce: 'n', isDev: false });
    const connect = csp.split('; ').find((d) => d.startsWith('connect-src '))!;
    expect(connect.split(' ')).toContain(new URL(CONTENT_REPORT_ENDPOINT).origin);
  });

  it('builds the public report URL on the app origin', () => {
    expect(publicReportUrl(ID)).toBe(`https://app.fault-line.dev/report/${ID}`);
  });

  it('builds the POST body', () => {
    expect(
      buildContentReportPayload({
        reportId: ID,
        reason: 'Spam or fake',
        details: '  duplicate of another post  ',
        email: ' reply@example.com ',
        source: 'web',
      }),
    ).toEqual({
      _subject: '[Fault Line content report] Spam or fake',
      report_id: ID,
      report_url: `https://app.fault-line.dev/report/${ID}`,
      reason: 'Spam or fake',
      details: 'duplicate of another post',
      email: 'reply@example.com',
      source: 'web',
    });
  });

  it('sends empty strings for the optional fields when left blank', () => {
    const body = buildContentReportPayload({ reportId: ID, reason: 'Other', source: 'web' });
    expect(body.details).toBe('');
    expect(body.email).toBe('');
  });

  it('accepts only the listed reasons', () => {
    expect(CONTENT_REPORT_REASONS).toHaveLength(6);
    for (const r of CONTENT_REPORT_REASONS) expect(isContentReportReason(r)).toBe(true);
    expect(isContentReportReason('Something else')).toBe(false);
    expect(isContentReportReason(null)).toBe(false);
  });
});
