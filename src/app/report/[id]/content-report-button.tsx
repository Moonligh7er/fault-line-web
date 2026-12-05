'use client';

import { useEffect, useId, useRef, useState } from 'react';
import {
  CONTENT_REPORT_ENDPOINT,
  CONTENT_REPORT_FAILURE,
  CONTENT_REPORT_REASONS,
  CONTENT_REPORT_SUCCESS,
  DETAILS_MAX,
  EMAIL_MAX,
  buildContentReportPayload,
  isContentReportReason,
} from '@/lib/content-report';

type SendState = 'idle' | 'sending' | 'sent' | 'error' | 'no-reason';

const FOCUSABLE =
  'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

/**
 * "Report a problem with this post": opens a native modal <dialog> (the rest of
 * the page is inert while it is open), keeps Tab inside it, closes on Escape and
 * returns focus to the button that opened it.
 */
export default function ContentReportButton({ reportId }: { reportId: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const doneRef = useRef<HTMLButtonElement>(null);
  const [state, setState] = useState<SendState>('idle');
  const uid = useId();
  const titleId = `${uid}-title`;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onClose = () => triggerRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const items = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;
      const first = items[0]!;
      const last = items[items.length - 1]!;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    dialog.addEventListener('close', onClose);
    dialog.addEventListener('keydown', onKeyDown);
    return () => {
      dialog.removeEventListener('close', onClose);
      dialog.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    if (state === 'sent') doneRef.current?.focus();
  }, [state]);

  function open() {
    if (state !== 'sending') {
      formRef.current?.reset();
      setState('idle');
    }
    dialogRef.current?.showModal();
  }

  function close() {
    dialogRef.current?.close();
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state === 'sending') return;
    const fd = new FormData(e.currentTarget);
    const reason = fd.get('reason');
    if (!isContentReportReason(reason)) {
      setState('no-reason');
      return;
    }
    setState('sending');
    const payload = buildContentReportPayload({
      reportId,
      reason,
      details: String(fd.get('details') ?? ''),
      email: String(fd.get('email') ?? ''),
      source: 'web',
    });
    try {
      const res = await fetch(CONTENT_REPORT_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      setState(res.ok ? 'sent' : 'error');
    } catch {
      setState('error');
    }
  }

  const statusText =
    state === 'sent'
      ? CONTENT_REPORT_SUCCESS
      : state === 'error'
        ? CONTENT_REPORT_FAILURE
        : state === 'no-reason'
          ? 'Please choose a reason.'
          : state === 'sending'
            ? 'Sending…'
            : '';

  return (
    <>
      <button ref={triggerRef} type="button" className="btn btn-outline" onClick={open}>
        Report a problem with this post
      </button>

      <dialog ref={dialogRef} aria-labelledby={titleId} className="content-report-dialog">
        <h2 id={titleId} style={{ fontSize: 20, fontWeight: 800, marginBottom: 8 }}>
          Report a problem with this post
        </h2>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 16 }}>
          Tell us what is wrong with this report. We review every flag.
        </p>

        <form ref={formRef} onSubmit={onSubmit}>
          {state !== 'sent' && (
            <>
              <fieldset className="form-row" style={{ border: 0, padding: 0, margin: '0 0 20px' }}>
                <legend className="label-text">Reason (required)</legend>
                {CONTENT_REPORT_REASONS.map((r, i) => (
                  <div key={r} className="content-report-option">
                    <input
                      id={`${uid}-reason-${i}`}
                      type="radio"
                      name="reason"
                      value={r}
                      required
                    />
                    <label htmlFor={`${uid}-reason-${i}`}>{r}</label>
                  </div>
                ))}
              </fieldset>

              <div className="form-row">
                <label htmlFor={`${uid}-details`}>Details (optional)</label>
                <textarea id={`${uid}-details`} name="details" rows={4} maxLength={DETAILS_MAX} />
              </div>

              <div className="form-row">
                <label htmlFor={`${uid}-email`}>Email (optional, if you&apos;d like a reply)</label>
                <input
                  id={`${uid}-email`}
                  name="email"
                  type="email"
                  autoComplete="email"
                  maxLength={EMAIL_MAX}
                />
              </div>
            </>
          )}

          <p
            role="status"
            aria-live="polite"
            className={state === 'sent' ? 'success' : state === 'idle' || state === 'sending' ? undefined : 'error'}
            style={{ fontSize: 14, minHeight: 20, margin: '0 0 12px' }}
          >
            {statusText}
          </p>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            {state === 'sent' ? (
              <button ref={doneRef} type="button" className="btn btn-primary" onClick={close}>
                Close
              </button>
            ) : (
              <>
                <button type="button" className="btn btn-outline" onClick={close}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={state === 'sending'}>
                  {state === 'sending' ? 'Sending…' : 'Send report'}
                </button>
              </>
            )}
          </div>
        </form>
      </dialog>
    </>
  );
}
