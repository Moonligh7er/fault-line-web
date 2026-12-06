'use client';

import { useEffect, useState } from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';

type Step =
  | { kind: 'loading' }
  | { kind: 'enroll'; factorId: string; qr: string; secret: string }
  | { kind: 'verify'; factorId: string }
  | { kind: 'failed'; message: string };

// Admin second step (FaultLine migration 046). First visit: set up an
// authenticator app from a QR code. Later visits: enter the current code.
// A verified code raises this session to aal2, which is_admin() requires.
export default function MfaForm({ next }: { next: string }) {
  const [step, setStep] = useState<Step>({ kind: 'loading' });
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    (async () => {
      const { data, error: listErr } = await supabase.auth.mfa.listFactors();
      if (listErr) return setStep({ kind: 'failed', message: 'Could not load your sign-in methods. Reload the page.' });
      const verified = data.totp[0];
      if (verified) return setStep({ kind: 'verify', factorId: verified.id });
      // Drop half-finished setups so a fresh QR code can be made.
      for (const f of data.all) {
        if (f.factor_type === 'totp' && f.status !== 'verified') await supabase.auth.mfa.unenroll({ factorId: f.id });
      }
      const { data: en, error: enErr } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: `Authenticator ${new Date().toISOString().slice(0, 10)}`,
      });
      if (enErr || !en) return setStep({ kind: 'failed', message: 'Could not start the setup. Reload the page.' });
      setStep({ kind: 'enroll', factorId: en.id, qr: en.totp.qr_code, secret: en.totp.secret });
    })();
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (step.kind !== 'enroll' && step.kind !== 'verify') return;
    setBusy(true);
    setError('');
    const supabase = createSupabaseBrowserClient();
    const { error: vErr } = await supabase.auth.mfa.challengeAndVerify({ factorId: step.factorId, code: code.trim() });
    if (vErr) {
      setBusy(false);
      setError('That code didn’t work. Check the app and enter the newest code.');
      return;
    }
    // Full load so the server sees the upgraded session cookie.
    window.location.assign(next);
  }

  if (step.kind === 'loading') return <div className="card">Loading…</div>;
  if (step.kind === 'failed') return <div className="card"><p className="error" role="alert">{step.message}</p></div>;

  return (
    <form onSubmit={onSubmit} className="card" noValidate>
      {step.kind === 'enroll' && (
        <>
          <h2 style={{ fontSize: 18, marginBottom: 8 }}>Set up your authenticator app</h2>
          <ol style={{ color: 'var(--text-secondary)', paddingLeft: 20, lineHeight: 1.7, marginBottom: 12 }}>
            <li>Open an authenticator app, such as Google Authenticator, Microsoft Authenticator or 1Password.</li>
            <li>Scan this QR code, or type in the setup key below.</li>
            <li>Enter the 6-digit code the app shows.</li>
          </ol>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={step.qr}
            alt="QR code for your authenticator app. The setup key below holds the same information."
            width={180}
            height={180}
            style={{ background: '#fff', padding: 8, borderRadius: 8, marginBottom: 12 }}
          />
          <p style={{ color: 'var(--text-secondary)', marginBottom: 16 }}>
            Setup key: <code style={{ userSelect: 'all', wordBreak: 'break-all' }}>{step.secret}</code>
          </p>
        </>
      )}
      <div className="form-row">
        <label htmlFor="mfa-code">6-digit code</label>
        <input
          id="mfa-code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          required
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          disabled={busy}
        />
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <button type="submit" className="btn btn-primary" disabled={busy || code.length !== 6}>
        {busy ? 'Checking…' : 'Continue'}
      </button>
    </form>
  );
}
