import { redirect } from 'next/navigation';
import type { SupabaseClient } from '@supabase/supabase-js';

// Admin = a row in public.admin_users (FaultLine migration 025), checked by
// the is_admin() RPC under the caller's own session. The same check guards
// the DB side (RLS on outbound_messages / app_settings, review RPCs), so the
// UI and the data can't disagree — and no service-role key is needed here.
export async function isAdmin(supabase: SupabaseClient): Promise<boolean> {
  const { data, error } = await supabase.rpc('is_admin');
  return !error && data === true;
}

export type AdminStatus = 'admin' | 'needs_mfa' | 'none';

// 'needs_mfa' = listed in admin_users but this session hasn't passed the
// authenticator-app step yet (FaultLine migration 046). is_admin() is false
// until it has, so RLS and the admin RPCs refuse too.
export async function getAdminStatus(supabase: SupabaseClient): Promise<AdminStatus> {
  const { data, error } = await supabase.rpc('admin_status');
  if (error) return 'none';
  return data === 'admin' || data === 'needs_mfa' ? data : 'none';
}

// For admin pages: returns when the caller is a fully signed-in admin,
// otherwise redirects (to the code step, or home).
export async function requireAdminPage(supabase: SupabaseClient, path: string): Promise<void> {
  const status = await getAdminStatus(supabase);
  if (status === 'admin') return;
  if (status === 'needs_mfa') redirect(`/admin/mfa?next=${encodeURIComponent(path)}`);
  redirect('/');
}
