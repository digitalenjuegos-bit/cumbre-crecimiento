/* Sonidos propios, sintetizados con Web Audio (sin archivos). */
import { LS } from '../base/config.js';

let ctx = null, mudo = localStorage.getItem(LS + 'mudo') === '1';
function ac() {
  if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); ctx.addEventListener('statechange', () => { if (ctx.state === 'running') listosM.forEach(f => f()); }); }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
addEventListener('pointerdown', () => ac(), { once: true, capture: true });
addEventListener('keydown', () => ac(), { once: true, capture: true });
export const estaMudo = () => mudo;
export function alternarMudo() { mudo = !mudo; if (saleM) saleM.gain.value = mudo ? 0 : 1; localStorage.setItem(LS + 'mudo', mudo ? '1' : '0'); return mudo; }
function tono(f, dur, { tipo = 'sine', vol = 0.15, a = 0, fin = null } = {}) {
  const c = ac(); if (!c || mudo) return;
  const t = c.currentTime + a, o = c.createOscillator(), g = c.createGain();
  o.type = tipo; o.frequency.setValueAtTime(f, t); if (fin) o.frequency.exponentialRampToValueAtTime(fin, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
}
/* Música de fondo: un bucle alegre y suave, más rápido en las etapas altas */
let musicaT = null, paso = 0, tempo = 260;
const MEL = [523, 659, 784, 659, 587, 698, 880, 698, 523, 659, 784, 1047, 988, 784, 659, 587], BAJO = [131, 131, 175, 175, 147, 147, 196, 196];
let tenso = false;
const MEL_T = [440, 523, 659, 523, 440, 523, 698, 523, 415, 494, 659, 494, 415, 494, 622, 494];   /* últimos metros: en menor y más rápida */
export function musica(on, etapa = 0, final = false, noche = false) {
  tenso = final || noche; tempo = final ? 135 : Math.max(170, 260 - etapa * 12);
  if (!on) { clearTimeout(musicaT); musicaT = null; return; }
  if (musicaT) return;
  const tic = () => { if (!mudo) { tono((tenso ? MEL_T : MEL)[paso % 16], 0.16, { tipo: 'triangle', vol: tenso ? 0.04 : 0.025 }); if (paso % 2 === 0) tono(BAJO[(paso / 2) % 8], 0.3, { tipo: 'sine', vol: 0.05 }); }
    paso++; musicaT = setTimeout(tic, tempo); };
  tic();
}
export const sonar = {
  hito() { [659, 880, 1175, 1568].forEach((f, i) => tono(f, 0.12, { tipo: 'square', vol: 0.05, a: i * 0.06 })); },
  salto() { tono(330, 0.14, { tipo: 'square', vol: 0.05, fin: 660 }); },
  aterrizar() { tono(140, 0.07, { tipo: 'triangle', vol: 0.1 }); },
  sinEnergia() { tono(200, 0.12, { tipo: 'sawtooth', vol: 0.05, fin: 120 }); },
  energia() { tono(880, 0.06, { tipo: 'square', vol: 0.04 }); tono(1320, 0.1, { tipo: 'square', vol: 0.04, a: 0.05 }); },
  caida() { tono(600, 0.5, { tipo: 'triangle', vol: 0.1, fin: 120 }); },
  crujir() { tono(160, 0.25, { tipo: 'sawtooth', vol: 0.06, fin: 60 }); },
  etapa() { [523, 659, 784, 1047].forEach((f, i) => tono(f, 0.14, { tipo: 'triangle', vol: 0.12, a: i * 0.08 })); },
  acierto() { [523, 659, 784].forEach((f, i) => tono(f, 0.16, { tipo: 'triangle', vol: 0.14, a: i * 0.09 })); },
  fallo() { tono(330, 0.18, { tipo: 'triangle', vol: 0.12 }); tono(247, 0.3, { tipo: 'triangle', vol: 0.12, a: 0.15 }); },
  doble() { tono(520, 0.12, { tipo: 'square', vol: 0.05, fin: 1040 }); tono(1040, 0.1, { tipo: 'triangle', vol: 0.06, a: 0.05 }); },
  alerta() { [880, 880, 880].forEach((f, i) => tono(f, 0.09, { tipo: 'square', vol: 0.05, a: i * 0.16 })); },
  rafaga() { tono(260, 1.4, { tipo: 'sawtooth', vol: 0.03, fin: 620 }); tono(390, 1.4, { tipo: 'triangle', vol: 0.05, fin: 180, a: 0.2 }); },
  rayo() { tono(1400, 0.16, { tipo: 'sawtooth', vol: 0.06, fin: 90 }); tono(70, 0.7, { tipo: 'sawtooth', vol: 0.08, fin: 32, a: 0.04 }); this.trueno(); },
  hielo() { [1568, 1976, 2637].forEach((f, i) => tono(f, 0.2, { tipo: 'triangle', vol: 0.06, a: i * 0.07 })); },
  latido(d = 3) { const v = 0.12 + 0.12 * Math.max(0, 1 - d / 6); tono(62, 0.12, { vol: v, fin: 45 }); tono(55, 0.14, { vol: v * 0.8, a: 0.15, fin: 40 }); },
  niebla() { tono(110, 1.1, { tipo: 'sawtooth', vol: 0.05, fin: 70 }); tono(165, 1.1, { tipo: 'triangle', vol: 0.07, fin: 98 }); },
  temblor() { tono(48, 0.5, { tipo: 'sawtooth', vol: 0.05, fin: 34 }); },
  /* Trueno: ruido grave que rueda y se apaga. El navegador solo deja sonar después del primer toque o clic */
  trueno() { if (mudo || !ctx || ctx.state !== 'running') return;
    const c = ctx, t = c.currentTime + 0.35, d = 2.4, b = c.createBuffer(1, c.sampleRate * d, c.sampleRate), x = b.getChannelData(0); let u = 0;
    for (let i = 0; i < x.length; i++) { u = (u + 0.03 * (Math.random() * 2 - 1)) / 1.02; const s = i / c.sampleRate; x[i] = u * 6 * Math.exp(-s * 1.7) * (0.65 + 0.35 * Math.sin(s * 17) * Math.sin(s * 7.3)); }
    const f = c.createBufferSource(), p = c.createBiquadFilter(), g = c.createGain(); f.buffer = b; p.type = 'lowpass'; p.frequency.setValueAtTime(900, t); p.frequency.exponentialRampToValueAtTime(120, t + d); g.gain.value = 0.22; f.connect(p).connect(g).connect(c.destination); f.start(t); },
  resorte() { tono(200, 0.35, { tipo: 'sine', vol: 0.18, fin: 900 }); },
  bandera() { [784, 988, 1175].forEach((f, i) => tono(f, 0.12, { tipo: 'square', vol: 0.05, a: i * 0.07 })); },
  cumbre() { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tono(f, 0.22, { tipo: 'triangle', vol: 0.13, a: i * 0.1 })); }
};

/* Salida para la música de la sala (musica.js): respeta el botón de sonido */
let saleM = null; const listosM = [];
export const salidaSonido = abrir => { if (abrir) ac(); if (!ctx) return null; if (!saleM) { saleM = ctx.createGain(); saleM.gain.value = mudo ? 0 : 1; saleM.connect(ctx.destination); } return { c: ctx, a: saleM }; };
export const alPreparar = f => { listosM.push(f); };
