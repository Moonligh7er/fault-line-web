import type { Metadata } from 'next';
import Link from 'next/link';
import AccessibilityForm from './accessibility-form';

export const metadata: Metadata = {
  title: 'Accessibility',
  description:
    'How Fault Line works for people with disabilities, the problems we know about, and how to tell us about a barrier.',
};

const S = {
  h2: { fontSize: 20, fontWeight: 700, marginBottom: 8, marginTop: 28 } as const,
  p: { color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: 14, fontSize: 16 } as const,
  ul: { color: 'var(--text-secondary)', lineHeight: 1.8, paddingLeft: 20, marginBottom: 14, fontSize: 16 } as const,
  th: { border: '1px solid var(--border)', padding: '8px 10px', textAlign: 'left', verticalAlign: 'top' } as const,
  td: { border: '1px solid var(--border)', padding: '8px 10px', verticalAlign: 'top', color: 'var(--text-secondary)' } as const,
};

const REVIEWED = 'December 2026';

const KNOWN_ISSUES: { where: string; what: string; workaround: string; when: string }[] = [
  {
    where: 'Mobile app, AR view',
    what: 'The AR view shows nearby reports as markers over the camera picture. It is visual only.',
    workaround: 'The same reports are listed as text in Search on app.fault-line.dev.',
    when: 'No fix planned; the list is the accessible alternative',
  },
  {
    where: 'Map (web and app)',
    what: 'The map is easiest with a mouse or touch.',
    workaround: 'Search lists the same reports as text, with links to each one.',
    when: 'Under review',
  },
  {
    where: 'Whole service',
    what: 'We have not yet tested every screen by hand with a screen reader.',
    workaround: 'Tell us about any problem with the form below and we will help directly.',
    when: 'Before the end of beta',
  },
];

export default function AccessibilityPage() {
  return (
    <article style={{ maxWidth: 720, margin: '0 auto' }}>
      <h1 style={{ fontSize: 32, fontWeight: 900, marginBottom: 4 }}>Accessibility</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: 28, fontSize: 14 }}>Last reviewed: {REVIEWED}</p>

      <p style={S.p}>
        We want everyone to be able to use Fault Line, including people who use a screen reader, a keyboard,
        voice control, magnification or captions. This statement covers app.fault-line.dev and the Fault Line
        mobile app.
      </p>

      <h2 style={S.h2}>Conformance status</h2>
      <p style={S.p}>
        Fault Line <strong>partially conforms</strong> to the{' '}
        <a href="https://www.w3.org/TR/WCAG22/">Web Content Accessibility Guidelines (WCAG) 2.2</a> at level AA.
        Partially conforms means some parts don&apos;t fully conform yet. They are listed below, with what we&apos;re
        doing about them.
      </p>

      <h2 style={S.h2}>What we do</h2>
      <ul style={S.ul}>
        <li>We design to WCAG 2.2 AA: readable contrast, a visible focus outline, and text that resizes.</li>
        <li>We build controls as real buttons, links and form fields, with names that screen readers announce.</li>
        <li>When we find a control that doesn&apos;t work with a keyboard or screen reader, we fix it.</li>
      </ul>

      <h2 style={S.h2}>Known issues</h2>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 15 }}>
          <caption style={{ textAlign: 'left', color: 'var(--text-muted)', marginBottom: 6 }}>
            Known issues as of {REVIEWED}
          </caption>
          <thead>
            <tr>
              <th scope="col" style={S.th}>Where</th>
              <th scope="col" style={S.th}>What&apos;s wrong</th>
              <th scope="col" style={S.th}>Workaround</th>
              <th scope="col" style={S.th}>Fix</th>
            </tr>
          </thead>
          <tbody>
            {KNOWN_ISSUES.map((k) => (
              <tr key={k.where + k.what}>
                <td style={S.td}>{k.where}</td>
                <td style={S.td}>{k.what}</td>
                <td style={S.td}>{k.workaround}</td>
                <td style={S.td}>{k.when}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 style={S.h2}>Compatibility</h2>
      <p style={S.p}>
        Fault Line is built to work with current versions of Chrome, Edge, Firefox and Safari, and with the screen
        readers built into Windows, Android and iOS.
      </p>

      <h2 style={S.h2}>How we checked</h2>
      <p style={S.p}>
        We assess Fault Line ourselves (self-evaluation) with automated checks of the code before releases. It
        hasn&apos;t been audited by an outside firm.
      </p>

      <h2 style={S.h2}>Tell us about a barrier</h2>
      <p style={S.p}>
        If something stops you from using Fault Line, please tell us. We read every message and try to reply within
        2 to 5 business days, though we can&apos;t promise it. If you need something in another format, ask here too. For anything else, use the{' '}
        <Link href="/feedback">feedback page</Link>.
      </p>
      <AccessibilityForm />
    </article>
  );
}
