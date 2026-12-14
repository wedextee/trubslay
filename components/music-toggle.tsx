'use client';

import { useEffect, useState } from 'react';
import { musicOn, setMusicOn, startMusic, stopMusic } from '@/lib/music';

/** Вкл/выкл фоновой музыки. По умолчанию включена и стартует после первого клика по сайту. */
export function MusicToggle() {
  const [on, setOn] = useState(true);

  useEffect(() => setOn(musicOn()), []);

  function toggle() {
    const next = !on;
    setOn(next);
    setMusicOn(next);
    if (next) startMusic();
    else stopMusic();
  }

  return (
    <button
      type="button"
      data-no-sound
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? 'Выключить фоновую музыку' : 'Включить фоновую музыку'}
      title="Фоновая музыка"
      className={`grid min-h-11 min-w-11 place-items-center rounded-full transition-colors hover:text-neon ${
        on ? 'text-neon' : 'text-white/40'
      }`}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path d="M9 18.5V6l10-2v11.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="6.5" cy="18.5" r="2.8" fill="currentColor" />
        <circle cx="16.5" cy="15.5" r="2.8" fill="currentColor" />
        {!on && <path d="M4 4l16 16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />}
      </svg>
    </button>
  );
}
