'use client';

import { useState } from 'react';

export function ShareButton({ className = '' }: { className?: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');

  async function share() {
    const url = process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;
    const data = { title: 'Трубы Slay 2026', text: 'Голосуй за своих — премия «Трубы Slay 2026»', url };

    if (navigator.share) {
      try {
        await navigator.share(data);
      } catch {
        // закрыли шторку — ничего не делаем
      }
      return;
    }

    try {
      await navigator.clipboard.writeText(url);
      setState('copied');
      setTimeout(() => setState('idle'), 2500);
    } catch {
      setState('failed');
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-white/15 px-5 text-sm text-white/80 ${className}`}
    >
      {state === 'copied' ? 'Ссылка скопирована' : state === 'failed' ? 'Скопируй адрес из строки' : 'Поделиться'}
    </button>
  );
}
