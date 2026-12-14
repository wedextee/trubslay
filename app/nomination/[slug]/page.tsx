import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { NomineeCard } from '@/components/nominee-card';
import { getUser } from '@/lib/auth';
import { getMyVotes, getNominationBySlug, getSettings } from '@/lib/data';
import { PHASE_LABEL, endsAtText } from '@/lib/format';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const nomination = await getNominationBySlug(slug);
  if (!nomination) return { title: 'Номинация не найдена' };
  return {
    title: nomination.title,
    description: nomination.description ?? `Номинация «${nomination.title}» премии «Трубы Slay».`,
  };
}

export default async function NominationPage({ params }: Props) {
  const { slug } = await params;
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
            Участников пока нет. Организатор ещё собирает имена.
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
    </main>
  );
}
