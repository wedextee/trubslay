import type { Metadata } from 'next';
import Link from 'next/link';
import { ConfirmButton } from '@/components/confirm-button';
import { getNominations, getResults, getSettings, getVoters } from '@/lib/data';
import { PHASE_LABEL, endsAtText, mskInputValue } from '@/lib/format';
import { deleteVoter, nominationAction, savePhase } from './actions';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Админка' };

const input =
  'w-full rounded-xl border border-white/12 bg-white/5 px-3 py-2 text-base text-white placeholder:text-white/30 focus:border-neon/60 focus:outline-none';
const btn =
  'inline-flex min-h-11 items-center justify-center rounded-full border border-white/15 px-4 text-sm text-white/80';
const btnNeon =
  'inline-flex min-h-11 items-center justify-center rounded-full bg-neon px-5 text-sm font-semibold text-ink';
const section = 'mt-12 scroll-mt-20';

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; err?: string }>;
}) {
  const { ok, err } = await searchParams;

  const [settings, nominations, results, voters] = await Promise.all([
    getSettings(),
    getNominations(true),
    getResults(true),
    getVoters(),
  ]);

  const totalVotes = results.reduce((sum, g) => sum + g.rows.reduce((s, r) => s + r.votes, 0), 0);

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="font-display text-2xl font-extrabold uppercase tracking-[0.1em]">Админка</h1>
      <p className="mt-2 text-sm text-white/50">
        {PHASE_LABEL[settings.phase]} · голосов: {totalVotes} · участников: {voters.length}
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

      {/* ── статус ─────────────────────────────────────────────────────── */}
      <section id="status" className={section}>
        <h2 className="font-display text-lg uppercase tracking-[0.12em] text-white/70">Статус премии</h2>
        <form action={savePhase} className="frame mt-4 space-y-3 rounded-3xl p-4">
          <label className="block text-sm text-white/60">
            Этап
            <select name="phase" defaultValue={settings.phase} className={`mt-2 ${input}`}>
              <option value="draft">Черновик — сайт открыт, голосовать нельзя</option>
              <option value="voting">Голосование открыто</option>
              <option value="closed">Голосование закрыто</option>
              <option value="published">Результаты опубликованы</option>
            </select>
          </label>

          <label className="block text-sm text-white/60">
            Голосование до (по Москве, можно оставить пустым)
            <input
              type="datetime-local"
              name="voting_ends_at"
              defaultValue={mskInputValue(settings.votingEndsAt)}
              className={`mt-2 ${input}`}
            />
          </label>

          {settings.votingEndsAt && (
            <p className="text-xs text-white/35">Сейчас стоит: {endsAtText(settings.votingEndsAt)}</p>
          )}

          <button type="submit" className={btnNeon}>
            Сохранить статус
          </button>
        </form>
      </section>

      {/* ── живые результаты ───────────────────────────────────────────── */}
      <section id="results" className={section}>
        <h2 className="font-display text-lg uppercase tracking-[0.12em] text-white/70">Живые результаты</h2>
        <p className="mt-1 text-xs text-white/35">
          Видно только тебе — до публикации наружу ничего не уходит.
        </p>
        <div className="mt-4 space-y-2">
          {results.map((g) => {
            const votes = g.rows.reduce((s, r) => s + r.votes, 0);
            return (
              <details key={g.id} className="frame rounded-2xl px-4 py-3">
                <summary className="flex cursor-pointer items-center justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate">
                    {g.title}
                    {g.is_hidden && <span className="ml-2 text-xs text-gold">скрыта</span>}
                  </span>
                  <span className="shrink-0 text-xs text-white/40">{votes} гол.</span>
                </summary>
                <ul className="mt-3 space-y-1 text-sm">
                  {g.rows.length === 0 && <li className="text-white/35">номинантов нет</li>}
                  {g.rows.map((r, i) => (
                    <li key={r.nomineeId} className="flex items-baseline justify-between gap-3">
                      <span className={`min-w-0 truncate ${i === 0 && r.votes > 0 ? 'text-gold' : 'text-white/70'}`}>
                        {r.title}
                      </span>
                      <span className="shrink-0 text-xs text-white/40">
                        {r.votes} · {r.pct}%
                      </span>
                    </li>
                  ))}
                </ul>
              </details>
            );
          })}
        </div>
      </section>

      {/* ── номинации ──────────────────────────────────────────────────── */}
      <section id="nominations" className={section}>
        <h2 className="font-display text-lg uppercase tracking-[0.12em] text-white/70">Номинации</h2>

        <form action={nominationAction} className="mt-4 flex gap-2">
          <input type="hidden" name="intent" value="create" />
          <input name="title" placeholder="Новая номинация" className={input} />
          <button type="submit" className={btn}>
            Добавить
          </button>
        </form>

        <div className="mt-3 space-y-2">
          {nominations.map((n) => (
            <form key={n.id} action={nominationAction} className="frame rounded-2xl p-3">
              <input type="hidden" name="id" value={n.id} />
              <div className="flex min-w-0 gap-2">
                <input
                  name="title"
                  defaultValue={n.title}
                  className={`${input} min-w-0 flex-1`}
                  aria-label="Название"
                />
                <input
                  name="position"
                  type="number"
                  defaultValue={n.position}
                  className="w-20 shrink-0 rounded-xl border border-white/12 bg-white/5 px-3 py-2 text-base text-white placeholder:text-white/30 focus:border-neon/60 focus:outline-none"
                  aria-label="Порядок"
                />
              </div>
              <input
                name="description"
                defaultValue={n.description ?? ''}
                placeholder="Описание (необязательно)"
                className={`mt-2 ${input}`}
              />
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <label className="inline-flex min-h-11 items-center gap-2 text-xs text-white/50">
                  <input
                    type="checkbox"
                    name="is_hidden"
                    defaultChecked={n.is_hidden}
                    className="size-4 accent-neon"
                  />
                  скрыта
                </label>
                <Link href={`/admin/n/${n.id}`} className={btn}>
                  Участники · {n.nominees?.[0]?.count ?? 0}
                </Link>
                <button type="submit" name="intent" value="update" className={btn}>
                  Сохранить
                </button>
                <ConfirmButton
                  value="delete"
                  message={`Удалить «${n.title}» вместе с номинантами и голосами?`}
                  className="inline-flex min-h-11 items-center px-2 text-sm text-gold/80"
                >
                  Удалить
                </ConfirmButton>
              </div>
            </form>
          ))}
        </div>
      </section>

      {/* ── кто голосовал ──────────────────────────────────────────────── */}
      <section id="voters" className={section}>
        <h2 className="font-display text-lg uppercase tracking-[0.12em] text-white/70">Кто голосовал</h2>
        <div className="frame mt-4 overflow-x-auto rounded-2xl">
          <table className="w-full text-left text-sm">
            <thead className="bg-white/5 text-xs uppercase tracking-wide text-white/40">
              <tr>
                <th className="px-4 py-3 font-normal">Имя</th>
                <th className="px-3 py-3 font-normal">Email</th>
                <th className="px-3 py-3 font-normal">Голосов</th>
                <th className="px-3 py-3 font-normal">Последний</th>
                <th className="px-2 py-3" />
              </tr>
            </thead>
            <tbody>
              {voters.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-4 text-white/35">
                    Пока никто не голосовал.
                  </td>
                </tr>
              )}
              {voters.map((v) => (
                <tr key={v.id} className="border-t border-white/5">
                  <td className="whitespace-nowrap px-4 py-3 text-white/80">{v.name}</td>
                  <td className="max-w-[14rem] truncate px-3 py-3 text-white/50">{v.email}</td>
                  <td className="px-3 py-3 text-white/50">{v.votes}</td>
                  <td className="whitespace-nowrap px-3 py-3 text-xs text-white/40">
                    {endsAtText(v.lastAt)}
                  </td>
                  <td className="px-2 py-3 text-right">
                    <form action={deleteVoter}>
                      <input type="hidden" name="id" value={v.id} />
                      <ConfirmButton
                        value="delete"
                        message={`Удалить аккаунт ${v.email}? Его голоса тоже исчезнут.`}
                        className="inline-flex min-h-11 items-center px-2 text-sm text-gold/80"
                      >
                        Удалить
                      </ConfirmButton>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6">
          <h3 className="font-display text-base uppercase tracking-[0.12em] text-white/70">
            Голоса и добавленные номинанты по пользователям
          </h3>
          <p className="mt-1 text-xs text-white/35">
            Раскрой карточку пользователя, чтобы увидеть номинации, выбор и добавленных им людей.
            Данные видны только администраторам.
          </p>

          <div className="mt-4 space-y-2">
            {voters.length === 0 && (
              <p className="frame rounded-2xl px-4 py-4 text-sm text-white/40">
                Пока нет ни голосов, ни добавленных пользователями номинантов.
              </p>
            )}

            {voters.map((v) => (
              <details key={v.id} className="frame rounded-2xl px-4 py-3">
                <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  <span className="font-semibold text-white/85">{v.name}</span>
                  <span className="max-w-full truncate text-white/45">{v.email}</span>
                  <span className="ml-auto shrink-0 text-xs text-white/40">
                    голосов: {v.votes} · добавлено: {v.additions.length}
                  </span>
                </summary>

                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <section>
                    <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-neon">
                      За кого проголосовал
                    </h4>
                    {v.choices.length === 0 ? (
                      <p className="mt-2 text-sm text-white/35">Голосов пока нет.</p>
                    ) : (
                      <ul className="mt-2 space-y-1.5 text-sm">
                        {v.choices.map((choice, index) => (
                          <li key={`${choice.nominationTitle}-${choice.nomineeTitle}-${index}`}>
                            <span className="text-white/45">{choice.nominationTitle}: </span>
                            <span className="text-white/85">{choice.nomineeTitle}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>

                  <section>
                    <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-gold">
                      Каких номинантов добавил
                    </h4>
                    {v.additions.length === 0 ? (
                      <p className="mt-2 text-sm text-white/35">
                        Сам никого не добавлял — добавлял только админ.
                      </p>
                    ) : (
                      <ul className="mt-2 space-y-1.5 text-sm">
                        {v.additions.map((addition, index) => (
                          <li key={`${addition.nominationTitle}-${addition.nomineeTitle}-${index}`}>
                            <span className="text-white/45">{addition.nominationTitle}: </span>
                            <span className="text-white/85">{addition.nomineeTitle}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
