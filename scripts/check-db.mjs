// Проверка миграции на настоящем Postgres (PGlite, WASM): схема, RLS, триггер, ограничения.
// Запуск: npm i --no-save @electric-sql/pglite && node scripts/check-db.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
const run = (sql) => db.exec(sql);
const pause = () => run('select pg_sleep(2.1)');

const sql = readFileSync(new URL('../supabase/migrations/0001_init.sql', import.meta.url), 'utf8');

// ── заглушки Supabase ───────────────────────────────────────────────────────
await run(`
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean);
  create role authenticated nologin;
  create role anon nologin;
  create role service_role nologin;
`);

// ── миграция ────────────────────────────────────────────────────────────────
await run(sql);

const one = async (q) => (await db.query(q)).rows[0];

assert.equal((await one('select count(*)::int as n from nominations')).n, 20, 'сид: 20 номинаций');
assert.equal((await one('select title from nominations where position = 1')).title, 'Трубы Кинг');
assert.equal((await one('select title from nominations where position = 20')).title, 'Не Егор Голубчиков года');
assert.equal((await one('select phase from settings where id = 1')).phase, 'draft');

// номинанты: в первой номинации двое, во второй один
const alice = '00000000-0000-0000-0000-00000000000a';
const bob = '00000000-0000-0000-0000-00000000000b';
await run(`
  insert into auth.users (id, email) values ('${alice}', 'a@x.ru'), ('${bob}', 'b@x.ru');
  insert into nominees (nomination_id, title, position)
    select id, 'Кандидат', 1 from nominations where position in (1, 2);
  insert into nominees (nomination_id, title, position)
    select id, 'Кандидат второй', 2 from nominations where position = 1;
  grant usage on schema public to authenticated;
  grant select, insert, update on public.votes to authenticated;
  grant select on public.nominations, public.nominees, public.settings to authenticated;
`);

const nom1 = (await one('select id from nominations where position = 1')).id;
const nom2 = (await one('select id from nominations where position = 2')).id;
const [cand1, cand1b] = (
  await db.query(`select id from nominees where nomination_id = '${nom1}' order by position`)
).rows.map((r) => r.id);
const cand2 = (await one(`select id from nominees where nomination_id = '${nom2}'`)).id;

async function asUser(userId, fn) {
  await db.exec(`set role authenticated; set request.jwt.claim.sub = '${userId}';`);
  try {
    return await fn();
  } finally {
    await db.exec('reset role; reset request.jwt.claim.sub;');
  }
}

async function vote(nominationId, nomineeId, userId) {
  return asUser(userId, () =>
    db.query(
      `insert into votes (nomination_id, nominee_id, user_id) values ($1, $2, $3)
       on conflict (nomination_id, user_id) do update set nominee_id = excluded.nominee_id`,
      [nominationId, nomineeId, userId],
    ),
  );
}

// 1. черновик — голосовать нельзя
await assert.rejects(() => vote(nom1, cand1, alice), /voting_closed|row-level security/);

// 2. открыли — можно
await run("update settings set phase = 'voting' where id = 1");
await vote(nom1, cand1, alice);
assert.equal((await one('select count(*)::int as n from votes')).n, 1, 'голос записан');

// 3. повторный голос через 2 секунды меняет выбор, не дублирует
await pause();
await vote(nom1, cand1b, alice);
assert.equal((await one('select count(*)::int as n from votes')).n, 1, 'голос не продублирован');
assert.equal(
  (await one('select nominee_id from votes')).nominee_id,
  cand1b,
  'голос перезаписан на другого',
);

// 4. чаще, чем раз в 2 секунды — нельзя
await assert.rejects(() => vote(nom2, cand2, alice), /rate_limited/);

// 5. голос за номинанта из чужой номинации — нельзя
await pause();
await assert.rejects(() => vote(nom1, cand2, alice), /foreign key|нарушает/);

// 6. свои голоса видны, чужие — нет
const own = await asUser(alice, () => db.query('select id from votes'));
assert.equal(own.rows.length, 1, 'свой голос виден');
const others = await asUser(bob, () => db.query('select id from votes'));
assert.equal(others.rows.length, 0, 'чужой голос не виден');
assert.equal((await one('select count(*)::int as n from votes')).n, 1, 'владелец БД видит всё');

// 7. скрытая номинация пропадает из выдачи
await run(`update nominations set is_hidden = true where id = '${nom2}'`);
const visible = await asUser(bob, () => db.query('select id from nominations'));
assert.ok(!visible.rows.some((r) => r.id === nom2), 'скрытая номинация не видна');
const hiddenNominees = await asUser(bob, () =>
  db.query(`select id from nominees where nomination_id = '${nom2}'`),
);
assert.equal(hiddenNominees.rows.length, 0, 'номинанты скрытой номинации не видны');

// 8. закрыли — голосовать нельзя, но голос остаётся
await run("update settings set phase = 'closed' where id = 1");
await assert.rejects(() => vote(nom1, cand1, alice), /voting_closed|row-level security/);
assert.equal((await one('select count(*)::int as n from votes')).n, 1, 'голос сохранился');

// 9. дедлайн в прошлом закрывает голосование даже при phase = voting
await run("update settings set phase = 'voting', voting_ends_at = now() - interval '1 hour' where id = 1");
await assert.rejects(() => vote(nom1, cand1, alice), /voting_closed|row-level security/);

console.log('OK: схема, сид, RLS, лимит 2 сек, FK, скрытые номинации, дедлайн — всё как задумано');
await db.close();
