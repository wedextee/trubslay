import { createClient } from '@/lib/supabase/server';
import { adminClient } from '@/lib/supabase/admin';
import { tallyVotes, type Tally } from '@/lib/rank';
import type { Phase } from '@/lib/format';

export type Settings = { phase: Phase; votingEndsAt: string | null };

export async function getSettings(): Promise<Settings> {
  const { data } = await adminClient()
    .from('settings')
    .select('phase, voting_ends_at')
    .eq('id', 1)
    .single();
  return {
    phase: (data?.phase ?? 'draft') as Phase,
    votingEndsAt: data?.voting_ends_at ?? null,
  };
}

export type NominationRow = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  position: number;
  is_hidden: boolean;
  nominees: { count: number }[];
};

/** Все номинации по порядку. includeHidden — для админки. */
export async function getNominations(includeHidden = false): Promise<NominationRow[]> {
  const { data } = await adminClient()
    .from('nominations')
    .select('id, slug, title, description, position, is_hidden, nominees(count)')
    .order('position')
    .order('created_at');
  const rows = (data ?? []) as NominationRow[];
  return includeHidden ? rows : rows.filter((n) => !n.is_hidden);
}

export type Nominee = {
  id: string;
  title: string;
  description: string | null;
  photo_url: string | null;
  position: number;
  /** кто добавил через сайт; у админских — null. Показывается только в админке. */
  added_by?: string | null;
};

export async function getNominationBySlug(slug: string) {
  const db = adminClient();
  const { data: nomination } = await db
    .from('nominations')
    .select('id, slug, title, description, is_hidden')
    .eq('slug', slug)
    .maybeSingle();
  if (!nomination) return null;
  return { ...nomination, nominees: await nomineesOf(nomination.id) };
}

export async function getNominationById(id: string) {
  const db = adminClient();
  const { data: nomination } = await db
    .from('nominations')
    .select('id, slug, title, description, is_hidden')
    .eq('id', id)
    .maybeSingle();
  if (!nomination) return null;
  return { ...nomination, nominees: await nomineesOf(id) };
}

async function nomineesOf(nominationId: string): Promise<Nominee[]> {
  const { data } = await adminClient()
    .from('nominees')
    .select('id, title, description, photo_url, position, added_by')
    .eq('nomination_id', nominationId)
    .order('position')
    .order('created_at');
  return (data ?? []) as Nominee[];
}

/** Свои голоса — читаются клиентом пользователя, поэтому RLS гарантирует «только свои». */
export async function getMyVotes(): Promise<Map<string, string>> {
  const supabase = await createClient();
  const { data } = await supabase.from('votes').select('nomination_id, nominee_id');
  return new Map((data ?? []).map((v) => [v.nomination_id, v.nominee_id]));
}

export type ResultRow = Tally & { title: string; description: string | null; photo_url: string | null };
export type ResultGroup = {
  id: string;
  slug: string;
  title: string;
  is_hidden: boolean;
  rows: ResultRow[];
};

/** Живые результаты: голоса + проценты. Публично отдаётся только при phase = published. */
export async function getResults(includeHidden = false): Promise<ResultGroup[]> {
  const db = adminClient();
  const [{ data: nominations }, { data: nominees }, { data: votes }] = await Promise.all([
    db.from('nominations').select('id, slug, title, is_hidden, position').order('position').order('created_at'),
    db.from('nominees').select('id, nomination_id, title, description, photo_url').order('position').order('created_at'),
    db.from('votes').select('nominee_id, nomination_id'),
  ]);

  const votedByNomination = new Map<string, string[]>();
  for (const v of votes ?? []) {
    const list = votedByNomination.get(v.nomination_id) ?? [];
    list.push(v.nominee_id);
    votedByNomination.set(v.nomination_id, list);
  }

  return ((nominations ?? []) as Omit<ResultGroup, 'rows'>[])
    .filter((n) => includeHidden || !n.is_hidden)
    .map((n) => {
      const mine = ((nominees ?? []) as (Nominee & { nomination_id: string })[]).filter(
        (x) => x.nomination_id === n.id,
      );
      const rows = tallyVotes(
        mine.map((m) => m.id),
        votedByNomination.get(n.id) ?? [],
      ).map((t) => {
        const nominee = mine.find((m) => m.id === t.nomineeId)!;
        return { ...t, title: nominee.title, description: nominee.description, photo_url: nominee.photo_url };
      });
      return { ...n, rows };
    });
}

export type Voter = {
  id: string;
  name: string;
  email: string;
  votes: number;
  lastAt: string;
};

/** Кто голосовал — для модерации накрутки. */
export async function getVoters(): Promise<Voter[]> {
  const db = adminClient();
  const [{ data: votes }, { data: users }] = await Promise.all([
    db.from('votes').select('user_id, updated_at'),
    db.auth.admin.listUsers({ page: 1, perPage: 1000 }),
  ]);

  const people = new Map((users?.users ?? []).map((u) => [u.id, u]));
  const byUser = new Map<string, Voter>();

  for (const v of votes ?? []) {
    const person = people.get(v.user_id);
    const row = byUser.get(v.user_id) ?? {
      id: v.user_id,
      // Google отдаёт имя в full_name/name/given_name, почтовый вход — в name
      name:
        String(
          person?.user_metadata?.name ||
            person?.user_metadata?.full_name ||
            person?.user_metadata?.given_name ||
            '',
        ) || '—',
      email: person?.email ?? v.user_id,
      votes: 0,
      lastAt: v.updated_at,
    };
    row.votes += 1;
    if (v.updated_at > row.lastAt) row.lastAt = v.updated_at;
    byUser.set(v.user_id, row);
  }

  return [...byUser.values()].sort((a, b) => (a.lastAt < b.lastAt ? 1 : -1));
}
