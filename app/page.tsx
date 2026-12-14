import Link from 'next/link';
import { ShareButton } from '@/components/share-button';
import { getUser, isAdmin } from '@/lib/auth';
import { getNominations, getSettings } from '@/lib/data';
import { PHASE_LABEL, endsAtText } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [{ phase, votingEndsAt }, nominations, user] = await Promise.all([
    getSettings(),
    getNominations(),
    getUser(),
  ]);
  const ends = endsAtText(votingEndsAt);
  const status = phase === 'voting' && ends ? `${PHASE_LABEL.voting} до ${ends}` : PHASE_LABEL[phase];

  return (
    <main className="mx-auto max-w-6xl px-4">
      <section className="relative py-14 sm:py-20">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 -top-32 mx-auto h-96 max-w-3xl bg-[radial-gradient(closest-side,rgba(201,255,74,0.16),transparent)]"
        />

        <p className="hero-in relative inline-flex items-center gap-2 rounded-full border border-neon/30 bg-neon/5 px-3 py-1 text-xs uppercase tracking-[0.14em] text-neon">
          <span className="size-1.5 rounded-full bg-neon" />
          {status}
        </p>

        <h1
          style={{ animationDelay: '80ms' }}
          className="hero-in relative mt-6 font-display text-[clamp(2.6rem,13vw,7rem)] font-extrabold uppercase leading-[0.92] tracking-tight"
        >
          Трубы
          <br />
          <span className="text-neon drop-shadow-[0_0_36px_rgba(201,255,74,0.35)]">Slay</span>{' '}
          <span className="text-[0.38em] tracking-normal text-white/85">2026</span>
        </h1>

        <p
          style={{ animationDelay: '170ms' }}
          className="hero-in relative mt-5 max-w-xl text-base leading-relaxed text-white/60"
        >
          Двадцать номинаций, по одному голосу в каждой. Кто победил — узнаем все вместе, когда
          закроем голосование.
        </p>

        <div
          style={{ animationDelay: '260ms' }}
          className="hero-in relative mt-8 flex flex-wrap gap-3"
        >
          <a
            href="#nominations"
            className="inline-flex min-h-12 flex-1 items-center justify-center rounded-full bg-neon px-6 font-semibold text-ink sm:flex-none"
          >
            Голосовать
          </a>
          <ShareButton />
        </div>

        {phase === 'published' && isAdmin(user?.email) && (
          <Link
            href="/results"
            className="relative mt-4 inline-flex min-h-11 items-center text-sm text-gold underline decoration-gold/40 underline-offset-4"
          >
            Результаты уже объявлены — смотреть →
          </Link>
        )}
      </section>

      <section id="nominations" className="scroll-mt-20 pb-6">
        <div className="mb-5 flex items-end justify-between gap-4">
          <h2 className="font-display text-xl uppercase tracking-[0.14em] text-white/80">Номинации</h2>
          <span className="text-xs text-white/35">{nominations.length}</span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {nominations.map((n, i) => {
            const count = n.nominees?.[0]?.count ?? 0;
            return (
              <Link
                key={n.id}
                href={`/nomination/${n.slug}`}
                className="frame reveal group flex min-h-32 flex-col justify-between rounded-3xl p-4 transition-colors hover:border-neon/45"
              >
                <span className="font-display text-xs tracking-[0.2em] text-neon/70">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="mt-3 font-display text-lg leading-tight">{n.title}</span>
                <span className="mt-3 text-xs text-white/40">
                  {count > 0 ? `${count} ${plural(count, 'участник', 'участника', 'участников')}` : 'участники скоро'}
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </main>
  );
}

function plural(n: number, one: string, few: string, many: string) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}
