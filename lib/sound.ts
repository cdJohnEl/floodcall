"use client";
let ctx: AudioContext | null = null;
const ac = () => { try { ctx ??= new AudioContext(); void ctx.resume(); } catch { ctx = null; } return ctx; };
function tone(freqs: number[], start: number, dur: number, vol = 0.06) {
  const a = ac(); if (!a) return;
  for (const f of freqs) {
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + start;
    o.type = "square"; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol / freqs.length, t + 0.01);
    g.gain.setValueAtTime(vol / freqs.length, t + dur - 0.02); g.gain.linearRampToValueAtTime(0, t + dur); o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur);
  }
}
export const unlock = () => { ac(); };
/** One bar of a plain two-note ring. */
export const ringOnce = () => [0, 0.16, 0.32, 0.48].forEach((t, i) => tone([i % 2 ? 1046 : 784], t, 0.14));
const LOW = [697, 770, 852, 941], HIGH = [1209, 1336, 1477], KEYS = "123456789*0#";
export function keyTone(k: string) { const i = KEYS.indexOf(k); if (i >= 0) tone([LOW[Math.floor(i / 3)], HIGH[i % 3]], 0, 0.16, 0.09); }
