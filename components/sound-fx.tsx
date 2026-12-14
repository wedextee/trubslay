'use client';

import { useEffect } from 'react';
import { playClick } from '@/lib/sound';

/** Один слушатель на весь сайт: тихий клик на кнопку или ссылку. Элементы с data-no-sound играют сами. */
export function SoundFx() {
  useEffect(() => {
    function onClick(e: MouseEvent) {
      const el = (e.target as HTMLElement | null)?.closest('button, a, input[type="submit"]');
      if (!el || el.hasAttribute('disabled') || el.closest('[data-no-sound]')) return;
      playClick();
    }
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);
  return null;
}
