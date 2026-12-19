/* Sonidos propios, sintetizados con Web Audio (sin archivos). */
import { LS } from '../base/config.js';

let ctx = null, mudo = localStorage.getItem(LS + 'mudo') === '1';
function ac() {
  if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
addEventListener('pointerdown', () => ac(), { once: true, capture: true });
addEventListener('keydown', () => ac(), { once: true, capture: true });
export const estaMudo = () => mudo;
export function alternarMudo() { mudo = !mudo; localStorage.setItem(LS + 'mudo', mudo ? '1' : '0'); return mudo; }
function tono(f, dur, { tipo = 'sine', vol = 0.15, a = 0, fin = null } = {}) {
  const c = ac(); if (!c || mudo) return;
  const t = c.currentTime + a, o = c.createOscillator(), g = c.createGain();
  o.type = tipo; o.frequency.setValueAtTime(f, t); if (fin) o.frequency.exponentialRampToValueAtTime(fin, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
}
export const sonar = {
  salto() { tono(330, 0.14, { tipo: 'square', vol: 0.05, fin: 660 }); },
  aterrizar() { tono(140, 0.07, { tipo: 'triangle', vol: 0.1 }); },
  sinEnergia() { tono(200, 0.12, { tipo: 'sawtooth', vol: 0.05, fin: 120 }); },
  energia() { tono(880, 0.06, { tipo: 'square', vol: 0.04 }); tono(1320, 0.1, { tipo: 'square', vol: 0.04, a: 0.05 }); },
  caida() { tono(600, 0.5, { tipo: 'triangle', vol: 0.1, fin: 120 }); },
  crujir() { tono(160, 0.25, { tipo: 'sawtooth', vol: 0.06, fin: 60 }); },
  etapa() { [523, 659, 784, 1047].forEach((f, i) => tono(f, 0.14, { tipo: 'triangle', vol: 0.12, a: i * 0.08 })); },
  acierto() { [523, 659, 784].forEach((f, i) => tono(f, 0.16, { tipo: 'triangle', vol: 0.14, a: i * 0.09 })); },
  fallo() { tono(330, 0.18, { tipo: 'triangle', vol: 0.12 }); tono(247, 0.3, { tipo: 'triangle', vol: 0.12, a: 0.15 }); },
  cumbre() { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tono(f, 0.22, { tipo: 'triangle', vol: 0.13, a: i * 0.1 })); }
};
