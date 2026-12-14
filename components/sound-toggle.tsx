'use client';

import { useEffect, useState } from 'react';
import { playClick, soundOn } from '@/lib/sound';

/** Вкл/выкл звуки интерфейса. Состояние — в localStorage, по умолчанию звук включён. */
export function SoundToggle() {
  const [on, setOn] = useState(true);

  useEffect(() => setOn(soundOn()), []);

  function toggle() {
    const next = !on;
    setOn(next);
    try {
      localStorage.setItem('slay-sound', next ? 'on' : 'off');
    } catch {
      // приватный режим — просто не сохраняем
    }
    if (next) playClick();
  }

  return (
    <button
      type="button"
      data-no-sound
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? 'Выключить звук' : 'Включить звук'}
      title={on ? 'Выключить звук' : 'Включить звук'}
      className="grid min-h-11 min-w-11 place-items-center rounded-full text-white/60 transition-colors hover:text-neon"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
        {on ? (
          <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        ) : (
          <path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        )}
      </svg>
    </button>
  );
}
