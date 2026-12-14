import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthForm } from '@/components/auth-form';
import { getUser } from '@/lib/auth';
import { safeNext } from '@/lib/safe-next';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Вход' };

type Props = { searchParams: Promise<{ next?: string; error?: string }> };

export default async function AuthPage({ searchParams }: Props) {
  const { next, error } = await searchParams;
  const target = safeNext(next);

  const user = await getUser();
  if (user) redirect(target);

  return (
    <main className="mx-auto max-w-md px-4 py-14">
      <p className="text-xs uppercase tracking-[0.2em] text-neon">Трубы Slay 2026</p>
      <h1 className="mt-3 font-display text-3xl font-extrabold uppercase leading-tight">
        Вход по почте
      </h1>
      <p className="mt-3 text-sm text-white/55">
        Пришлём код из 6 цифр. Никаких паролей и соцсетей.
      </p>

      <div className="frame mt-8 rounded-3xl p-5">
        {error === 'link' && (
          <p className="mb-4 rounded-2xl bg-gold/10 px-4 py-3 text-sm text-gold">
            Ссылка не сработала. Запроси новый код и введи его здесь.
          </p>
        )}
        <AuthForm next={target} />
      </div>
    </main>
  );
}
