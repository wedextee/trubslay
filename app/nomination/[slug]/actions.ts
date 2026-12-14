'use server';

import { revalidatePath } from 'next/cache';
import { notFound, redirect } from 'next/navigation';
import { getUser } from '@/lib/auth';
import { getSettings } from '@/lib/data';
import { adminClient } from '@/lib/supabase/admin';

function fail(slug: string, message: string): never {
  redirect(`/nomination/${slug}?err=${encodeURIComponent(message)}#add`);
}

/** Участника добавляет залогиненный человек, пока голосование открыто. Виден всем сразу. */
export async function addNominee(formData: FormData) {
  const slug = String(formData.get('slug') ?? '').trim();
  if (!slug) notFound();

  const back = `/nomination/${slug}`;
  const user = await getUser();
  if (!user) redirect(`/auth?next=${encodeURIComponent(back)}`);

  const title = String(formData.get('title') ?? '').trim().replace(/\s+/g, ' ');
  const description = String(formData.get('description') ?? '').trim();
  if (!title) fail(slug, 'Впиши имя или название участника.');
  if (title.length > 80) fail(slug, 'Слишком длинно — дай имя покороче (до 80 букв).');
  if (description.length > 500) fail(slug, 'Описание слишком длинное (до 500 букв).');

  const { phase, votingEndsAt } = await getSettings();
  const open = phase === 'voting' && (!votingEndsAt || new Date(votingEndsAt) > new Date());
  if (!open) fail(slug, 'Голосование закрыто — новых участников уже не добавляем.');

  const db = adminClient();
  const { data: nomination } = await db
    .from('nominations')
    .select('id, is_hidden')
    .eq('slug', slug)
    .maybeSingle();
  if (!nomination || nomination.is_hidden) notFound();

  const { data: existing } = await db
    .from('nominees')
    .select('title, position')
    .eq('nomination_id', nomination.id);
  const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
  if ((existing ?? []).some((n) => norm(n.title) === norm(title))) {
    fail(slug, 'Такой участник уже есть в этой номинации.');
  }

  // лимит от спама: не больше 5 добавлений за час от одного человека
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count } = await db
    .from('nominees')
    .select('id', { count: 'exact', head: true })
    .eq('added_by', user.id)
    .gte('created_at', hourAgo);
  if ((count ?? 0) >= 5) {
    fail(slug, 'Ты уже добавил 5 участников за час. Подожди немного — потом можно ещё.');
  }

  const position = Math.max(0, ...(existing ?? []).map((n) => n.position ?? 0)) + 1;
  const { error } = await db.from('nominees').insert({
    nomination_id: nomination.id,
    title,
    description: description || null,
    position,
    added_by: user.id,
  });
  if (error) fail(slug, 'Не получилось добавить. Попробуй ещё раз.');

  revalidatePath(back);
  revalidatePath('/');
  redirect(`${back}?ok=nominee#add`);
}
