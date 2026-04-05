export type SoundEvent =
  | 'move'
  | 'capture'
  | 'check'
  | 'castle'
  | 'promote'
  | 'gameOver'
  | 'select'
  | 'invalid'
  | 'undo';

let ctx: AudioContext | null = null;
let _enabled = true;
let _volume = 0.5;

function getCtx(): AudioContext {
  if (!ctx) ctx = new AudioContext();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function gain(c: AudioContext, v: number): GainNode {
  const g = c.createGain();
  g.gain.value = v * _volume;
  g.connect(c.destination);
  return g;
}

function playTone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.3) {
  const c = getCtx();
  const g = gain(c, vol);
  g.gain.setValueAtTime(g.gain.value, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  const o = c.createOscillator();
  o.type = type;
  o.frequency.value = freq;
  o.connect(g);
  o.start();
  o.stop(c.currentTime + dur);
}

function playNoise(dur: number, vol = 0.15) {
  const c = getCtx();
  const buf = c.createBuffer(1, c.sampleRate * dur, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1);
  const src = c.createBufferSource();
  src.buffer = buf;
  const g = gain(c, vol);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  src.connect(g);
  src.start();
  src.stop(c.currentTime + dur);
}

const sounds: Record<SoundEvent, () => void> = {
  move: () => {
    playTone(220, 0.12, 'triangle', 0.25);
    setTimeout(() => playTone(330, 0.08, 'triangle', 0.15), 40);
  },
  capture: () => {
    playNoise(0.15, 0.2);
    playTone(180, 0.2, 'sawtooth', 0.15);
    setTimeout(() => playTone(120, 0.3, 'sine', 0.1), 60);
  },
  check: () => {
    playTone(880, 0.12, 'square', 0.2);
    setTimeout(() => playTone(1100, 0.15, 'square', 0.25), 100);
    setTimeout(() => playTone(880, 0.2, 'square', 0.15), 220);
  },
  castle: () => {
    playTone(200, 0.15, 'triangle', 0.2);
    setTimeout(() => playTone(260, 0.12, 'triangle', 0.2), 80);
    setTimeout(() => playTone(330, 0.18, 'triangle', 0.25), 160);
  },
  promote: () => {
    for (let i = 0; i < 5; i++) {
      setTimeout(() => playTone(400 + i * 100, 0.12, 'sine', 0.2), i * 60);
    }
  },
  gameOver: () => {
    const notes = [523, 659, 784, 1047];
    notes.forEach((n, i) => setTimeout(() => playTone(n, 0.4, 'sine', 0.3), i * 150));
  },
  select: () => {
    playTone(600, 0.06, 'sine', 0.12);
  },
  invalid: () => {
    playTone(150, 0.1, 'square', 0.15);
    setTimeout(() => playTone(120, 0.15, 'square', 0.1), 80);
  },
  undo: () => {
    playTone(440, 0.08, 'triangle', 0.15);
    setTimeout(() => playTone(330, 0.1, 'triangle', 0.12), 60);
  },
};

export function playSound(event: SoundEvent) {
  if (!_enabled) return;
  try {
    sounds[event]();
  } catch (e) {
    if (e instanceof DOMException && e.name === 'NotAllowedError') return;
    console.warn(`Sound playback failed for "${event}":`, e);
  }
}

export function setSoundEnabled(enabled: boolean) { _enabled = enabled; }
export function isSoundEnabled() { return _enabled; }
export function setSoundVolume(v: number) { _volume = Math.max(0, Math.min(1, v)); }
export function getSoundVolume() { return _volume; }
