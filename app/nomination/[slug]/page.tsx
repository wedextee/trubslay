import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { NomineeCard } from '@/components/nominee-card';
import { getUser } from '@/lib/auth';
import { getMyVotes, getNominationBySlug, getSettings } from '@/lib/data';
import { PHASE_LABEL, endsAtText } from '@/lib/format';
import { addNominee } from './actions';

export const dynamic = 'force-dynamic';

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ ok?: string; err?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const nomination = await getNominationBySlug(slug);
  if (!nomination) return { title: 'Номинация не найдена' };
  return {
    title: nomination.title,
    description: nomination.description ?? `Номинация «${nomination.title}» премии «Трубы Slay 2026».`,
  };
}

export default async function NominationPage({ params, searchParams }: Props) {
  const [{ ok, err }, { slug }] = await Promise.all([searchParams, params]);
  const nomination = await getNominationBySlug(slug);
  if (!nomination || nomination.is_hidden) notFound();

  const [{ phase, votingEndsAt }, user] = await Promise.all([getSettings(), getUser()]);
  // без сессии votes недоступны (RLS), поэтому гостю их и не спрашиваем
  const myVotes = user ? await getMyVotes() : new Map<string, string>();

  const open = phase === 'voting' && (!votingEndsAt || new Date(votingEndsAt) > new Date());
  const ends = endsAtText(votingEndsAt);
  const status = !open
    ? PHASE_LABEL[phase === 'voting' ? 'closed' : phase]
    : ends
      ? `${PHASE_LABEL.voting} до ${ends}`
      : PHASE_LABEL.voting;

  const myNomineeId = myVotes.get(nomination.id);

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/#nominations" className="inline-flex min-h-11 items-center text-sm text-white/45">
        ← Все номинации
      </Link>

      <h1 className="mt-2 font-display text-[clamp(1.9rem,8vw,3.4rem)] font-extrabold uppercase leading-[0.95] tracking-tight">
        {nomination.title}
      </h1>

      {nomination.description && (
        <p className="mt-3 text-base leading-relaxed text-white/60">{nomination.description}</p>
      )}

      <p className={`mt-4 inline-flex items-center gap-2 text-xs uppercase tracking-[0.12em] ${open ? 'text-neon' : 'text-white/40'}`}>
        <span className={`size-1.5 rounded-full ${open ? 'bg-neon' : 'bg-white/30'}`} />
        {status}
      </p>

      {open && user && (
        <p className="mt-3 text-sm text-white/40">
          Один голос. Передумаешь — просто выбери другого, пока голосование не закрыли.
        </p>
      )}

      <div className="mt-6 space-y-3">
        {nomination.nominees.length === 0 && (
          <p className="frame rounded-3xl p-6 text-sm text-white/50">
            {open
              ? 'Участников пока нет. Предложи первого — форма ниже, его увидят все.'
              : 'Участников пока нет. Организатор ещё собирает имена.'}
          </p>
        )}

        {nomination.nominees.map((nominee) => (
          <NomineeCard
            key={nominee.id}
            nominationId={nomination.id}
            nominee={nominee}
            userId={user?.id ?? null}
            isMine={myNomineeId === nominee.id}
            open={open}
            nextUrl={`/nomination/${nomination.slug}`}
          />
        ))}
      </div>

      {open && (
        <section id="add" className="frame mt-8 scroll-mt-24 rounded-3xl p-4 sm:p-6">
          <h2 className="font-display text-lg uppercase tracking-[0.12em]">Предложить участника</h2>
          <p className="mt-2 text-sm leading-relaxed text-white/50">
            Пока идёт голосование, добавь сюда человека сам — он сразу появится выше, его увидят
            все остальные и за него можно будет голосовать.
          </p>

          {ok === 'nominee' && (
            <p className="mt-3 rounded-2xl bg-neon/15 px-4 py-3 text-sm font-semibold text-neon">
              Добавлено! Участник уже виден всем.
            </p>
          )}
          {err && (
            <p aria-live="polite" className="mt-3 text-sm text-gold">
              {err}
            </p>
          )}

          {user ? (
            <form action={addNominee} className="mt-4">
              <input type="hidden" name="slug" value={nomination.slug} />
              <label htmlFor="nominee-title" className="text-sm text-white/60">
                Имя, пара или название ситуации
              </label>
              <input
                id="nominee-title"
                name="title"
                required
                maxLength={80}
                autoComplete="off"
                placeholder="Например, Егор Голубчиков"
                className="mt-2 w-full rounded-2xl border border-white/12 bg-white/5 px-4 py-3 text-base text-white placeholder:text-white/30 focus:border-neon/60 focus:outline-none"
              />
              <label htmlFor="nominee-desc" className="mt-4 block text-sm text-white/60">
                Чем прославился <span className="text-white/35">(необязательно)</span>
              </label>
              <textarea
                id="nominee-desc"
                name="description"
                rows={2}
                maxLength={500}
                placeholder="Пара слов о причине — другим будет понятнее, за кого голосовать"
                className="mt-2 w-full rounded-2xl border border-white/12 bg-white/5 px-4 py-3 text-base text-white placeholder:text-white/30 focus:border-neon/60 focus:outline-none"
              />
              <button
                type="submit"
                className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-neon px-6 font-semibold text-ink"
              >
                Добавить участника
              </button>
            </form>
          ) : (
            <Link
              href={`/auth?next=${encodeURIComponent(`/nomination/${nomination.slug}`)}`}
              className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-full border border-white/15 px-6 text-sm font-semibold text-white/85"
            >
              Войди, чтобы предложить участника
            </Link>
          )}
        </section>
      )}
    </main>
  );
}
