// Тихие клики без аудиофайлов: Web Audio синтезирует короткий тон прямо в браузере.
// Громкость специально низкая (0.02–0.04) — слышно нажатие, но не раздражает.

let ctx: AudioContext | null = null;

export function soundOn(): boolean {
  try {
    return localStorage.getItem('slay-sound') !== 'off';
  } catch {
    return true;
  }
}

function ac(): AudioContext | null {
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, delay: number, dur: number, vol: number) {
  const a = ac();
  if (!a) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

/** Обычное нажатие кнопки/ссылки. */
export function playClick() {
  if (!soundOn()) return;
  tone(720, 0, 0.06, 0.018);
}

/** Успешный голос: два мягких тона вверх. */
export function playPop() {
  if (!soundOn()) return;
  tone(520, 0, 0.09, 0.035);
  tone(780, 0.055, 0.13, 0.03);
}
