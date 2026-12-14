import { notFound } from 'next/navigation';
import { getUser, isAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/** Не админ — видит обычную 404, без подсказки, что тут что-то есть. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  if (!isAdmin(user?.email)) notFound();
  return <>{children}</>;
}
