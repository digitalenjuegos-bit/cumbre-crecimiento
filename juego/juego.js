/* ══════════════════════════════════════════════════════════════════════════
   Cumbre del Crecimiento — juego original de escalada de plataformas.
   Cada salto gasta 1 ⚡ de energía; la energía se gana respondiendo preguntas
   (mucha si aciertas, poca si fallas). La torre sube por 8 etapas de la economía.
   Los pisos anchos con bandera son la red de seguridad. Nombre, personaje y arte
   propios: del género solo se toma la idea de escalar respondiendo.
   Ranking: aciertos (ocultos), luego altura máxima, luego menos caídas.
   ══════════════════════════════════════════════════════════════════════════ */
import { iniciarEvaluacion } from '../base/estudiante.js';
import { sonar, alternarMudo, estaMudo } from './sonido.js';
import { crearEscena, ETAPAS, FORMAS } from './escena2d.js';

const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

/* ══════════ Física (unidades = metros) ══════════ */
const GRAV = 24, SALTO = 10.6, VMAX = 5.2, BORDE = 9, PASO = 1 / 60;
const ENERGIA = { generosa: 12, normal: 9, justa: 7 };

/* ══════════ Torre (igual para todos: semilla fija) ══════════ */
function azar(sem) { return () => { sem |= 0; sem = sem + 0x6D2B79F5 | 0; let t = Math.imul(sem ^ sem >>> 15, 1 | sem); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let plats = [], orbes = [], P = 0;
const etapaDe = i => Math.min(ETAPAS.length - 1, Math.floor(i * ETAPAS.length / Math.max(1, P)));
const NOMBRES_FORMA = Object.keys(FORMAS);
function generar(numPlat) {
  P = numPlat; const r = azar(2026); plats = [{ x: 0, y: 0, w: BORDE * 2, tipo: 'piso', forma: 'suelo' }]; orbes = [];
  let x = 0, y = 0;
  for (let i = 1; i <= P; i++) {
    const et = etapaDe(i), piso = i % 10 === 0 || i === P;
    y += 1.4 + r() * 0.5 + et * 0.02;
    if (piso) { x = Math.max(-BORDE + 3, Math.min(BORDE - 3, x + (r() - 0.5) * 3)); plats.push({ x, y, w: 6, tipo: 'piso', forma: 'nube', bandera: true, final: i === P }); continue; }
    const forma = NOMBRES_FORMA[Math.floor(r() * NOMBRES_FORMA.length)];
    const w = Math.max(1.2, FORMAS[forma] - et * 0.08);
    let nx = x + (r() < 0.5 ? -1 : 1) * (1.4 + r() * 1.8);
    if (Math.abs(nx) > BORDE - w / 2) nx = x - Math.sign(nx) * (1.4 + r() * 1.8);
    x = Math.max(-BORDE + w / 2, Math.min(BORDE - w / 2, nx));
    const q = r(), tipo = et >= 4 && q < 0.2 ? 'fragil' : et >= 2 && q >= 0.2 && q < 0.45 ? 'movil' : 'normal';
    const p = { x, y, w, tipo, forma };
    if (tipo === 'movil') { p.amp = Math.min(1.6, BORDE - w / 2 - Math.abs(x)); p.vel = 0.8 + r() * 0.6; p.fase = r() * 6; if (p.amp < 0.4) p.tipo = 'normal'; }
    plats.push(p);
    if (i % 4 === 2) orbes.push({ i: orbes.length, plat: i, x, y: y + 0.9, tomado: false });
  }
}

/* ══════════ Escena y portada ══════════ */
const E3 = crearEscena($('ccEscena'));
if (!E3) document.body.insertAdjacentHTML('afterbegin', '<p class="cc-sin3d">Este equipo no puede mostrar gráficos 3D (WebGL). Prueba con otro navegador o computador.</p>');
generar(80); if (E3) E3.construir(plats, etapaDe);
const yo = { x: 0, y: 0, vx: 0, vy: 0, dir: 1, enSuelo: true, plat: 0, aplastaT: 0, coyote: 0, buffer: 0, despegue: 0 };
let portada = true, tSim = 0;
function cuadroPortada(t) {
  if (!portada || !E3) return;
  /* El escalador de la portada salta solo entre el piso y la primera plataforma */
  const fase = (t / 1100) % 2, h = Math.max(0, Math.sin(Math.min(1, fase) * Math.PI)) * 1.6;
  yo.y = h; yo.x = -1 + Math.sin(t / 1800) * 1.5; yo.enSuelo = h < 0.05; yo.vx = Math.cos(t / 1800) * 2; yo.dir = yo.vx >= 0 ? 1 : -1;
  E3.render({ portada: true, yo, plats, orbes, etapa: 0 }, t);
  requestAnimationFrame(cuadroPortada);
}
requestAnimationFrame(cuadroPortada);
$('ccComo').addEventListener('click', () => { $('ccComoCapa').hidden = false; });
$('ccComoCerrar').addEventListener('click', () => { $('ccComoCapa').hidden = true; });

/* ══════════ Inicio (la base) ══════════ */
let pausado = false;
const sesion = await iniciarEvaluacion({
  raiz: $('inicio'),
  reglasExtra: 'Cada salto gasta 1 ⚡ de energía. Para recargar, responde preguntas: si aciertas ganas mucha energía y si fallas, poca. Escala la torre lo más alto que puedas; si caes, vuelves a la última nube con bandera.',
  alAbrirDocente: () => { pausado = true; },
  alCerrarDocente: () => { pausado = false; ultimo = performance.now(); }
});
portada = false;
$('portada').hidden = true; $('ccComoCapa').hidden = true;
document.body.classList.remove('en-portada'); $('juego').hidden = false;

const N = sesion.preguntas.length;
const E_OK = ENERGIA[sesion.ajustes.energia] || ENERGIA.generosa, E_MAL = Math.max(3, Math.round(E_OK / 3));
/* Altura de la torre: con todo correcto se llega a la cumbre con algo de margen para errores de salto */
generar(Math.max(30, Math.min(200, Math.round(N * E_OK * 0.62 / 10) * 10)));
if (E3) E3.construir(plats, etapaDe);
const respondidas = new Set(sesion.respondidas.map(a => a.pos));
let st = Object.assign({ fase: 'escalar', x: 0, y: 0, energia: 3, alturaMax: 0, caidas: 0, piso: 0, tomados: [], etapa: 0, tiempoMs: 0, cumbre: false }, sesion.estadoGuardado || {});
st.tomados.forEach(k => { if (orbes[k]) orbes[k].tomado = true; });
yo.x = st.x; yo.y = st.y; yo.vx = yo.vy = 0; yo.enSuelo = true; yo.plat = st.piso;
let terminado = false;
const guardar = () => { if (terminado) return; st.x = +yo.x.toFixed(2); st.y = +yo.y.toFixed(2); sesion.guardarEstado(st); };

/* ══════════ HUD ══════════ */
const medidor = $('ccMedidor');
plats.forEach((p, i) => { if (p.tipo === 'piso' && i > 0 && i < plats.length - 1) { const b = el('b'); b.style.bottom = (100 * p.y / plats[plats.length - 1].y) + '%'; medidor.append(b); } });
function hud() {
  $('ccEnergia').textContent = st.energia; $('ccEnergia').parentElement.classList.toggle('vacia', st.energia === 0);
  $('ccAltura').textContent = Math.round(yo.y) + ' m';
  $('ccPreg').textContent = respondidas.size + ' / ' + N;
  $('ccEtapa').textContent = 'Etapa ' + (etapaDe(Math.max(1, yo.plat)) + 1) + ' · ' + ETAPAS[etapaDe(Math.max(1, yo.plat))].nombre;
  $('ccMedidorYo').style.bottom = Math.min(100, 100 * yo.y / plats[plats.length - 1].y) + '%';
  const quedan = respondidas.size < N; $('ccResponder').hidden = !quedan;
  $('ccResponder').classList.toggle('urgente', quedan && st.energia === 0);
  $('ccMudo').textContent = estaMudo() ? '🔇' : '🔊';
}
let avisoT = 0;
function avisar(txt, ms = 2600) { const a = $('ccAviso'); a.textContent = txt; a.classList.add('show'); clearTimeout(avisoT); avisoT = setTimeout(() => a.classList.remove('show'), ms); }
function cartel(t, sub) { const c = $('ccCartel'); c.querySelector('b').textContent = t; c.querySelector('small').textContent = sub || ''; c.classList.remove('show'); void c.offsetWidth; c.classList.add('show'); }
function pulso() { const e = $('ccEnergia').parentElement; e.classList.remove('pulso'); void e.offsetWidth; e.classList.add('pulso'); }

/* ══════════ Preguntas ══════════ */
const capa = $('ccCapa'), card = $('ccCard');
const abierta = () => !capa.hidden;
let botonesOp = null, botonSeguir = null;
function abrirPregunta() {
  if (abierta() || terminado) return;
  const p = sesion.preguntas.find(x => !respondidas.has(x.pos)); if (!p) return;
  card.textContent = ''; botonSeguir = null;
  const ops = el('div', 'cc-ops');
  botonesOp = p.options.map((o, i) => { const b = el('button', 'cc-op', 'ABCD'[i] + '.  ' + o); b.type = 'button'; b.addEventListener('click', () => responder(p, i)); ops.append(b); return b; });
  card.append(el('h2', null, 'PREGUNTA ' + (respondidas.size + 1) + ' DE ' + N), el('p', 'cc-q', p.q), ops);
  capa.hidden = false; teclas.clear();
}
function responder(p, i) {
  if (respondidas.has(p.pos)) return;
  const r = sesion.responder(p.pos, i); respondidas.add(p.pos);
  const gana = r.ok ? E_OK : E_MAL; st.energia += gana; pulso();
  (r.ok ? sonar.acierto : sonar.fallo)();
  botonesOp.forEach((b, k) => { b.disabled = true; if (k === r.correctaIdx) b.classList.add('ok'); else if (k === i) b.classList.add('bad'); });
  card.append(el('p', 'cc-fb ' + (r.ok ? 'ok' : 'bad'), r.ok ? '¡Correcto! Ganas ' + gana + ' ⚡ de energía.' : 'No era esa. La correcta es la ' + 'ABCD'[r.correctaIdx] + '. Ganas solo ' + gana + ' ⚡.'));
  if (r.explicacion) card.append(el('p', 'cc-exp', r.explicacion.replace(/\*\*/g, '')));
  const fila = el('div', 'ev-row'); botonSeguir = el('button', 'ev-btn verde', respondidas.size < N ? 'A ESCALAR ▸' : 'ÚLTIMO TRAMO ▸'); botonSeguir.type = 'button';
  botonSeguir.addEventListener('click', cerrarPregunta); fila.append(botonSeguir); card.append(fila);
  guardar(); hud();
}
function cerrarPregunta() {
  capa.hidden = true; botonSeguir = null; ultimo = performance.now();
  if (st.cumbre && respondidas.size < N) setTimeout(abrirPregunta, 400);
  else if (st.cumbre) finalizar();
}

/* ══════════ Controles ══════════ */
const teclas = new Set();
const MAPA = { ArrowLeft: 'izq', KeyA: 'izq', ArrowRight: 'der', KeyD: 'der', ArrowUp: 'saltar', KeyW: 'saltar', Space: 'saltar' };
addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input,select,textarea')) return;
  if (abierta()) {
    const k = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, KeyA: 0, KeyB: 1, KeyC: 2, KeyD: 3 }[e.code];
    if (k != null && botonesOp && botonesOp[k] && !botonesOp[k].disabled) botonesOp[k].click();
    else if (e.code === 'Enter' && botonSeguir) { e.preventDefault(); botonSeguir.click(); }
    return;
  }
  if (e.code === 'Enter') { e.preventDefault(); abrirPregunta(); return; }
  if (e.code === 'KeyM') { alternarMudo(); hud(); return; }
  if (e.code === 'KeyP') { alternarPausa(); return; }
  const a = MAPA[e.code]; if (!a) return;
  e.preventDefault(); if (a === 'saltar' && !teclas.has('saltar')) yo.buffer = 0.12; teclas.add(a);
});
addEventListener('keyup', e => { const a = MAPA[e.code]; if (a) teclas.delete(a); });
addEventListener('blur', () => teclas.clear());
if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('tactil');
addEventListener('touchstart', () => document.body.classList.add('tactil'), { once: true, passive: true });
document.querySelectorAll('#ccTactil button').forEach(b => {
  const k = b.dataset.k;
  const on = e => { e.preventDefault(); b.classList.add('on'); if (k === 'saltar') yo.buffer = 0.12; teclas.add(k); b.setPointerCapture?.(e.pointerId); };
  const off = e => { e.preventDefault(); b.classList.remove('on'); teclas.delete(k); };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
});
$('ccResponder').addEventListener('click', abrirPregunta);
$('ccMudo').addEventListener('click', () => { alternarMudo(); hud(); });
function alternarPausa() { pausado = !pausado; $('ccPausa').textContent = pausado ? '▶' : '⏸'; if (pausado) avisar('Pausa. Pulsa ▶ o P para seguir.', 100000); else { $('ccAviso').classList.remove('show'); ultimo = performance.now(); } }
$('ccPausa').addEventListener('click', alternarPausa);

/* ══════════ Simulación ══════════ */
let quietoSinEnergia = 0, guardarT = 0;
const topeDe = i => plats[i].y - (plats[i].caidaY || 0);
const xDe = i => plats[i].xAhora ?? plats[i].x;
function paso(dt) {
  tSim += dt; st.tiempoMs += dt * 1000;
  /* Plataformas móviles y frágiles */
  plats.forEach(p => {
    if (p.tipo === 'movil') { const nx = p.x + Math.sin(tSim * p.vel + p.fase) * p.amp; p.dx = nx - (p.xAhora ?? nx); p.xAhora = nx; }
    if (p.tipo === 'fragil') {
      if (p.temblorT > 0) { p.temblorT -= dt; p.temblor = true; if (p.temblorT <= 0) { p.temblor = false; p.cae = true; p.caidaY = 0; sonar.crujir(); } }
      if (p.cae) { p.caidaY += dt * 9; if (p.caidaY > 8) { p.cae = false; p.oculta = true; p.regen = 4; } }
      if (p.oculta) { p.regen -= dt; if (p.regen <= 0) { p.oculta = false; p.caidaY = 0; } }
    }
  });
  const dir = (teclas.has('der') ? 1 : 0) - (teclas.has('izq') ? 1 : 0);
  if (dir) yo.dir = dir;
  const acel = yo.enSuelo ? 42 : 26;
  yo.vx += Math.max(-acel * dt, Math.min(acel * dt, dir * VMAX - yo.vx));
  /* Salto: con margen de 0,1 s al dejar el borde y al pulsar antes de aterrizar */
  yo.coyote = yo.enSuelo ? 0.1 : Math.max(0, yo.coyote - dt); yo.buffer = Math.max(0, yo.buffer - dt);
  if (yo.buffer > 0 && yo.coyote > 0) {
    yo.buffer = 0;
    if (st.energia > 0) { st.energia--; yo.vy = SALTO; yo.enSuelo = false; yo.coyote = 0; yo.despegue = yo.y; sonar.salto(); hud(); }
    else { sonar.sinEnergia(); if (respondidas.size < N) { avisar('¡Sin energía! Responde una pregunta para seguir saltando.'); abrirPregunta(); } }
  }
  /* Encima de una plataforma móvil, el escalador viaja con ella */
  if (yo.enSuelo && plats[yo.plat] && plats[yo.plat].dx) yo.x += plats[yo.plat].dx;
  yo.x = Math.max(-BORDE, Math.min(BORDE, yo.x + yo.vx * dt));
  if (yo.enSuelo) {
    const p = plats[yo.plat];
    if (!p || p.oculta || p.cae || Math.abs(yo.x - xDe(yo.plat)) > p.w / 2 + 0.22) { yo.enSuelo = false; yo.despegue = yo.y; }
    else yo.y = topeDe(yo.plat);
  }
  if (!yo.enSuelo) {
    const yAntes = yo.y; yo.vy = Math.max(-20, yo.vy - GRAV * dt); yo.y += yo.vy * dt;
    if (yo.vy <= 0) {
      let mejor = -1, mejorY = -Infinity;
      plats.forEach((p, i) => { if (p.oculta || p.cae) return; const top = topeDe(i);
        if (yAntes >= top - 0.02 && yo.y <= top && Math.abs(yo.x - xDe(i)) <= p.w / 2 + 0.22 && top > mejorY) { mejor = i; mejorY = top; } });
      if (mejor >= 0) aterrizar(mejor, mejorY);
      /* Red de seguridad: si cae por debajo de la última nube con bandera, vuelve a ella */
      else if (yo.y < plats[st.piso].y - 4) { yo.x = plats[st.piso].x; aterrizar(st.piso, plats[st.piso].y); }
    }
  }
  if (yo.aplastaT > 0) yo.aplastaT = Math.max(0, yo.aplastaT - dt * 3);
  /* Energía flotante */
  orbes.forEach(o => { if (!o.tomado && Math.abs(o.x - yo.x) < 0.6 && Math.abs(o.y - (yo.y + 0.5)) < 0.8) {
    o.tomado = true; st.tomados.push(o.i); st.energia++; sonar.energia(); pulso(); if (E3) { E3.texto(o.x, o.y, '+1 ⚡'); E3.chispear(o.x, o.y, '#ffe14a', 8); } hud(); } });
  if (yo.y > st.alturaMax) st.alturaMax = yo.y;
  /* Sin energía y sin preguntas: la escalada termina */
  if (respondidas.size >= N && st.energia === 0 && yo.enSuelo && !st.cumbre) {
    quietoSinEnergia += dt; if (quietoSinEnergia > 2.5) { avisar('Se acabó tu energía: llegaste a ' + Math.round(st.alturaMax) + ' m.'); finalizar(); }
  } else quietoSinEnergia = 0;
  guardarT += dt; if (guardarT > 2) { guardarT = 0; guardar(); }
}
function aterrizar(i, top) {
  const p = plats[i], cayo = yo.despegue - top;
  yo.y = top; yo.vy = 0; yo.enSuelo = true; yo.plat = i; yo.aplastaT = 0.5; sonar.aterrizar();
  if (cayo > 2.6) { st.caidas++; sonar.caida(); if (E3) E3.texto(yo.x, yo.y, '−' + Math.round(cayo) + ' m', 'mal'); avisar('¡Caíste ' + Math.round(cayo) + ' m! Mira bien antes de saltar.'); }
  if (p.tipo === 'fragil' && !(p.temblorT > 0)) p.temblorT = 0.7;
  if (p.tipo === 'piso' && i > st.piso) {
    st.piso = i; if (E3) E3.chispear(yo.x, yo.y + 0.5, '#e4513f', 10);
    if (i < plats.length - 1) avisar('🚩 Bandera: si caes, vuelves a esta nube.');
  }
  const et = etapaDe(i);
  if (et > st.etapa) { st.etapa = et; sonar.etapa(); cartel('ETAPA ' + (et + 1), ETAPAS[et].nombre); }
  if (i === plats.length - 1 && !st.cumbre) {
    st.cumbre = true; sonar.cumbre(); cartel('¡CUMBRE!', 'Llegaste a lo más alto del crecimiento');
    if (E3) for (let k = 0; k < 4; k++) setTimeout(() => E3.chispear(yo.x, yo.y + 1, ['#ffd23f', '#4fd1a5', '#f07c9a', '#5fb8d9'][k], 14, 1.4), k * 250);
    if (respondidas.size < N) { avisar('Responde las preguntas que faltan para cerrar tu escalada.', 4000); setTimeout(abrirPregunta, 1800); }
    else setTimeout(finalizar, 2600);
  }
  guardar(); hud();
}

/* ══════════ Final ══════════ */
async function finalizar() {
  if (terminado) return;
  if (respondidas.size < N) { abrirPregunta(); return; }
  st.fase = 'fin'; guardar(); terminado = true;
  const res = await sesion.terminar({ metricas: { altura: Math.round(st.alturaMax), caidas: st.caidas, timeMs: Math.round(st.tiempoMs) } });
  $('juego').hidden = true; corriendo = false; document.body.classList.add('en-final'); if (E3) E3.quitarTextos();
  sesion.mostrarResumen($('final'), res);
  const big = $('final').querySelector('.ev-big');
  if (big) big.insertAdjacentElement('afterend', el('p', 'cc-res', 'Altura máxima: ' + Math.round(st.alturaMax) + ' m' + (st.cumbre ? ' (¡cumbre!)' : '') + ' · Caídas: ' + st.caidas + ' · Etapa ' + (st.etapa + 1) + ': ' + ETAPAS[st.etapa].nombre));
}

/* ══════════ Bucle ══════════ */
let ultimo = performance.now(), corriendo = true, acum = 0;
function cuadro(now) {
  const dt = Math.min((now - ultimo) / 1000, 0.1); ultimo = now;
  if (!pausado && !document.hidden && !abierta() && !terminado) {
    acum += dt; let n = 0;
    while (acum >= PASO && n < 8) { acum -= PASO; n++; paso(PASO); }
    if (n) hud();
  } else acum = 0;
  if (E3) E3.render({ yo, plats, orbes, etapa: etapaDe(Math.max(1, yo.plat)) }, now);
  if (corriendo) requestAnimationFrame(cuadro);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) ultimo = performance.now(); else guardar(); });

/* ══════════ Arranque ══════════ */
hud();
if (sesion.estadoGuardado) avisar('Continúas donde ibas: ' + Math.round(yo.y) + ' m de altura.');
else { avisar('Empiezas con 3 ⚡. Pulsa RESPONDER para ganar más energía.', 4000); }
if (st.cumbre && respondidas.size < N) setTimeout(abrirPregunta, 800);
requestAnimationFrame(t => { ultimo = t; requestAnimationFrame(cuadro); });
window.__cc = { get st() { return st; }, yo, plats, orbes, sesion, teclas, paso, abrirPregunta, E_OK, get respondidas() { return respondidas; } };   /* solo para pruebas */
