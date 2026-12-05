'use client';

import { useState } from 'react';

const FORMSPREE_ENDPOINT = 'https://formspree.io/f/mlgojojg';

type State = { kind: 'idle' } | { kind: 'sending' } | { kind: 'sent' } | { kind: 'error'; message: string };

export default function AccessibilityForm() {
  const [state, setState] = useState<State>({ kind: 'idle' });

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (fd.get('_gotcha')) return;
    setState({ kind: 'sending' });
    try {
      const res = await fetch(FORMSPREE_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          _subject: 'Accessibility — Fault Line',
          type: 'accessibility',
          email: fd.get('email'),
          page: fd.get('page') || '',
          message: fd.get('message'),
        }),
      });
      setState(res.ok ? { kind: 'sent' } : { kind: 'error', message: 'Sending failed. Please try again.' });
    } catch {
      setState({ kind: 'error', message: 'Network error. Check your connection and try again.' });
    }
  }

  if (state.kind === 'sent') {
    return (
      <p role="status" className="card" style={{ padding: 20 }}>
        Thank you. We&apos;ve got your message and will reply by email.
      </p>
    );
  }

  const field = { display: 'block', width: '100%', marginTop: 4 } as const;
  const label = { display: 'block', fontWeight: 600, marginTop: 14 } as const;
  const hint = { color: 'var(--text-muted)', fontSize: 14, margin: '2px 0 0' } as const;

  return (
    <form onSubmit={onSubmit} className="card" style={{ padding: 20 }} noValidate={false}>
      <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ display: 'none' }} />
      <label htmlFor="a11y-email" style={label}>Your email</label>
      <p id="a11y-email-hint" style={hint}>So we can reply. We use it for nothing else.</p>
      <input id="a11y-email" name="email" type="email" autoComplete="email" required aria-describedby="a11y-email-hint" className="input" style={field} />
      <label htmlFor="a11y-page" style={label}>Page or screen (optional)</label>
      <input id="a11y-page" name="page" type="text" className="input" style={field} />
      <label htmlFor="a11y-msg" style={label}>What happened?</label>
      <p id="a11y-msg-hint" style={hint}>Include your device and any assistive technology you use, if you&apos;re happy to.</p>
      <textarea id="a11y-msg" name="message" required rows={6} aria-describedby="a11y-msg-hint" className="input" style={field} />
      <button type="submit" className="btn btn-primary" style={{ marginTop: 16 }} disabled={state.kind === 'sending'}>
        {state.kind === 'sending' ? 'Sending…' : 'Send'}
      </button>
      {state.kind === 'error' && (
        <p role="alert" style={{ color: 'var(--danger)', marginTop: 8 }}>{state.message}</p>
      )}
    </form>
  );
}
