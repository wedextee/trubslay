# Трубы Slay

Одностраничная премия компании: 20 номинаций, вход по коду на почту, один голос на номинацию,
результаты открываются одной кнопкой из админки.

Стек: Next.js 16 (App Router) + TypeScript + Tailwind 4, Supabase (Postgres, Auth, Storage),
Vercel. Всё на бесплатных тарифах, платежей и своего сервера нет.

---

## Как это работает

- **Гость** видит номинации и номинантов, но вместо кнопки голосования — «Войди, чтобы голосовать».
- **Вход**: почта → код из 6 цифр (в том же письме есть ссылка — запасной путь на телефоне).
  Новый email = регистрация, пароли не нужны.
- **Голос**: `unique(nomination_id, user_id)` в БД. Повторный голос перезаписывает прошлый,
  чаще одного раза в 2 секунды не даёт триггер в Postgres.
- **Счётчики** наружу не отдаются вообще: RLS на `votes` разрешает читать только свои строки.
  Проценты считаются на сервере сервисным ключом и уходят в браузер только после публикации.
- **Админка** `/admin` — только для `ADMIN_EMAIL`; остальным отдаётся обычная 404.

---

## 1. Локально

```bash
npm install
cp .env.example .env.local   # вписать ключи из Supabase
npm run dev                  # http://localhost:3000
```

Проверки:

```bash
npm test                             # подсчёт голосов/процентов
npm i --no-save @electric-sql/pglite # для проверки БД, если ещё нет
npm run check:db                     # миграция целиком на настоящем Postgres
```

`check:db` поднимает PGlite (Postgres в WASM), прогоняет `supabase/migrations/0001_init.sql`
и проверяет: сид 20 номинаций, запрет голосования в черновике и после закрытия, перезапись голоса,
лимит 2 секунды, запрет голоса за номинанта из чужой номинации, что чужие голоса не видны,
скрытые номинации не видны, дедлайн закрывает голосование.

---

## 2. Supabase (≈5 минут)

1. **supabase.com → New project** (free, карта не нужна). Регион — ближе к себе, пароль БД любой.
2. **SQL Editor → New query** → вставить весь файл `supabase/migrations/0001_init.sql` → Run.
   Появятся 4 таблицы, RLS-политики, триггер, 20 номинаций и bucket `nominees` для фото.
   Копировать лучше из VS Code (Ctrl+A, Ctrl+C): если гнать файл через буфер PowerShell,
   кириллица в названиях номинаций может приехать «кракозябрами». После Run проверь
   `Table Editor → nominations` — названия должны читаться.
   Если база уже была создана раньше — дополнительно выполни `supabase/migrations/0002_security.sql`:
   она добавит колонку автора самодобавленных участников и замок от обхода лимита голосов.
3. **Settings → API → API Keys**: скопировать `Project URL`, `Publishable key` (`sb_publishable_…`,
   это бывший anon) и `Secret key` (`sb_secret_…`, бывший service_role) в `.env.local`.
   Старые ключи `eyJ…` (Legacy API keys) не нужны — Supabase выключает их в 2027.
4. **Authentication → URL Configuration**:
   - Site URL: `https://твой-проект.vercel.app`
   - Redirect URLs: `https://твой-проект.vercel.app/**` и `http://localhost:3000/**`
5. **Authentication → Email Templates → Magic Link** — вписать `{{ .Token }}`, иначе кода в письме
   не будет (останется только ссылка). Минимальный шаблон:

   ```html
   <h2>Трубы Slay</h2>
   <p>Код для входа: <b style="font-size:24px;letter-spacing:4px">{{ .Token }}</b></p>
   <p>Или нажми ссылку: <a href="{{ .ConfirmationURL }}">войти</a></p>
   <p>Код живёт 10 минут. Если это не ты — просто удали письмо.</p>
   ```

6. **Authentication → Settings**: `Email OTP Expiration` = `600` (10 минут), `Email OTP Length` = `6`.
   Отключить галочку **Confirm email** — иначе регистрация ждёт подтверждения, хотя сайт их не требует
   (запись происходит по имени + почте, код приходит в тот же письме).
   Если оставить по умолчанию 8 цифр — тоже работает: поле ввода принимает 6–10.
7. **Authentication → SMTP Settings** (важно для реальной доставки, встроенный SMTP Supabase
   шлёт всего несколько писем в час):
   - Host `smtp-relay.brevo.com`, Port `587`
   - Username — логин Brevo, Password — **SMTP key** из Brevo (SMTP & API → SMTP)
   - Sender email — адрес, подтверждённый в Brevo; Sender name — «Трубы Slay»
   - В Brevo free 300 писем/день. Одна премия на 30 друзей — это меньше 100 писем.

Если SMTP не настраивать — всё равно работает: письмо придёт со встроенного SMTP, и в нём будет
кнопка-ссылка. Просто лимит около 3–4 писем в час.

### Вход через Google (Gmail) — необязательно

Кнопка «Войти через Google» на `/auth` уже в коде. Осталось включить провайдера:

1. **Google Cloud Console** (`console.cloud.google.com`) → APIs & Services → OAuth consent screen:
   тип External, название «Трубы Slay», Support/Developer email — твой. Пока статус Testing —
   вход будет работать только для адресов из списка Test users (добавь свой Gmail); для всех —
   кнопка **Publish app** на том же экране.
2. Там же → Credentials → Create credentials → OAuth client ID → тип **Web application**.
   В Authorized redirect URIs одна строка (для localhost та же — Google всегда ходит в Supabase):
   `https://tcocaeopumlaptkdiqzh.supabase.co/auth/v1/callback` (подставь свой project ref).
3. Supabase → **Authentication → Sign In / Providers → Google** → включить, вставить
   Client ID и Client secret → Save. Секреты живут только в дашборде Supabase, в git/.env их нет.
4. Проверка: `/auth` → «Войти через Google» → выбрать Gmail → возврат уже залогиненным,
   в админке имя подтянется из Google-профиля. Redirect URL сайта уже разрешены на шаге 4 выше.

---

## 3. Vercel (≈5 минут)

1. Залить репозиторий на GitHub (папка `slay-awards`). Если Git на машине нет —
   можно прямо из папки выполнить `npx vercel` и деплоить без репозитория.
2. **vercel.com → Add New → Project** → выбрать репозиторий → framework определится сам.
3. **Environment Variables** (Production + Preview):

   | Имя | Значение |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL из Supabase |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Publishable key (`sb_publishable_…`) |
   | `SUPABASE_SERVICE_ROLE_KEY` | Secret key (`sb_secret_…`, только сервер) |
   | `ADMIN_EMAIL` | твой email, можно несколько через запятую |
   | `NEXT_PUBLIC_SITE_URL` | `https://имя-проекта.vercel.app` |

4. Deploy. Получишь постоянную ссылку `https://имя-проекта.vercel.app` — её и кидаешь в чат.
5. Зайти на `https://имя-проекта.vercel.app/auth`, войти своим email, открыть `/admin`.

Telegram кэширует превью: если менял OG-картинку, кинь ссылку ещё раз с `?v=2`.
OG-картинка генерируется на билде из `app/opengraph-image.tsx` (шрифт `assets/RussoOne-Regular.ttf`,
лицензия OFL), поэтому ничего руками рисовать не надо.

---

## 4. Как вести премию

1. `/admin` → «Номинации» → «Участники» у нужной номинации.
2. Номинанты: по одному (фото файлом до 4 МБ или ссылкой) либо массово — одна строка = один
   номинант, описание после ` | `:

   ```
   Егор Голубчиков | не пришёл на свой же день рождения
   Пара: Аня и Марк | сбежали с корпората в 22:40
   ```

3. «Статус премии» → `Голосование открыто` (можно поставить дату окончания, время по Москве).
4. Внизу `/admin` — живые результаты и список проголосовавших (email, число голосов, время).
5. Когда всё закрыто: статус `Голосование закрыто`, потом `Результаты опубликованы` — только
   после этого `/results` начинает показывать победителей и проценты. Страницу и ссылку «Итоги»
   видят только админы (`ADMIN_EMAIL`); обычным пользователям `/results` отдаёт 404.

Удаление номинации удаляет её номинантов и голоса — кнопка спрашивает подтверждение.

---

## 5. Никаких секретов в репозитории

- `.env*` в `.gitignore`, в репозитории только `.env.example`.
- `SUPABASE_SERVICE_ROLE_KEY` используется исключительно в server actions и серверных
  компонентах (`lib/supabase/admin.ts`), в браузер не попадает.
- Публичный ключ (`anon`) безопасен: без сессии RLS не даст ни читать чужие голоса,
  ни писать в номинации.

## 6. Платные зависимости

Нет. `next`, `react`, `@supabase/*`, `tailwindcss` — всё с открытой лицензией;
Supabase free, Vercel Hobby, Brevo free.
