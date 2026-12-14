import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ShareButton } from '@/components/share-button';
import { getUser, isAdmin } from '@/lib/auth';
import { getResults, getSettings } from '@/lib/data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Результаты' };

export default async function ResultsPage() {
  // итоги — только для админов; остальным обычная 404, как в /admin
  const user = await getUser();
  if (!isAdmin(user?.email)) notFound();

  const { phase } = await getSettings();

  if (phase !== 'published') {
    return (
      <main className="mx-auto max-w-2xl px-4 py-20 text-center">
        <p className="text-xs uppercase tracking-[0.2em] text-neon">Трубы Slay 2026</p>
        <h1 className="mt-4 font-display text-3xl font-extrabold uppercase leading-tight">
          Результаты ещё не объявлены
        </h1>
        <p className="mx-auto mt-4 max-w-md text-white/55">
          Победителей объявим после закрытия голосования. Пока можешь вернуться и доголосовать.
        </p>
        <Link
          href="/#nominations"
          className="mt-8 inline-flex min-h-12 items-center justify-center rounded-full bg-neon px-6 font-semibold text-ink"
        >
          К номинациям
        </Link>
      </main>
    );
  }

  const groups = await getResults();

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <p className="text-xs uppercase tracking-[0.2em] text-neon">Результаты</p>
      <h1 className="mt-3 font-display text-[clamp(2rem,9vw,3.6rem)] font-extrabold uppercase leading-[0.95]">
        Победители
      </h1>
      <p className="mt-3 text-white/55">Спасибо всем, кто голосовал. Вот как решила компания.</p>
      <div className="mt-6">
        <ShareButton className="border-neon/40 text-neon" />
      </div>

      <div className="mt-10 space-y-12">
        {groups.map((g) => (
          <section key={g.id} className="reveal">
            <h2 className="font-display text-lg uppercase tracking-[0.12em] text-white/75">{g.title}</h2>

            {g.rows.length === 0 ? (
              <p className="mt-2 text-sm text-white/40">В номинации никого не было.</p>
            ) : (
              <div className="mt-3 space-y-2">
                {g.rows.map((row, i) => (
                  <div
                    key={row.nomineeId}
                    className={i === 0 ? 'frame-trophy rounded-3xl p-4' : 'frame rounded-2xl p-3'}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`grid size-9 shrink-0 place-items-center rounded-full font-display text-sm ${
                          i === 0 ? 'bg-gold font-bold text-ink' : 'bg-white/5 text-white/45'
                        }`}
                      >
                        {i + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`truncate font-display ${
                            i === 0 ? 'text-lg text-gold' : 'text-base text-white/85'
                          }`}
                        >
                          {row.title}
                        </p>
                        {row.description && (
                          <p className="truncate text-xs text-white/45">{row.description}</p>
                        )}
                      </div>
                      <span
                        className={`shrink-0 font-display text-sm ${i === 0 ? 'text-gold' : 'text-white/45'}`}
                      >
                        {row.pct}%
                      </span>
                    </div>

                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/8">
                      <div
                        className={`bar h-full rounded-full ${i === 0 ? 'bg-gold' : 'bg-neon/60'}`}
                        style={{ width: `${row.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>
    </main>
  );
}
