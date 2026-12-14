import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ConfirmButton } from '@/components/confirm-button';
import { getNominationById, getVoters } from '@/lib/data';
import { nomineeAction } from '../../actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Номинанты' };

const input =
  'w-full rounded-xl border border-white/12 bg-white/5 px-3 py-2 text-base text-white placeholder:text-white/30 focus:border-neon/60 focus:outline-none';
const btn =
  'inline-flex min-h-11 items-center justify-center rounded-full border border-white/15 px-4 text-sm text-white/80';
const btnNeon =
  'inline-flex min-h-11 items-center justify-center rounded-full bg-neon px-5 text-sm font-semibold text-ink';

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; err?: string }>;
};

export default async function AdminNomineesPage({ params, searchParams }: Props) {
  const [{ id }, { ok, err }] = await Promise.all([params, searchParams]);
  const nomination = await getNominationById(id);
  if (!nomination) notFound();

  // имена авторов самодобавленных участников — только здесь, в админке
  const authors = new Map((await getVoters()).map((v) => [v.id, v.name]));
  const authorLabel = (uid?: string | null) =>
    uid ? (authors.get(uid) ?? uid.slice(0, 8)) : 'добавил админ';

  const emptyKey = ok ?? '';

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/admin#nominations" className="inline-flex min-h-11 items-center text-sm text-white/45">
        ← Админка
      </Link>

      <h1 className="mt-1 font-display text-2xl font-extrabold uppercase leading-tight">
        {nomination.title}
      </h1>
      <p className="mt-2 text-xs text-white/35">
        /nomination/{nomination.slug}
        {nomination.is_hidden && <span className="ml-2 text-gold">скрыта с сайта</span>}
      </p>

      {err && (
        <p className="mt-5 rounded-2xl border border-gold/40 bg-gold/10 px-4 py-3 text-sm text-gold">
          {err}
        </p>
      )}
      {ok && (
        <p className="mt-5 rounded-2xl border border-neon/30 bg-neon/10 px-4 py-3 text-sm text-neon">
          Сохранено
        </p>
      )}

      {/* ── добавить одного ────────────────────────────────────────────── */}
      <section className="mt-8">
        <h2 className="font-display text-lg uppercase tracking-[0.12em] text-white/70">Добавить номинанта</h2>

        <form key={`add-${emptyKey}`} action={nomineeAction} className="frame mt-4 space-y-2 rounded-3xl p-4">
          <input type="hidden" name="nomination_id" value={nomination.id} />
          <input type="hidden" name="intent" value="create" />

          <input name="title" required placeholder="Имя, пара или название ситуации" className={input} />
          <textarea
            name="description"
            rows={2}
            placeholder="Короткое описание: история, прикол (необязательно)"
            className={input}
          />
          <div className="flex flex-col gap-2 sm:flex-row">
            <input name="photo_url" placeholder="Ссылка на фото (необязательно)" className={input} />
            <input
              type="file"
              name="photo"
              accept="image/*"
              className={`${input} file:mr-2 file:rounded-full file:border-0 file:bg-neon/20 file:px-3 file:py-1 file:text-xs file:text-neon`}
            />
          </div>
          <div className="flex items-center gap-2">
            <input
              name="position"
              type="number"
              placeholder="Порядок"
              className={`${input} w-28 shrink-0`}
              aria-label="Порядок"
            />
            <button type="submit" className={btnNeon}>
              Добавить
            </button>
          </div>
          <p className="text-xs text-white/30">Фото до 4 МБ или ссылка. Порядок можно не указывать — добавится в конец.</p>
        </form>
      </section>

      {/* ── массово ────────────────────────────────────────────────────── */}
      <section className="mt-8">
        <h2 className="font-display text-lg uppercase tracking-[0.12em] text-white/70">Массово</h2>
        <form key={`bulk-${emptyKey}`} action={nomineeAction} className="frame mt-4 space-y-2 rounded-3xl p-4">
          <input type="hidden" name="nomination_id" value={nomination.id} />
          <input type="hidden" name="intent" value="bulk" />
          <textarea
            name="lines"
            rows={5}
            required
            placeholder={'Егор Голубчиков | не пришёл на свой же день рождения\nПара: Аня и Марк | сбежали с корпората в 22:40'}
            className={`${input} font-mono text-sm`}
          />
          <button type="submit" className={btn}>
            Добавить строки
          </button>
          <p className="text-xs text-white/30">
            Одна строка = один номинант. Описание после « | » — необязательно.
          </p>
        </form>
      </section>

      {/* ── список ─────────────────────────────────────────────────────── */}
      <section id="list" className="mt-8 scroll-mt-20">
        <h2 className="font-display text-lg uppercase tracking-[0.12em] text-white/70">
          Номинанты · {nomination.nominees.length}
        </h2>

        <div className="mt-4 space-y-2">
          {nomination.nominees.length === 0 && (
            <p className="frame rounded-2xl p-4 text-sm text-white/40">Пока пусто.</p>
          )}

          {nomination.nominees.map((n) => (
            <details key={n.id} className="frame rounded-2xl px-3 py-2">
              <summary className="flex min-h-11 cursor-pointer items-center gap-3">
                {n.photo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={n.photo_url} alt="" className="size-9 shrink-0 rounded-lg object-cover" />
                ) : (
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-neon/15 text-xs text-neon">
                    {n.position}
                  </span>
                )}
                <span className="min-w-0 truncate text-sm">{n.title}</span>
                <span className="ml-auto shrink-0 text-xs text-white/30">
                  {authorLabel(n.added_by)} · #{n.position}
                </span>
              </summary>

              <form action={nomineeAction} className="mt-3 space-y-2">
                <input type="hidden" name="nomination_id" value={nomination.id} />
                <input type="hidden" name="id" value={n.id} />

                <input name="title" defaultValue={n.title} className={input} aria-label="Название" />
                <textarea
                  name="description"
                  rows={2}
                  defaultValue={n.description ?? ''}
                  className={input}
                  aria-label="Описание"
                />
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    name="photo_url"
                    defaultValue={n.photo_url ?? ''}
                    placeholder="Ссылка на фото"
                    className={input}
                  />
                  <input
                    type="file"
                    name="photo"
                    accept="image/*"
                    className={`${input} file:mr-2 file:rounded-full file:border-0 file:bg-neon/20 file:px-3 file:py-1 file:text-xs file:text-neon`}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    name="position"
                    type="number"
                    defaultValue={n.position}
                    className={`${input} w-24 shrink-0`}
                    aria-label="Порядок"
                  />
                  <button type="submit" name="intent" value="update" className={btn}>
                    Сохранить
                  </button>
                  <ConfirmButton
                    value="delete"
                    message={`Удалить «${n.title}»?`}
                    className="inline-flex min-h-11 items-center px-2 text-sm text-gold/80"
                  >
                    Удалить
                  </ConfirmButton>
                </div>
              </form>
            </details>
          ))}
        </div>
      </section>
    </main>
  );
}
