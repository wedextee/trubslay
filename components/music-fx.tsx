'use client';

import { useEffect } from 'react';
import { musicOn, startMusic } from '@/lib/music';

/** Стартует фоновую музыку после первого жеста (клик/тап/клавиша) — раньше браузер звук не разрешает. */
export function MusicFx() {
  useEffect(() => {
    if (!musicOn()) return;
    const kick = () => {
      if (musicOn()) startMusic();
    };
    const opts: AddEventListenerOptions = { once: true };
    window.addEventListener('pointerdown', kick, opts);
    window.addEventListener('keydown', kick, opts);
    return () => {
      window.removeEventListener('pointerdown', kick);
      window.removeEventListener('keydown', kick);
    };
  }, []);
  return null;
}
