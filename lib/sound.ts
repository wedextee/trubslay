// Тихие клики без аудиофайлов: Web Audio синтезирует короткий тон прямо в браузере.
// Громкость регулируется ползунком в шапке (0–100, хранится в localStorage).

let ctx: AudioContext | null = null;

/** Текущая громкость 0..1. Старый переключатель вкл/выкл мигрирует в 0 или 70%. */
export function soundVolume(): number {
  try {
    const raw = localStorage.getItem('slay-sound-volume');
    if (raw !== null) return Math.min(1, Math.max(0, Number(raw) / 100));
    if (localStorage.getItem('slay-sound') === 'off') return 0;
  } catch {
    // приватный режим — просто дефолт
  }
  return 0.7;
}

export function soundOn(): boolean {
  return soundVolume() > 0;
}

function ac(): AudioContext | null {
  try {
    if (!ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, delay: number, dur: number, vol: number, type: OscillatorType) {
  const a = ac();
  if (!a) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

/** Обычное нажатие кнопки/ссылки: яркий короткий «тик». */
export function playClick() {
  const v = soundVolume();
  if (!v) return;
  tone(880, 0, 0.05, 0.07 * v, 'triangle');
  tone(1318, 0, 0.03, 0.025 * v, 'sine');
}

/** Успешный голос: три ноты вверх — заметнее обычного клика. */
export function playPop() {
  const v = soundVolume();
  if (!v) return;
  tone(659, 0, 0.09, 0.09 * v, 'triangle');
  tone(880, 0.06, 0.12, 0.085 * v, 'triangle');
  tone(1318, 0.12, 0.1, 0.04 * v, 'sine');
}
