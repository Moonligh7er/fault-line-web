import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getAdminStatus } from '@/lib/admin';
import { env } from '@/lib/env';
import { safeNextPath } from '@/lib/safe-redirect';
import MfaForm from './mfa-form';

export const metadata = {
  title: 'Admin sign-in code',
  robots: { index: false, follow: false },
};

export default async function AdminMfaPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const nextPath = safeNextPath(next ?? '/admin/queue', env.NEXT_PUBLIC_APP_ORIGIN);

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/admin/mfa?next=${nextPath}`)}`);

  const status = await getAdminStatus(supabase);
  if (status === 'admin') redirect(nextPath);
  if (status !== 'needs_mfa') redirect('/');

  return (
    <div style={{ maxWidth: 460, margin: '48px auto' }}>
      <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 8 }}>Admin sign-in code</h1>
      <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>
        Admin pages need a code from an authenticator app as well as the email link.
      </p>
      <MfaForm next={nextPath} />
    </div>
  );
}
