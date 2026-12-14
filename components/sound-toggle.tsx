'use client';

import { useEffect, useRef, useState } from 'react';
import { playClick, soundVolume } from '@/lib/sound';

/**
 * Громкость звука: ползунок всплывает при наведении (десктоп)
 * или по нажатию на иконку (телефон). 0 — без звука. Запоминается в браузере.
 */
export function SoundToggle() {
  const [vol, setVol] = useState(70);
  const [hover, setHover] = useState(false);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const lastPreview = useRef(0);

  useEffect(() => setVol(Math.round(soundVolume() * 100)), []);

  // на телефоне панель закрываем кликом снаружи
  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('click', onDoc);
    return () => document.removeEventListener('click', onDoc);
  }, [open]);

  function applyVol(next: number) {
    setVol(next);
    try {
      localStorage.setItem('slay-sound-volume', String(next));
      localStorage.setItem('slay-sound', next > 0 ? 'on' : 'off');
    } catch {
      // приватный режим — просто не сохраняем
    }
    const now = Date.now();
    if (next > 0 && now - lastPreview.current > 150) {
      lastPreview.current = now;
      playClick();
    }
  }

  const shown = hover || open;

  return (
    <div
      ref={wrapRef}
      data-no-sound
      className="relative"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <button
        type="button"
        data-no-sound
        onClick={() => {
          setOpen((o) => !o);
          if (!open) playClick();
        }}
        aria-expanded={open}
        aria-label="Громкость звука"
        title="Громкость звука"
        className="grid min-h-11 min-w-11 place-items-center rounded-full text-white/60 transition-colors hover:text-neon"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
          {vol === 0 ? (
            <path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          ) : vol < 50 ? (
            <path d="M16 9.5a3.5 3.5 0 0 1 0 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          ) : (
            <path
              d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          )}
        </svg>
      </button>

      {shown && (
        <div className="absolute right-0 top-full z-50 mt-1 flex items-center gap-2 rounded-full border border-white/12 bg-panel px-3 py-1.5 shadow-[0_16px_40px_-12px_rgba(0,0,0,0.8)]">
          <span aria-hidden className="text-xs text-white/40">
            −
          </span>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={vol}
            onChange={(e) => applyVol(Number(e.target.value))}
            aria-label="Громкость"
            className="h-11 w-28 cursor-pointer accent-neon"
          />
          <span aria-hidden className="text-xs text-white/40">
            +
          </span>
          <span className="w-9 text-right text-xs tabular-nums text-white/60">{vol}%</span>
        </div>
      )}
    </div>
  );
}
