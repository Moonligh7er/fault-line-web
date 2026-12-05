// "Report a problem with this post": flags a public report for review.
// Sent to the dedicated Formspree "reports" form (not the feedback form).
// Nothing the user types ever goes in a URL; it is sent only in the POST body.

export const CONTENT_REPORT_ENDPOINT = 'https://formspree.io/f/xkjonelw';

// Public report pages always live here, whatever origin the page was served from.
export const PUBLIC_REPORT_ORIGIN = 'https://app.fault-line.dev';

export const CONTENT_REPORT_REASONS = [
  'Offensive or abusive',
  "Shows private information or people's faces",
  'Spam or fake',
  'Dangerous or illegal',
  'Wrong location or details',
  'Other',
] as const;

export type ContentReportReason = (typeof CONTENT_REPORT_REASONS)[number];

export const CONTENT_REPORT_SUCCESS = "Thanks, we'll review this report.";
export const CONTENT_REPORT_FAILURE = "That didn't send. Please try again.";

export const DETAILS_MAX = 2000;
export const EMAIL_MAX = 254;

export function isContentReportReason(value: unknown): value is ContentReportReason {
  return typeof value === 'string' && (CONTENT_REPORT_REASONS as readonly string[]).includes(value);
}

export function publicReportUrl(reportId: string): string {
  return `${PUBLIC_REPORT_ORIGIN}/report/${encodeURIComponent(reportId)}`;
}

export interface ContentReportInput {
  reportId: string;
  reason: ContentReportReason;
  details?: string;
  email?: string;
  source: 'web' | 'mobile-app';
}

export function buildContentReportPayload(input: ContentReportInput) {
  return {
    _subject: `[Fault Line content report] ${input.reason}`,
    report_id: input.reportId,
    report_url: publicReportUrl(input.reportId),
    reason: input.reason,
    details: (input.details ?? '').trim().slice(0, DETAILS_MAX),
    email: (input.email ?? '').trim().slice(0, EMAIL_MAX),
    source: input.source,
  };
}
