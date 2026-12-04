// Tiny synthesized sounds, same tones as the world (public/monde/js/ui.js).
// No AudioContext exists until `unlock()` runs inside a user gesture, so nothing ever
// plays before the visitor has clicked or pressed a key on the wheel.
let ctx: AudioContext | null = null;

export function unlockSound() {
  if (typeof window === 'undefined') return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    ctx = null;
  }
}

function tone(freq: number, dur: number, type: OscillatorType, vol: number, slide = 0) {
  if (!ctx || ctx.state !== 'running') return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  const t = ctx.currentTime;
  o.type = type;
  o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start();
  o.stop(t + dur);
}

export const sfx = {
  tick: () => tone(1200, 0.03, 'square', 0.03),
  good: () => [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'triangle', 0.08), i * 90)),
  bad: () => tone(220, 0.3, 'triangle', 0.07, -80),
  chip: () => {
    tone(880, 0.09, 'triangle', 0.07);
    setTimeout(() => tone(1320, 0.12, 'triangle', 0.07), 70);
  },
};
