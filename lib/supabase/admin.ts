import 'server-only';
import { createClient } from '@supabase/supabase-js';

/** Сервисный ключ: обходит RLS. Только в server actions / серверных компонентах. */
export function adminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}
