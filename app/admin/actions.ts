'use server';

import { revalidatePath } from 'next/cache';
import { notFound, redirect } from 'next/navigation';
import { getUser, isAdmin } from '@/lib/auth';
import { mskInputToIso } from '@/lib/format';
import { slugify } from '@/lib/slug';
import { adminClient } from '@/lib/supabase/admin';

const PHASES: readonly string[] = ['draft', 'voting', 'closed', 'published'];

async function guard() {
  const user = await getUser();
  if (!isAdmin(user?.email)) notFound();
  return user;
}

function str(formData: FormData, key: string) {
  return String(formData.get(key) ?? '').trim();
}

function fail(to: string, message: string): never {
  redirect(`${to}?err=${encodeURIComponent(message)}`);
}

/* ── статус премии ─────────────────────────────────────────────────────── */

export async function savePhase(formData: FormData) {
  await guard();

  const phase = str(formData, 'phase');
  if (!PHASES.includes(phase)) fail('/admin', 'Неизвестный статус');

  const { error } = await adminClient()
    .from('settings')
    .update({
      phase,
      voting_ends_at: mskInputToIso(str(formData, 'voting_ends_at')),
      updated_at: new Date().toISOString(),
    })
    .eq('id', 1);

  if (error) fail('/admin', error.message);
  revalidatePath('/');
  revalidatePath('/results');
  redirect('/admin?ok=phase#status');
}

/* ── аккаунты ──────────────────────────────────────────────────────────── */

/** Удаление второго аккаунта человека: голоса уходят вместе с ним (on delete cascade). */
export async function deleteVoter(formData: FormData) {
  const me = await guard();
  const id = str(formData, 'id');
  if (!id) fail('/admin', 'Не понял, кого удалять');
  if (id === me?.id) fail('/admin', 'Это твой аккаунт — его не удаляю');

  const { error } = await adminClient().auth.admin.deleteUser(id);
  if (error) fail('/admin', error.message);
  redirect('/admin?ok=voter#voters');
}

/* ── номинации ─────────────────────────────────────────────────────────── */

export async function nominationAction(formData: FormData) {
  await guard();

  const db = adminClient();
  const intent = str(formData, 'intent');
  const id = str(formData, 'id');

  if (intent === 'create') {
    const title = str(formData, 'title');
    if (!title) fail('/admin', 'У номинации должно быть название');

    const base = slugify(title);
    const { data: existing } = await db.from('nominations').select('slug').like('slug', `${base}%`);
    const taken = new Set((existing ?? []).map((r) => r.slug as string));
    let slug = base;
    for (let i = 2; taken.has(slug); i++) slug = `${base}-${i}`;

    const { data: last } = await db
      .from('nominations')
      .select('position')
      .order('position', { ascending: false })
      .limit(1)
      .maybeSingle();

    const { error } = await db
      .from('nominations')
      .insert({ title, slug, position: (last?.position ?? 0) + 1 });
    if (error) fail('/admin', error.message);

    revalidatePath('/');
    redirect('/admin?ok=create#nominations');
  }

  if (intent === 'update') {
    const { error } = await db
      .from('nominations')
      .update({
        title: str(formData, 'title') || undefined,
        description: str(formData, 'description') || null,
        position: Number(str(formData, 'position')) || 0,
        is_hidden: formData.get('is_hidden') === 'on',
      })
      .eq('id', id);
    if (error) fail('/admin', error.message);

    revalidatePath('/');
    redirect('/admin?ok=update#nominations');
  }

  if (intent === 'delete') {
    const { error } = await db.from('nominations').delete().eq('id', id);
    if (error) fail('/admin', error.message);

    revalidatePath('/');
    redirect('/admin?ok=delete#nominations');
  }

  redirect('/admin');
}

/* ── номинанты ─────────────────────────────────────────────────────────── */

type Upload = { url: string } | { error: string };

async function uploadPhoto(file: File, nominationId: string): Promise<Upload> {
  if (!file.type.startsWith('image/')) return { error: 'Нужна картинка: jpg, png или webp.' };
  if (file.size > 4 * 1024 * 1024) return { error: 'Фото больше 4 МБ — сожми и попробуй снова.' };

  const db = adminClient();
  const ext = (file.name.split('.').pop() ?? 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const path = `${nominationId}/${crypto.randomUUID()}.${ext}`;

  const { error } = await db.storage.from('nominees').upload(path, file, { contentType: file.type });
  if (error) return { error: `Storage: ${error.message}` };

  return { url: db.storage.from('nominees').getPublicUrl(path).data.publicUrl };
}

async function nextPosition(nominationId: string) {
  const { data } = await adminClient()
    .from('nominees')
    .select('position')
    .eq('nomination_id', nominationId)
    .order('position', { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data?.position ?? 0) + 1;
}

export async function nomineeAction(formData: FormData) {
  await guard();

  const db = adminClient();
  const intent = str(formData, 'intent');
  const nominationId = str(formData, 'nomination_id');
  const back = `/admin/n/${nominationId}`;
  if (!nominationId) fail('/admin', 'Потерялась номинация');

  if (intent === 'create') {
    const title = str(formData, 'title');
    if (!title) fail(back, 'Нужно имя или название');

    let photo_url = str(formData, 'photo_url') || null;
    const file = formData.get('photo');
    if (file instanceof File && file.size > 0) {
      const uploaded = await uploadPhoto(file, nominationId);
      if ('error' in uploaded) fail(back, uploaded.error);
      photo_url = uploaded.url;
    }

    const { error } = await db.from('nominees').insert({
      nomination_id: nominationId,
      title,
      description: str(formData, 'description') || null,
      photo_url,
      position: Number(str(formData, 'position')) || (await nextPosition(nominationId)),
    });
    if (error) fail(back, error.message);

    revalidatePath('/');
    redirect(`${back}?ok=create`);
  }

  if (intent === 'bulk') {
    const lines = String(formData.get('lines') ?? '')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) fail(back, 'Пусто — вставь строки');

    let position = await nextPosition(nominationId);
    const rows = lines.map((line) => {
      const [title, ...rest] = line.split('|');
      return {
        nomination_id: nominationId,
        title: title.trim(),
        description: rest.join('|').trim() || null,
        position: position++,
      };
    });

    const { error } = await db.from('nominees').insert(rows);
    if (error) fail(back, error.message);

    revalidatePath('/');
    redirect(`${back}?ok=bulk#list`);
  }

  if (intent === 'update') {
    const id = str(formData, 'id');
    const patch: Record<string, unknown> = {
      title: str(formData, 'title') || undefined,
      description: str(formData, 'description') || null,
      position: Number(str(formData, 'position')) || 0,
    };

    let photo_url = str(formData, 'photo_url');
    const file = formData.get('photo');
    if (file instanceof File && file.size > 0) {
      const uploaded = await uploadPhoto(file, nominationId);
      if ('error' in uploaded) fail(back, uploaded.error);
      photo_url = uploaded.url;
    }
    if (photo_url) patch.photo_url = photo_url;

    const { error } = await db.from('nominees').update(patch).eq('id', id);
    if (error) fail(back, error.message);

    revalidatePath('/');
    redirect(`${back}?ok=update#list`);
  }

  if (intent === 'delete') {
    const { error } = await db.from('nominees').delete().eq('id', str(formData, 'id'));
    if (error) fail(back, error.message);

    revalidatePath('/');
    redirect(`${back}?ok=delete#list`);
  }

  redirect(back);
}
