// Фоновая «классика» без аудиофайлов: мягкие аккорды + редкая мелодия синтезируются Web Audio.
// Играет с первого жеста пользователя (браузеры запрещают автозапуск звука), громкость — общий ползунок.

import { soundVolume } from '@/lib/sound';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
let step = 0;

const CHORDS = [
  { bass: 48, notes: [60, 64, 67, 71] },
  { bass: 45, notes: [57, 60, 64, 67] },
  { bass: 41, notes: [53, 57, 60, 64] },
  { bass: 43, notes: [55, 59, 62, 69] },
];
const MELODY = [76, 81, 79, 84, 81, 76, 74, 76, 81, 79, 76, 74];

export function musicOn(): boolean {
  try {
    return localStorage.getItem('slay-music') !== 'off';
  } catch {
    return true;
  }
}

export function setMusicOn(on: boolean) {
  try {
    localStorage.setItem('slay-music', on ? 'on' : 'off');
  } catch {
    // приватный режим — просто не сохраняем
  }
}

function freq(midi: number) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function ensure() {
  if (!ctx) {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
  }
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  return true;
}

function applyVolume() {
  if (ctx && master) master.gain.setTargetAtTime(0.45 * soundVolume(), ctx.currentTime, 0.15);
}

function pad(midi: number, dur: number, vol: number, type: OscillatorType) {
  if (!ctx || !master) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq(midi), t);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 1.2);
  g.gain.setValueAtTime(vol, t + dur - 1);
  g.gain.linearRampToValueAtTime(0, t + dur);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function pluck(midi: number) {
  if (!ctx || !master) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(freq(midi), t);
  g.gain.setValueAtTime(0.06, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + 1.15);
}

function playChord(i: number) {
  const chord = CHORDS[i % CHORDS.length];
  pad(chord.bass, 4.5, 0.07, 'sine');
  chord.notes.forEach((n) => pad(n, 4.5, 0.04, 'triangle'));
}

export function startMusic() {
  if (timer || typeof window === 'undefined') return;
  if (!ensure() || !ctx) return;
  void ctx.resume();
  applyVolume();
  step = 0;
  playChord(0);
  timer = setInterval(() => {
    applyVolume();
    step += 1;
    if (step % 4 === 0) playChord(step / 4);
    pluck(MELODY[step % MELODY.length]);
  }, 1000);
  document.documentElement.dataset.music = 'on';
}

export function stopMusic() {
  if (timer) clearInterval(timer);
  timer = null;
  if (master) {
    master.disconnect();
    master = null;
  }
  delete document.documentElement.dataset.music;
}
