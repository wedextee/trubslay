-- «Трубы Slay» — схема, RLS, сид 20 номинаций.
-- Выполнять целиком в Supabase → SQL Editor → Run.

-- gen_random_uuid() встроен в Postgres 13+, extension не нужен

-- ── таблицы ────────────────────────────────────────────────────────────────

create table public.settings (
  id             smallint primary key default 1 check (id = 1),
  phase          text not null default 'draft'
                   check (phase in ('draft', 'voting', 'closed', 'published')),
  voting_ends_at timestamptz,
  updated_at     timestamptz not null default now()
);

create table public.nominations (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  title       text not null,
  description text,
  position    int not null default 0,
  is_hidden   boolean not null default false,
  created_at  timestamptz not null default now()
);

create table public.nominees (
  id            uuid primary key default gen_random_uuid(),
  nomination_id uuid not null references public.nominations (id) on delete cascade,
  title         text not null,
  description   text,
  photo_url     text,
  position      int not null default 0,
  -- кто добавил (только самодобавленные через сайт); админские — null. Виден только админу.
  added_by      uuid references auth.users (id) on delete set null,
  created_at    timestamptz not null default now(),
  unique (id, nomination_id)
);

create table public.votes (
  id            uuid primary key default gen_random_uuid(),
  nomination_id uuid not null,
  nominee_id    uuid not null,
  user_id       uuid not null references auth.users (id) on delete cascade,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (nomination_id, user_id),
  -- голос физически не может уйти номинанту из другой номинации
  foreign key (nominee_id, nomination_id)
    references public.nominees (id, nomination_id) on delete cascade
);

create index votes_nominee_idx on public.votes (nominee_id);

-- ── помощники ──────────────────────────────────────────────────────────────

create or replace function public.voting_open()
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce(
    (select phase = 'voting'
            and (voting_ends_at is null or voting_ends_at > now())
       from settings where id = 1),
    false);
$$;

-- лимит 1 голос / 2 секунды на аккаунт + updated_at для перезаписи голоса
create or replace function public.votes_guard()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if not public.voting_open() then
    raise exception 'voting_closed';
  end if;
  -- параллельные запросы одного человека не обходят лимит 2 секунды
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));
  if exists (
    select 1 from votes
     where user_id = new.user_id
       and updated_at > now() - interval '2 seconds'
  ) then
    raise exception 'rate_limited';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger votes_guard
  before insert or update on public.votes
  for each row execute function public.votes_guard();

-- ── RLS: наружу ничего, кроме чтения и собственных голосов ─────────────────

alter table public.settings    enable row level security;
alter table public.nominations enable row level security;
alter table public.nominees    enable row level security;
alter table public.votes       enable row level security;

create policy "settings: read" on public.settings
  for select using (true);

create policy "nominations: read visible" on public.nominations
  for select using (not is_hidden);

create policy "nominees: read visible" on public.nominees
  for select using (
    exists (select 1 from public.nominations n
             where n.id = nomination_id and not n.is_hidden)
  );

-- видно только свои голоса: счётчики нельзя вытащить из браузера
create policy "votes: read own" on public.votes
  for select using (user_id = auth.uid());

create policy "votes: insert own while voting" on public.votes
  for insert with check (user_id = auth.uid() and public.voting_open());

create policy "votes: update own while voting" on public.votes
  for update using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.voting_open());

-- insert/update/delete на nominations/nominees/settings политик нет:
-- админка ходит сервисным ключом с сервера.

-- ── гранты: RLS фильтрует строки, но сам доступ к таблицам выдаётся отдельно ──
grant usage on schema public to anon, authenticated;
grant select on public.settings, public.nominations, public.nominees to anon, authenticated;
grant select, insert, update on public.votes to authenticated;
grant all on public.settings, public.nominations, public.nominees, public.votes
  to service_role;

-- ── Storage для фото номинантов ────────────────────────────────────────────

insert into storage.buckets (id, name, public)
values ('nominees', 'nominees', true)
on conflict (id) do nothing;

-- ── сид ────────────────────────────────────────────────────────────────────

insert into public.settings (id) values (1) on conflict (id) do nothing;

insert into public.nominations (slug, title, position) values
  ('truby-king',                     'Трубы Кинг',                                 1),
  ('truby-queen',                    'Трубы Квин',                                 2),
  ('alkash-goda',                    'Алкаш года',                                 3),
  ('obizhenka-goda',                 'Обиженка года',                              4),
  ('stil-goda',                      'Стиль года',                                 5),
  ('chelovek-mem-goda',              'Человек-мем года',                           6),
  ('harizma-goda',                   'Харизма года',                               7),
  ('nefor-goda',                     'Нефор года',                                 8),
  ('sezonnyj-personazh-goda',        'Сезонный персонаж года',                     9),
  ('para-goda',                      'Пара года',                                 10),
  ('bezbashennyj-idiot-goda',        'Безбашенный идиот года',                    11),
  ('luchshij-sluchaj-v-kompanii',    'Лучший случай в компании',                  12),
  ('chelovek-moral-goda',            'Человек-мораль года',                       13),
  ('luchshij-novyj-chelovek-v-kompanii', 'Лучший новый человек в компании',       14),
  ('kachok-goda',                    'Качок года',                                15),
  ('chelovek-ya-ne-vyjdu-goda',      'Человек «я не выйду» года',                 16),
  ('chelovek-luchshe-by-ne-vyhodil-goda', 'Человек «бля, лучше бы не выходил» года', 17),
  ('dusha-kompanii-goda',            'Душа компании года',                        18),
  ('nepiyushchij-chelovek-goda',     'Непьющий человек года',                     19),
  ('ne-egor-golubchikov-goda',       'Не Егор Голубчиков года',                   20)
on conflict (slug) do nothing;
