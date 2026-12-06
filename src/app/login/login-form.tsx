'use client';

import { useState, useTransition } from 'react';
import { useSearchParams } from 'next/navigation';
import Turnstile from '@/components/Turnstile';
import { sendMagicLink } from './actions';

export default function LoginForm() {
  const searchParams = useSearchParams();
  const next = searchParams.get('next') ?? '/';
  const [email, setEmail] = useState('');
  const [pending, startTransition] = useTransition();
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  // A Turnstile token works once; a new key renders a fresh widget.
  const [captchaKey, setCaptchaKey] = useState(0);
  const [state, setState] = useState<
    { kind: 'idle' } | { kind: 'sent' } | { kind: 'error'; message: string }
  >({ kind: 'idle' });

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const result = await sendMagicLink({ email, next, captchaToken: captchaToken ?? '' });
      if (result.ok) {
        setState({ kind: 'sent' });
      } else {
        setState({ kind: 'error', message: result.error });
        setCaptchaToken(null);
        setCaptchaKey((k) => k + 1);
      }
    });
  }

  if (state.kind === 'sent') {
    return (
      <div className="card">
        <h2 style={{ fontSize: 18, marginBottom: 8 }}>Check your email</h2>
        <p style={{ color: 'var(--text-secondary)' }}>
          We sent a secure sign-in link to <strong>{email}</strong>. It expires in
          15 minutes. You can close this tab.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="card" noValidate>
      <div className="form-row">
        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          maxLength={254}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          disabled={pending}
        />
      </div>
      <Turnstile key={captchaKey} action="login" onToken={setCaptchaToken} />
      {state.kind === 'error' && <p className="error" role="alert">{state.message}</p>}
      <button type="submit" className="btn btn-primary" disabled={pending || !email || !captchaToken}>
        {pending ? 'Sending…' : 'Send magic link'}
      </button>
    </form>
  );
}
