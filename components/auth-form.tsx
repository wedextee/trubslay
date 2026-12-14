'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';

const field =
  'mt-2 w-full rounded-2xl border border-white/12 bg-white/5 px-4 py-3 text-base text-white placeholder:text-white/30 focus:border-neon/60 focus:outline-none';
const primary =
  'mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-neon px-6 font-semibold text-ink disabled:opacity-50';

function ruError(message: string) {
  if (/expired|invalid/i.test(message)) return 'Код неверный или истёк. Проверь цифры или запроси новый.';
  if (/rate|only request this after|too many/i.test(message))
    return 'Слишком часто. Подожди минуту и попробуй снова.';
  if (/email/i.test(message)) return 'Похоже, с этим email что-то не так. Проверь адрес.';
  return 'Не получилось. Попробуй ещё раз.';
}

export function AuthForm({ next }: { next: string }) {
  const router = useRouter();
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  // В этом же браузере подставляем имя и почту после прошлого входа (код не сохраняем).
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('slay-auth-profile') ?? 'null') as
        | { name?: string; email?: string }
        | null;
      if (saved?.name) setName(saved.name);
      if (saved?.email) setEmail(saved.email);
    } catch {
      // повреждённая запись просто игнорируется
    }
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    if (cooldown > 0) return;
    setBusy(true);
    setError(null);

    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        shouldCreateUser: true,
        data: { name: name.trim() },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });

    setBusy(false);
    if (error) {
      setError(ruError(error.message));
      return;
    }
    setStep('code');
    setCooldown(60);
  }

  async function signInWithGoogle() {
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
      },
    });
    if (error) {
      setBusy(false);
      setError(
        /provider|unsupported/i.test(error.message)
          ? 'Вход через Google ещё не включён (Supabase → Authentication → Providers → Google).'
          : 'Не получилось войти через Google. Попробуй почту с кодом.',
      );
    }
    // успех: браузер сам уйдёт на Google и вернётся в /auth/callback
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);

    const { error } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: code.trim(),
      type: 'email',
    });

    setBusy(false);
    if (error) {
      setError(ruError(error.message));
      return;
    }
    // имя пишем уже в сессию: signInWithOtp сохраняет metadata только новым пользователям
    if (name.trim()) await supabase.auth.updateUser({ data: { name: name.trim() } });
    try {
      localStorage.setItem(
        'slay-auth-profile',
        JSON.stringify({ name: name.trim(), email: email.trim().toLowerCase() }),
      );
    } catch {
      // приватный режим — автоподстановка просто не сохранится
    }
    router.replace(next);
    router.refresh();
  }

  if (step === 'email') {
    return (
      <>
        <button
          type="button"
          onClick={signInWithGoogle}
          disabled={busy}
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-white/20 bg-white px-6 font-semibold text-black disabled:opacity-50"
        >
          <span aria-hidden className="font-display text-lg leading-none">G</span>
          {busy ? 'Уходим в Google…' : 'Войти через Google'}
        </button>
        <p className="mt-4 flex items-center gap-3 text-xs text-white/35">
          <span className="h-px flex-1 bg-white/10" />или по почте<span className="h-px flex-1 bg-white/10" />
        </p>
        <form onSubmit={sendCode} className="mt-4">
        <label htmlFor="name" className="text-sm text-white/60">
          Как тебя зовут
        </label>
        <input
          id="name"
          required
          maxLength={40}
          autoComplete="nickname"
          placeholder="Имя или ник"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={field}
        />
        <p className="mt-1 text-xs text-white/35">
          Видно только админу — в списке «Кто голосовал».
        </p>

        <label htmlFor="email" className="mt-4 block text-sm text-white/60">
          Почта
        </label>
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          inputMode="email"
          placeholder="ty@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={field}
        />
        <button type="submit" disabled={busy} className={primary}>
          {busy ? 'Отправляем…' : 'Получить код'}
        </button>
        {error && (
          <p aria-live="polite" className="mt-3 text-sm text-gold">
            {error}
          </p>
        )}
        <p className="mt-4 text-xs leading-relaxed text-white/35">
          Новый email — сразу регистрация, пароль не нужен. В письме придёт код — введи его на
          следующем шаге. Если письмо не пришло, проверь папку «Спам».
        </p>
        </form>
      </>
    );
  }

  return (
    <form onSubmit={verify}>
      <p className="text-sm text-white/60">
        Код отправлен на <span className="text-white">{email}</span>
      </p>
      <p className="mt-2 text-xs leading-relaxed text-white/40">
        Если письмо не пришло в течение пары минут, проверь папку «Спам» — код может быть там.
      </p>
      <label htmlFor="code" className="mt-4 block text-sm text-white/60">
        Код из письма
      </label>
      <input
        id="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]*"
        maxLength={10}
        required
        placeholder="000000"
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
        className={`${field} text-center font-display text-2xl tracking-[0.35em]`}
      />
      <button type="submit" disabled={busy || code.length < 6} className={primary}>
        {busy ? 'Проверяем…' : 'Войти'}
      </button>
      {error && (
        <p aria-live="polite" className="mt-3 text-sm text-gold">
          {error}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
        <button
          type="button"
          onClick={() => {
            setStep('email');
            setCode('');
            setError(null);
          }}
          className="min-h-11 text-white/45 underline underline-offset-4"
        >
          Другая почта
        </button>
        <button
          type="button"
          onClick={() => sendCode()}
          disabled={cooldown > 0 || busy}
          className="min-h-11 text-neon disabled:text-white/30"
        >
          {cooldown > 0 ? `Ещё раз через ${cooldown} с` : 'Прислать код ещё раз'}
        </button>
      </div>
    </form>
  );
}
