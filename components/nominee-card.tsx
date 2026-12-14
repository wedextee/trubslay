'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { playPop } from '@/lib/sound';
import { supabase } from '@/lib/supabase/client';

type Props = {
  nominationId: string;
  nominee: { id: string; title: string; description: string | null; photo_url: string | null };
  userId: string | null;
  isMine: boolean;
  open: boolean;
  nextUrl: string;
};

export function NomineeCard({ nominationId, nominee, userId, isMine, open, nextUrl }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function vote() {
    if (!userId) return;
    setBusy(true);
    setError(null);
    // один голос на номинацию: upsert перезаписывает прошлый выбор
    const { error } = await supabase
      .from('votes')
      .upsert(
        { nomination_id: nominationId, nominee_id: nominee.id, user_id: userId },
        { onConflict: 'nomination_id,user_id' },
      );
    setBusy(false);

    if (error) {
      // гонка двух быстрых тапов на одну карточку: голос уже записан, просто обновим вид
      if (error.code === '23505') {
        playPop();
        router.refresh();
        return;
      }
      setError(
        error.message.includes('rate_limited')
          ? 'Слишком часто — подожди пару секунд.'
          : error.message.includes('voting_closed')
            ? 'Голосование уже закрыто.'
            : 'Не получилось. Обнови страницу и попробуй ещё раз.',
      );
      return;
    }
    playPop();
    router.refresh();
  }

  return (
    <article className={`frame reveal rounded-3xl p-4 ${isMine ? 'vote-pop ring-1 ring-neon/60' : ''}`}>
      <div className="flex items-start gap-4">
        {nominee.photo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={nominee.photo_url}
            alt={nominee.title}
            loading="lazy"
            className="size-20 shrink-0 rounded-2xl object-cover"
          />
        ) : (
          <div className="grid size-20 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-neon/25 to-transparent font-display text-2xl text-neon">
            {nominee.title.trim().charAt(0).toUpperCase()}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <h3 className="font-display text-lg leading-tight">{nominee.title}</h3>
          {nominee.description && (
            <p className="mt-1 text-sm leading-snug text-white/60">{nominee.description}</p>
          )}
        </div>
      </div>

      <div className="mt-4">
        {!open ? (
          isMine ? (
            <p className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-neon/15 px-4 text-sm font-semibold text-neon">
              Твой голос
            </p>
          ) : null
        ) : !userId ? (
          <Link
            href={`/auth?next=${encodeURIComponent(nextUrl)}`}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-full border border-white/15 px-4 text-sm text-white/75"
          >
            Войди, чтобы голосовать
          </Link>
        ) : isMine ? (
          <p className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-neon px-4 text-sm font-semibold text-ink">
            Твой голос
          </p>
        ) : (
          <button
            type="button"
            data-no-sound="true"
            onClick={vote}
            disabled={busy}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-full border border-neon/50 px-4 text-sm font-semibold text-neon disabled:opacity-50"
          >
            {busy ? 'Записываем…' : 'Голосовать'}
          </button>
        )}

        {error && (
          <p aria-live="polite" className="mt-2 text-xs text-gold">
            {error}
          </p>
        )}
      </div>
    </article>
  );
}
