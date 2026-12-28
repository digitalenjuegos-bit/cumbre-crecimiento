/* ══════════════════════════════════════════════════════════════════════════
   Cumbre del Crecimiento — juego original de escalada de plataformas.
   Cada salto gasta 1 ⚡ de energía; la energía se gana respondiendo preguntas
   (mucha si aciertas, poca si fallas). La torre sube por 8 etapas de la economía.
   Los pisos anchos con bandera son la red de seguridad. Nombre, personaje y arte
   propios: del género solo se toma la idea de escalar respondiendo.
   Ranking: aciertos (ocultos), luego altura máxima, luego menos caídas.
   ══════════════════════════════════════════════════════════════════════════ */
import { crearVelocidad } from '../base/velocidad.js';
import { iniciarEvaluacion } from '../base/estudiante.js';
import { podioEnJuego } from '../base/podio.js';
import { dormirOculto } from '../base/pulso.js';
import { entrarSala, salidaComun, avisoCerrada, CADA } from '../base/sala.js';
import { tarjetaSala, relojSala } from '../base/sala-hud.js';
import { avisoTiempo } from '../base/candado.js';
import { avisoPlazo } from '../base/tareas.js';
import { LS } from '../base/config.js';
import { sonar, alternarMudo, estaMudo, musica } from './sonido.js';
import { oirSala, musicaSala, nivelSala, sonidoSala } from './musica.js';
import { crearRetratos } from './retratos3d.js';
import { crearEscena, ETAPAS, FORMAS } from './escena3d.js';
import * as PF from './perfil.js';
import { PERSONAJES, personaje, fisica } from './personajes.js';
import { crearAtaques, ATAQUES } from './ataques.js';
import * as DE from './decisiones.js';
import { crearVillana, GOLPES, LLEGA } from './villana.js';

const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

/* ══════════ Física (unidades = metros) ══════════ */
let PJ = fisica('chispa');
/* Gravedad: algunos personajes caen más lento o más rápido (solo al bajar) */
const gravCaida = vy => GRAV * (vy < 0 ? PJ.caida : 1);
const BORDE_ATERRIZA = 0.28, CORNISA = 0.4, PARACA_V = 2.4;
const GRAV = 24, SALTO = 13.4, DOBLE = 10.2, RESORTE = 19, VMAX = 6.4, BORDE = 9, PASO = 1 / 60;
const ENERGIA = { generosa: 18, normal: 14, justa: 10 };

/* ══════════ Torre (igual para todos: semilla fija) ══════════ */
function azar(sem) { return () => { sem |= 0; sem = sem + 0x6D2B79F5 | 0; let t = Math.imul(sem ^ sem >>> 15, 1 | sem); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let plats = [], orbes = [], P = 0;
const etapaDe = i => Math.min(ETAPAS.length - 1, Math.floor(i * ETAPAS.length / Math.max(1, P)));
const NOMBRES_FORMA = Object.keys(FORMAS);
function generar(numPlat) {
  P = numPlat; const r = azar(2026); plats = [{ x: 0, y: 0, w: BORDE * 2, tipo: 'piso', forma: 'suelo' }]; orbes = [];
  let x = BORDE - 3, y = 0, dir = 1;   /* la ruta sale desde el borde derecho del suelo y cambia de sentido */
  for (let i = 1; i <= P; i++) {
    const et = etapaDe(i), piso = i % 10 === 0 || i === P;
    /* Ruta de lado en zigzag: avanza hacia un lado y cambia de sentido en cada bandera (y a veces antes) */
    const escalon = i > 2 && r() < 0.2;   /* a veces, un escalón alto y corto en lugar de un hueco largo */
    y += escalon ? 2.3 + r() * 0.7 : 1.0 + r() * 1.5 + et * 0.04;
    if (piso) { x += dir * (3 + 2.6 + r() * 1.5); plats.push({ x, y, w: 6, tipo: 'piso', forma: 'nube', bandera: true, final: i === P }); x += dir * 3; dir = -dir; continue; }
    if (et >= 1 && i % 10 > 2 && i % 10 < 8 && r() < 0.07 + et * 0.02) dir = -dir;
    const forma = NOMBRES_FORMA[Math.floor(r() * NOMBRES_FORMA.length)];
    const control = i % 10 === 5;   /* punto de control a mitad de camino entre dos nubes */
    const w = control ? Math.max(2.4, FORMAS[forma]) : Math.max(1.1, FORMAS[forma] - et * 0.11);   /* más angostas arriba */
    x += dir * (w / 2 + (escalon ? 0.7 + r() * 0.6 : 2.6 + r() * 2.2 + et * 0.1));   /* hueco entre plataformas, más largo en las etapas altas */
    const pf = et >= 2 ? 0.16 + et * 0.025 : 0, pm = et >= 1 ? 0.22 + et * 0.03 : 0;   /* frágiles desde la etapa 3, móviles desde la 2, cada vez más */
    const pe = et >= 3 ? 0.1 + (et - 3) * 0.04 : 0;   /* elevadores (suben y bajan) desde la etapa 4 */
    const q = r(), tipo = control ? 'normal' : q < pf ? 'fragil' : q < pf + pm ? 'movil' : q < pf + pm + pe ? 'elevador' : et >= 1 && q >= 0.93 ? 'resorte' : 'normal';
    const p = { x, y, w: tipo === 'resorte' ? 1.6 : w, tipo, forma: tipo === 'resorte' ? 'resorte' : forma, control };
    if (tipo === 'elevador') { p.ampY = 0.7 + r() * 0.5 + et * 0.06; p.vel = 0.9 + r() * 0.5 + et * 0.08; p.fase = r() * 6; }
    if (tipo === 'movil') { p.amp = Math.min(0.8 + et * 0.08, 1.2); p.vel = 0.9 + r() * 0.7 + et * 0.12; p.fase = r() * 6; if (p.amp < 0.4) p.tipo = 'normal'; }
    plats.push(p);
    if (i % 4 === 2) orbes.push({ i: orbes.length, plat: i, x, y: y + 0.9, tomado: false });
    x += dir * p.w / 2;
  }
}

/* ══════════ Escena y portada ══════════ */
const E3 = crearEscena($('ccEscena')); window.__E3 = E3;   /* solo para pruebas */
if (!E3) document.body.insertAdjacentHTML('afterbegin', '<p class="cc-sin3d">Este equipo no puede mostrar gráficos 3D (WebGL). Prueba con otro navegador o computador.</p>');
generar(80); if (E3) E3.construir(plats, etapaDe);
const yo = { x: 0, y: 0, vx: 0, vy: 0, dir: 1, enSuelo: true, plat: 0, aplastaT: 0, coyote: 0, buffer: 0, despegue: 0, dobleUsado: false };
let portada = true, tSim = 0, portadaAntes = 0, portadaC = 0, portadaEnAire = false;
const tarjetaY = () => { const c = document.querySelector('#inicio .ev-card, #inicio .ev-start'); return c ? c.getBoundingClientRect().top : 0; };
function cuadroPortada(t) {
  if (!portada || !E3) return;
  /* El escalador huye, salta, mira con susto a La Recesión y se anima: 10 s que se repiten */
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, c = quieto ? 7.2 : (t / 1000) % 10, dt = Math.min(0.05, (t - (portadaAntes || t)) / 1000), ll = u => portadaC < u && c >= u && c - u < 1; portadaAntes = t;
  const asp = innerWidth / innerHeight, anchoMedio = Math.max(12, 6.2 / (0.4142 * asp)) * 0.85 * 0.4142 * asp;   /* medio ancho visible de la portada */
  const SALTOS = [[1.1, 0.75, 1.5], [4.3, 0.55, 0.8], [4.95, 0.95, 2.4], [8.6, 0.7, 1.3]], pasos = [[0, -0.9], [1.1, -0.1], [1.85, 0.7], [4.3, 0.7], [4.85, 0.45], [5.9, -0.2], [7.6, -0.2], [8.6, -0.75], [9.3, -0.9], [10, -0.9]];
  const k = pasos.findIndex(q => q[0] > c), [ta, xa] = pasos[k - 1], [tb, xb] = pasos[k], xx = xa + (xb - xa) * (c - ta) / (tb - ta), sal = SALTOS.find(q => c >= q[0] && c < q[0] + q[1]), u = sal ? (c - sal[0]) / sal[1] : 0;
  yo.y = sal ? 4 * u * (1 - u) * sal[2] : 0; yo.vy = sal ? 4 * (1 - 2 * u) * sal[2] / sal[1] : 0; yo.enSuelo = !sal; yo.vx = (xb - xa) / (tb - ta) * 2.2;
  yo.x = (asp < 0.75 ? 0 : anchoMedio * (asp > 1.7 && asp < 1.95 ? 0.68 : 0.6)) + xx * (asp < 0.75 ? 0.6 : 1); if (Math.abs(yo.vx) > 0.2) yo.dir = yo.vx > 0 ? 1 : -1; if (c > 2.5 && c < 4.2) yo.dir = -1;
  yo.aplastaT = Math.max(0, yo.aplastaT - dt * 3); if (sal === undefined && portadaEnAire) { yo.aplastaT = 0.6; E3.chispear(yo.x, yo.y + 0.1, '#fff3df', 10, 0.8); } portadaEnAire = !!sal;
  if (ll(2.4)) E3.cara('triste', 1.7); if (ll(4.4)) E3.cara('feliz', 3.4); if (ll(5.3)) E3.chispear(yo.x, yo.y + 1, '#ffd23f', 26, 1.6); portadaC = c;
  E3.render({ portada: true, trueno: sonar.trueno, tarjeta: tarjetaY(), yo, plats, orbes, etapa: 0, racha: 2, sueloBajo: 0 }, t);
  requestAnimationFrame(cuadroPortada);
}
requestAnimationFrame(cuadroPortada);
if (E3) setTimeout(() => E3.conEfk(() => portada || !$('ccCapa').hidden), 1500);   /* efectos de Effekseer, en segundo plano */
$('ccComo').addEventListener('click', () => { $('ccComoCapa').hidden = false; });
/* Elegir personaje (se recuerda en este equipo): galería con ventajas, desventajas y barras */
const ICONO = { chanchito: '🐷', orejas: '🐰', rayo: '⚡', aletas: '🍃', antena: '🧲', armadura: '🛡️', goggles: '🪂', cola: '🌀', resortes: '🔁' };
let nAvatar = 0;
const avatar = (span, d) => {
  span.style.setProperty('--c', d.color); span.style.setProperty('--g', d.gorra); span.dataset.ico = ICONO[d.rasgo] || ''; span.dataset.anim = d.rasgo || 'base';
  if (!span.querySelector('.cc-ojos')) { span.innerHTML = '<i class="cc-ojos"></i>'; span.style.setProperty('--retraso', (nAvatar++ % 7) * -0.37 + 's'); }
};
function ponerPersonaje(id) {
  const d = personaje(id); localStorage.setItem(LS + 'pj', d.id); if (E3) E3.personaje(d);
  avatar($('ccPjAvatar'), d); $('ccPjNombre').textContent = d.nombre; $('ccPjLema').textContent = d.lema;
  document.querySelectorAll('.cc-pj').forEach(b => b.classList.toggle('sel', b.dataset.id === d.id));
  if (R3) R3.elegir(d.id);
}
/* Retratos 3D animados en la galería (si el equipo no tiene 3D, quedan las caras planas) */
let R3 = null; try { R3 = crearRetratos(PERSONAJES); } catch (e) { R3 = null; }
const BARRAS = [['salto', 'Salto'], ['velocidad', 'Velocidad'], ['energia', 'Energía'], ['caida', 'Caída']];
PERSONAJES.forEach(d => {
  const b = el('button', 'cc-pj'); b.type = 'button'; b.dataset.id = d.id;
  let av; if (R3) { av = R3.lienzo(d.id); b.addEventListener('pointerenter', () => R3.encima(d.id)); b.addEventListener('pointerleave', () => R3.encima(null)); }
  else { av = el('span', 'cc-avatar'); avatar(av, d); }
  const barras = el('div', 'cc-pj-barras');
  BARRAS.forEach(([k, txt]) => { const f = el('div', 'cc-barra'); f.append(el('span', null, txt)); const v = el('i'); v.style.setProperty('--v', d.barras[k] / 5); f.append(v); barras.append(f); });
  b.append(av, el('b', 'cc-pj-nombre', d.nombre), el('small', 'cc-pj-lema', d.lema), barras);
  b.addEventListener('click', () => { ponerPersonaje(d.id); sonar.energia(); });
  $('ccPjGrid').append(b);
});
ponerPersonaje(localStorage.getItem(LS + 'pj'));
$('ccPjBoton').addEventListener('click', () => { $('ccPjCapa').hidden = false; if (R3) R3.iniciar(); });
$('ccPjListo').addEventListener('click', () => { $('ccPjCapa').hidden = true; if (R3) R3.detener(); });
$('ccComoCerrar').addEventListener('click', () => { $('ccComoCapa').hidden = true; });

/* ══════════ Inicio (la base) ══════════ */
let estabaEnPausa = false, pausado = false;
const sesion = await iniciarEvaluacion({
  raiz: $('inicio'),
  reglasExtra: 'Cada salto gasta 1 ⚡ de energía. Para recargar, responde preguntas: si aciertas ganas mucha energía y si fallas, poca. Escala la torre lo más alto que puedas; si caes, vuelves a la última nube con bandera. En cada etapa decides si consumes tu energía o la inviertes.',
  alAbrirDocente: () => { estabaEnPausa = pausado; pausado = true; },
  alCerrarDocente: () => { pausado = estabaEnPausa; ultimo = performance.now(); }
});
/* Sala en línea: si el docente abrió una, aquí se espera la salida. null = partida normal, como siempre */
if (!sesion.tarea) oirSala({ ada: sesion.examen.codigo, curso: sesion.estudiante.curso, prueba: sesion.prueba }).catch(() => {});   /* música de la sala: nunca frena la entrada */
const sala = sesion.tarea ? null : await entrarSala({ sesion, personaje: sesion.estadoGuardado ? sesion.estadoGuardado.personaje : sesion.ajustes.personajes === 'equilibrado' ? 'chispa' : personaje(localStorage.getItem(LS + 'pj')).id });
portada = false;
$('portada').hidden = true; $('ccComoCapa').hidden = true; $('ccPjCapa').hidden = true;
document.body.classList.remove('en-portada'); $('juego').hidden = false;

const perfil = await PF.cargar(sesion.estudiante, sesion.prueba);
if (E3) E3.accesorio(perfil.accesorio);

const N = sesion.preguntas.length;
const E_OK = ENERGIA[sesion.ajustes.energia] || ENERGIA.generosa, E_MAL = Math.max(3, Math.round(E_OK / 3));
/* Suspenso: queda fijo durante toda la partida, igual que el personaje. Una partida guardada sin este dato es de antes: tranquila */
const INTENSO = (sesion.estadoGuardado ? sesion.estadoGuardado.suspenso : sesion.ajustes.suspenso) === 'intenso';
/* Altura de la torre: con todo correcto se llega a la cumbre con algo de margen para errores de salto */
generar(Math.max(30, Math.min(260, Math.round(N * E_OK * 0.9 / 10) * 10)));
/* Intenso: misma torre, pero desde la etapa 4 solo guardan las nubes (sin banderín verde a mitad de camino) */
if (INTENSO) plats.forEach((p, i) => { if (p.control && etapaDe(i) >= 3) p.control = false; });
if (E3) E3.construir(plats, etapaDe);
const respondidas = new Set(sesion.respondidas.map(a => a.pos));
const soloEquilibrado = sesion.ajustes.personajes === 'equilibrado';
const elegido = soloEquilibrado ? 'chispa' : personaje(localStorage.getItem(LS + 'pj')).id;
let st = Object.assign({ personaje: elegido, fase: 'escalar', x: 0, y: 0, energia: 8 + fisica(elegido).energiaIni, alturaMax: 0, caidas: 0, piso: 0, tomados: [], etapa: 0, tiempoMs: 0, cumbre: false, racha: 0, suspenso: INTENSO ? 'intenso' : 'tranquilo', tope: +sesion.ajustes.tope || 0, paracaidas: fisica(elegido).paracaidas - (INTENSO ? 1 : 0) }, sesion.estadoGuardado || {});
if (!sesion.estadoGuardado && soloEquilibrado && localStorage.getItem(LS + 'pj') && localStorage.getItem(LS + 'pj') !== 'chispa') setTimeout(() => avisar('En esta evaluación todos juegan con Chispa, el personaje equilibrado.', 4000), 600);
st.eco = Object.assign(DE.nueva(), st.eco || {});   /* decisiones de crecimiento (decisiones.js) */
const COSTO = DE.costo(N, E_OK), impulso = () => DE.IMPULSO[st.eco.capital];
PJ = fisica(st.personaje);      /* el personaje queda fijo durante toda la partida */
if (E3) E3.personaje(personaje(st.personaje));
/* Plataforma de ayuda: queda firme, quieta y con bandera verde */
function afirmar(p) { p.control = true; p.tipo = 'normal'; p.derrumba = p.cae = p.oculta = p.temblor = false; p.temblorT = p.caidaY = p.dx = 0; delete p.xAhora; delete p.yAhora; }
/* Una partida guardada conserva el máximo con el que empezó (las de antes de este ajuste siguen sin límite) */
if (sesion.estadoGuardado && sesion.estadoGuardado.tope === undefined) st.tope = 0;
if ((st.ayudas || []).length) { st.ayudas.forEach(i => { if (plats[i]) afirmar(plats[i]); }); if (E3) E3.construir(plats, etapaDe); }
st.tomados.forEach(k => { if (orbes[k]) orbes[k].tomado = true; });
yo.x = st.x; yo.y = st.y; yo.vx = yo.vy = 0; yo.enSuelo = true; yo.plat = st.piso;
let mirando = false;   /* el podio está a la vista: la escalada espera */
let cerrada = false, terminado = false, enCuenta = !!(sala && sala.salida);   /* enCuenta: 3-2-1 de la sala, nadie se mueve ni responde */
const guardar = () => { if (terminado) return; st.x = +yo.x.toFixed(2); st.y = +yo.y.toFixed(2); sesion.guardarEstado(st); };
/* Ataques entre escaladores (ataques.js): solo en la sala y si el docente los prende. No tocan la nota */
const atq = sala && !sala.solo ? crearAtaques({ sala, st, guardar, avisar: (t, ms) => avisar(t, ms), alCambiar: () => hudAtaques(), conEscudoPoder: () => !!tiene('escudo'),
  alAlerta() { sonar.alerta(); if (E3) E3.cara('triste', 1); },
  alLlegar(t, dir) { (t === 'viento' ? sonar.rafaga : t === 'nube' ? sonar.niebla : sonar.hielo)(); if (E3) { E3.ataque(t, dir); E3.sacudir(0.35); } },
  alAcabar() { if (E3) E3.ataque(null); },
  alBloquear() { sonar.hito(); avisar('🛡️ ¡Lo bloqueaste!', 2200); if (E3) { E3.anillo(yo.x, yo.y + 0.6, '#5fd3ff'); E3.chispear(yo.x, yo.y + 0.6, '#5fd3ff', 18, 1.2); E3.cara('feliz', 1.5); } } }) : null;
const vel = crearVelocidad({ sesion, st, guardar });   /* solo para el ranking, nunca para la nota */
$('ccTiempo').parentElement.hidden = !vel.activa;

/* ══════════ HUD ══════════ */
const medidor = $('ccMedidor');
plats.forEach((p, i) => { if (p.tipo === 'piso' && i > 0 && i < plats.length - 1) { const b = el('b'); b.style.bottom = (100 * p.y / plats[plats.length - 1].y) + '%'; medidor.append(b); } });
function hud() {
  $('ccEnergia').textContent = st.energia; $('ccEnergia').parentElement.classList.toggle('vacia', st.energia === 0);
  $('ccAltura').textContent = Math.round(yo.y) + ' m';
  $('ccTiempo').textContent = vel.texto();
  { const c = $('ccTope'), q = resta(); c.hidden = !st.tope || st.cumbre; if (!c.hidden) { c.textContent = '⏳ ' + Math.floor(q / 60) + ':' + String(Math.floor(q % 60)).padStart(2, '0'); c.classList.toggle('poco', q <= 120); } }
  $('ccPreg').textContent = respondidas.size + ' / ' + N;
  $('ccParaca').textContent = st.paracaidas; $('ccParaca').parentElement.classList.toggle('vacia', st.paracaidas === 0);
  $('ccEtapa').textContent = 'Etapa ' + (etapaDe(Math.max(1, yo.plat)) + 1) + ' · ' + ETAPAS[etapaDe(Math.max(1, yo.plat))].nombre;
  $('ccMedidorYo').style.bottom = Math.min(100, 100 * yo.y / plats[plats.length - 1].y) + '%';
  if (INTENSO) { const g = hayNiebla() ? yo.y - st.niebla : 99; $('ccMedidorNiebla').style.height = hayNiebla() ? Math.max(0, Math.min(100, 100 * st.niebla / plats[plats.length - 1].y)) + '%' : '0'; $('ccMedidorNiebla').hidden = !hayNiebla();
    $('ccPeligro').style.opacity = lentoT > 0 ? 0.75 : Math.max(0, Math.min(1, (7 - g) / 6)); }
  { const d = st.eco, t = [d.capital && '🏭' + d.capital, d.educacion && '🎓' + d.educacion, d.fondo && '🏦' + d.fondo].filter(Boolean).join(' '), e = $('ccEco'); if (e.textContent !== t) e.textContent = t; e.hidden = !t; }
  const quedan = respondidas.size < N; $('ccResponder').hidden = !quedan;
  $('ccResponder').classList.toggle('urgente', quedan && st.energia === 0);
  $('ccMudo').textContent = estaMudo() ? '🔇' : '🔊';
  if (atq || villana) hudAtaques();
}
/* Botón de ataque, alerta con escudo y lo que dura el efecto */
let atqAntes = '';
function hudAtaques() {
  const on = !!(atq && atq.activo && !terminado && !cerrada), vi = !terminado && !cerrada && villana, alV = vi && vi.aviso, efV = vi && vi.efecto, al = (on && atq.alerta) || alV, ef = (on && atq.efecto) || efV, b = $('ccAtaque'), caja = $('ccAlerta'), A = on && ATAQUES[atq.siguiente()], X = (al || ef) && (ATAQUES[(al || ef).tipo] || GOLPES[(al || ef).tipo]);
  const clave = [on, on && atq.listos, on && atq.escudo, al && al.tipo, ef && ef.tipo, A && A.nombre].join();
  if (clave !== atqAntes) { atqAntes = clave;
    b.hidden = !on; $('juego').classList.toggle('con-ataques', on); if (on) { b.classList.toggle('listo', atq.listos > 0); b.querySelector('b').textContent = atq.listos ? A.ico + ' ATACAR' + (atq.listos > 1 ? ' ×' + atq.listos : '') : '⚔ ATAQUE'; b.querySelector('small').textContent = (atq.listos ? A.txt : 'Se gana con 2 aciertos seguidos') + ' · 🛡️ ' + atq.escudo; b.setAttribute('aria-label', atq.listos ? 'Atacar: ' + A.nombre : 'Sin ataques todavía'); }
    caja.hidden = !X; $('ccBloquear').hidden = !(al && al.escudo); document.body.dataset.efecto = ef ? ef.tipo : '';
    if (X) { const flecha = X === ATAQUES.viento || X === GOLPES.soplido ? ((al || ef).dir > 0 ? ' ▶' : ' ◀') : ''; caja.classList.toggle('viene', !!al);
      /* Los dos primeros avisos de cada golpe de La Recesión se explican; después basta el ícono con la barra */
      const mini = GOLPES[(al || ef).tipo] === X && (st.avisos || {})[(al || ef).tipo] > 2; caja.classList.toggle('mini', mini); caja.setAttribute('aria-label', X.nombre); caja.querySelector('b').textContent = (al ? '⚠ ' : '') + X.ico + (mini ? '' : ' ' + X.nombre) + flecha; caja.querySelector('small').textContent = al ? X.aviso : X.durante ? X.durante : X === ATAQUES.viento ? 'Muévete en contra o espera sin saltar' : X === ATAQUES.nube ? 'Cada salto cuesta el doble' : 'Frena antes de llegar al borde'; } }
  if (X) caja.querySelector('i').style.width = Math.max(0, (al || ef).resta * 100) + '%';
}
/* ══════════ Tiempo máximo de escalada ══════════
   Cuenta solo mientras se escala: leer y responder no gasta tiempo. Al cumplirse, la altura queda guardada y se
   responden seguidas las preguntas que falten. La nota sigue saliendo solo de los aciertos. */
const resta = () => Math.max(0, st.tope * 60 - st.tiempoMs / 1000);
function limite() {
  if (!st.tope || st.cumbre || st.agotado) return;
  const q = resta();
  if (q <= 120 && !st.aviso2) { st.aviso2 = true; sonar.alerta(); cartel('⏳ ¡QUEDAN 2 MINUTOS!', 'Sube todo lo que puedas'); }
  if (q <= 30 && !st.aviso30) { st.aviso30 = true; sonar.alerta(); avisar('⏳ Últimos 30 segundos de escalada', 3000); }
  if (q > 0) return;
  const pasado = st.tiempoMs / 1000 - st.tope * 60; if (!(yo.enSuelo && sueloT >= 0.2) && pasado < 5) return;   /* termina el salto en curso */
  if (!yo.enSuelo) { yo.x = xDe(st.piso); yo.y = topeDe(st.piso); yo.plat = st.piso; yo.enSuelo = true; }
  st.agotado = true; sueloT = 1; yo.vx = yo.vy = 0; yo.paraca = false; teclas.clear(); if (villana) villana.cancelar(); if (atq) atq.retirar();
  sonar.niebla(); if (INTENSO) sonar.trueno(); if (E3) { E3.sacudir(0.8); E3.quitarTextos?.(); }
  cartel('⏳ ¡SE ACABÓ EL TIEMPO!', 'Llegaste a ' + Math.round(st.alturaMax) + ' m' + (respondidas.size < N ? ': ahora responde lo que te falta' : ''));
  guardar(); hud(); setTimeout(finalizar, 2600);
}
/* Ayuda: tras tres tropiezos sin alcanzar un nuevo punto guardado, aparece una bandera más cerca (o un paracaídas) */
const TROPIEZOS = 3;
function tropiezo() {
  st.tropiezos = (st.tropiezos || 0) + 1; if (st.tropiezos < TROPIEZOS || st.cumbre) return; st.tropiezos = 0;
  let i = Math.min(st.lejos || 0, INI_FINAL - 1); while (i > st.piso + 1 && (plats[i].control || ['resorte', 'piso'].includes(plats[i].tipo))) i--;
  if (i > st.piso + 1 && !plats[i].control) { afirmar(plats[i]); (st.ayudas ||= []).push(i); if (E3) E3.construir(plats, etapaDe); setTimeout(() => avisar('🚩 Una ayuda: hay una bandera verde más cerca. Písala y guardarás tu avance.', 4500), 1600); }
  else { st.paracaidas++; setTimeout(() => avisar('🪂 Una ayuda: recibes un paracaídas extra.', 4000), 1600); }
  sonar.hito(); guardar(); hud();
}
let avisoT = 0;
function avisar(txt, ms = 2600) { const a = $('ccAviso'); a.textContent = txt; a.classList.add('show'); clearTimeout(avisoT); avisoT = setTimeout(() => a.classList.remove('show'), ms); }
function cartel(t, sub) { const c = $('ccCartel'); c.querySelector('b').textContent = t; c.querySelector('small').textContent = sub || ''; c.classList.remove('show'); void c.offsetWidth; c.classList.add('show'); }
function pulso() { const e = $('ccEnergia').parentElement; e.classList.remove('pulso'); void e.offsetWidth; e.classList.add('pulso'); }

/* ══════════ Preguntas ══════════ */
const capa = $('ccCapa'), card = $('ccCard');
const abierta = () => !capa.hidden;
let botonesOp = null, botonSeguir = null, botonesDec = null;
let preguntaPendiente = false, sueloT = 0;
function abrirPregunta() {
  if (abierta() || terminado || enCuenta || cerrada) return;
  const p = sesion.preguntas.find(x => !respondidas.has(x.pos)); if (!p) return;
  /* Nunca en pleno salto: espera a que el escalador esté parado en una plataforma */
  if (!yo.enSuelo || sueloT < 0.2) { if (!preguntaPendiente && !yo.enSuelo) avisar('La pregunta aparecerá cuando aterrices.', 1500); preguntaPendiente = true; return; }
  preguntaPendiente = false; yo.buffer = 0; yo.vx = 0;
  card.textContent = ''; botonSeguir = null;
  const ops = el('div', 'cc-ops');
  botonesOp = p.options.map((o, i) => { const b = el('button', 'cc-op'); b.append(el('b', 'cc-letra', 'ABCD'[i]), el('span', null, ' ' + o)); b.type = 'button'; b.addEventListener('click', () => responder(p, i)); ops.append(b); return b; });
  card.append(vel.reloj(p.pos), el('h2', null, 'PREGUNTA ' + (respondidas.size + 1) + ' DE ' + N), el('p', 'cc-q', p.q), ops);
  capa.hidden = false; teclas.clear();
}
function responder(p, i) {
  if (cerrada || respondidas.has(p.pos)) return;
  const r = vel.contar(() => sesion.responder(p.pos, i)); respondidas.add(p.pos);
  st.racha = r.ok ? st.racha + 1 : 0; if (E3) E3.cara(r.ok ? 'feliz' : 'triste', 2);
  if (r.ok && st.racha % 3 === 0) ponerRegalo();
  const ataque = r.ok && atq ? atq.acierto(st.racha) : null;
  const extraRacha = st.racha >= 2 ? Math.min(3, st.racha - 1) : 0;
  const educ = r.ok ? DE.porAcierto(st.eco, E_OK) : 0, gana = (r.ok ? E_OK : E_MAL) + extraRacha + educ; st.energia += gana; pulso();
  if (E3) { if (r.ok) { E3.confeti(yo.x, yo.y + 1, 30); E3.anillo(yo.x, yo.y + 0.6, '#ffd23f'); } }
  (r.ok ? sonar.acierto : sonar.fallo)();
  botonesOp.forEach((b, k) => { b.disabled = true; if (k === r.correctaIdx) b.classList.add('ok'); else if (k === i) b.classList.add('bad'); });
  card.append(el('p', 'cc-fb ' + (r.ok ? 'ok' : 'bad'), r.ok ? '¡Correcto! Ganas ' + gana + ' ⚡ de energía.' + (extraRacha ? ' 🔥 Racha de ' + st.racha + ': +' + extraRacha + ' extra.' : '') + (educ ? ' 🎓 Tu educación: +' + educ + '.' : '') : 'No era esa. La correcta es la ' + 'ABCD'[r.correctaIdx] + '.' + ' Ganas solo ' + gana + ' ⚡.'));
  if (ataque) card.append(el('p', 'cc-fb ataque', '⚔ Ganaste un ataque: ' + ataque.ico + ' ' + ataque.nombre.toLowerCase() + '.'));
  if (r.explicacion) card.append(el('p', 'cc-exp', r.explicacion.replace(/\*\*/g, '')));
  const fila = el('div', 'ev-row'); botonSeguir = el('button', 'ev-btn verde', st.cumbre || st.agotado ? (respondidas.size < N ? 'SIGUIENTE ▸' : 'VER MI RESULTADO ▸') : respondidas.size < N ? 'A ESCALAR ▸' : 'ÚLTIMO TRAMO ▸'); botonSeguir.type = 'button';
  botonSeguir.addEventListener('click', cerrarPregunta); fila.append(botonSeguir); card.append(fila);
  guardar(); hud();
}
function cerrarPregunta() {
  capa.hidden = true; botonSeguir = null; ultimo = performance.now();
  const bajo = plats[yo.plat]; if (bajo && bajo.temblorT > 0) bajo.temblorT = Math.max(bajo.temblorT, 0.6);
  respiro(); nieblaEspera = Math.max(nieblaEspera, 1.5); if (atq) atq.calmar(1.5); if (villana) villana.calmar(2.5);
  if ((st.cumbre || st.agotado) && respondidas.size < N) setTimeout(abrirPregunta, 400);
  else if (st.cumbre || st.agotado) finalizar();
}

/* ══════════ Decisión de cada etapa ══════════
   Se abre sola en la primera nube de la etapa, con el escalador de pie; mientras decide, todo espera. */
function tocaDecidir() {
  const p = plats[yo.plat]; if (!yo.enSuelo || sueloT < 0.2 || yo.plat < 1 || !p || p.tipo !== 'piso' || p.final || st.cumbre || st.agotado || terminado || cerrada || enCuenta || abierta()) return false;
  if (st.eco.hechas.includes(etapaDe(yo.plat))) return false;
  return respondidas.size < N || st.energia > COSTO;   /* sin preguntas y sin energía no hay nada que decidir */
}
function abrirDecision() {
  const et = etapaDe(yo.plat), quedan = N - respondidas.size, l = DE.opciones(st.eco, { energia: st.energia, c: COSTO, eOk: E_OK, quedan, recesion: INTENSO });
  yo.buffer = 0; yo.vx = 0; teclas.clear(); card.textContent = ''; botonSeguir = null; botonesOp = null;
  const caja = el('div', 'cc-ops cc-decs');
  botonesDec = l.map((o, i) => {
    const D = DE.OPCIONES[o.id], b = el('button', 'cc-dec ' + o.id), t = el('span', 'cc-dec-txt'); b.type = 'button'; b.dataset.id = o.id; b.disabled = !!o.no;
    const nivel = o.id === 'capital' || o.id === 'educacion' ? ' · nivel ' + Math.min(DE.NIVEL_MAX, st.eco[o.id] + (st.eco[o.id] < DE.NIVEL_MAX ? 1 : 0)) + ' de ' + DE.NIVEL_MAX : '';
    t.append(el('b', null, (i + 1) + '. ' + D.nombre + nivel), el('small', null, o.no || o.txt)); b.append(el('i', 'cc-dec-ico', D.ico), t, el('em', null, o.costo ? '−' + o.costo + ' ⚡' : 'Gratis'));
    b.addEventListener('click', () => decidir(o.id, et)); caja.append(b); return b; });
  card.append(el('h2', null, 'ETAPA ' + (et + 1) + ' · ' + ETAPAS[et].nombre.toUpperCase()), el('p', 'cc-q', '¿Qué haces con tu energía? Tienes ' + st.energia + ' ⚡.'), caja);
  if (quedan && st.energia <= COSTO) { const f = el('div', 'ev-row'), b = el('button', 'cc-dec-resp', '⚡ RESPONDER UNA PREGUNTA PRIMERO'); b.type = 'button'; b.addEventListener('click', () => { capa.hidden = true; botonesDec = null; abrirPregunta(); }); f.append(b); card.append(f); }
  capa.hidden = false; sonar.etapa();
}
function decidir(id, et) {
  if (cerrada || terminado || !botonesDec || st.eco.hechas.includes(et)) return; botonesDec = null;
  st.energia -= DE.elegir(st.eco, id, et, COSTO);
  const D = DE.OPCIONES[id]; if (id !== 'consumir') { sonar.hito(); pulso(); if (E3) { E3.anillo(yo.x, yo.y + 0.6, '#ffd23f'); E3.cara('feliz', 1.5); } } else sonar.energia();
  avisar(D.ico + ' ' + (id === 'consumir' ? 'Consumes ahora: tienes ' + st.energia + ' ⚡ para saltar.' : id === 'capital' ? 'Más capital: tus saltos rinden más desde ahora.' : id === 'educacion' ? 'Más educación: cada acierto te dará más energía.' : 'Tu fondo tiene ' + st.eco.fondo + ' ⚡ para resistir a La Recesión.'), 3200);
  cerrarPregunta(); guardar(); hud();
}

/* ══════════ Controles ══════════ */
const teclas = new Set();
const MAPA = { ArrowLeft: 'izq', KeyA: 'izq', ArrowRight: 'der', KeyD: 'der', ArrowUp: 'saltar', KeyW: 'saltar', Space: 'saltar' };
addEventListener('keydown', e => {
  if (enCuenta || cerrada || (e.target.closest && e.target.closest('input,select,textarea'))) return;
  if (abierta()) {
    if (botonesDec) { const b = !e.repeat && botonesDec[{ Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3 }[e.code]]; if (b && !b.disabled) b.click(); return; }   /* solo números: A y D son para moverse */
    const k = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, KeyA: 0, KeyB: 1, KeyC: 2, KeyD: 3 }[e.code];
    if (k != null && botonesOp && botonesOp[k] && !botonesOp[k].disabled) botonesOp[k].click();
    else if (e.code === 'Enter' && botonSeguir) { e.preventDefault(); botonSeguir.click(); }
    return;
  }
  if (e.code === 'Enter') { e.preventDefault(); abrirPregunta(); return; }
  if (e.code === 'KeyM') { alternarMudo(); hud(); return; }
  if (e.code === 'KeyZ') { cambiarZoom(); return; }
  if (e.code === 'KeyP') { alternarPausa(); return; }
  if (atq && atq.activo && !e.repeat && !pausado && !mirando) { if (e.code === 'KeyX') { e.preventDefault(); atq.lanzar(); return; } if (e.code === 'KeyC') { e.preventDefault(); atq.bloquear(); return; } }
  const a = MAPA[e.code]; if (!a) return;
  e.preventDefault(); if (a === 'saltar' && !teclas.has('saltar')) yo.buffer = 0.12; teclas.add(a);
});
addEventListener('keyup', e => { const a = MAPA[e.code]; if (a) teclas.delete(a); });
addEventListener('blur', () => teclas.clear());
if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('tactil');
addEventListener('touchstart', () => document.body.classList.add('tactil'), { once: true, passive: true });
document.querySelectorAll('#ccTactil button').forEach(b => {
  const k = b.dataset.k;
  const on = e => { e.preventDefault(); b.classList.add('on'); if (k === 'saltar') yo.buffer = 0.12; teclas.add(k); try { b.setPointerCapture(e.pointerId); } catch (_) {} };
  const off = e => { e.preventDefault(); b.classList.remove('on'); teclas.delete(k); };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
});
$('ccResponder').addEventListener('click', abrirPregunta);
/* pointerdown: en celular el otro pulgar suele estar en el salto. El clic de teclado (detail 0) también vale */
[['ccAtaque', 'lanzar'], ['ccBloquear', 'bloquear']].forEach(([id, f]) => { const usar = e => { e.preventDefault(); if (atq && !pausado && !mirando && !abierta()) atq[f](); }; $(id).addEventListener('pointerdown', usar); $(id).addEventListener('click', e => { if (e.detail === 0) usar(e); }); });
$('ccMudo').addEventListener('click', () => { alternarMudo(); hud(); });
function cambiarZoom() { if (E3) avisar('Cámara: ' + E3.zoom(), 1200); }
$('ccZoom').addEventListener('click', cambiarZoom);
function alternarPausa() { pausado = !pausado; $('ccPausa').textContent = pausado ? '▶' : '⏸'; if (pausado) avisar('Pausa. Pulsa ▶ o P para seguir.', 100000); else { $('ccAviso').classList.remove('show'); ultimo = performance.now(); } }
$('ccPausa').addEventListener('click', alternarPausa);

/* ══════════ Simulación ══════════ */
let quietoSinEnergia = 0, guardarT = 0;
/* Objetos que caen desde la etapa 3: más seguidos en cada etapa; un aviso rojo marca dónde caerán */
let caidas = [], caidaT = 4, caidaId = 0;
/* Tras una pregunta o una caída, nada cae encima durante 1,5 s */
function respiro() { if (atq) atq.calmar(2); if (villana) villana.calmar(3); caidas = caidas.filter(o => o.y < yo.y - 1 || Math.abs(o.x - yo.x) > 3); caidaT = Math.max(caidaT, 1.5); }
const adelante = () => { const n = plats[Math.min(plats.length - 1, yo.plat + 1)]; return (n.xAhora ?? n.x) >= yo.x ? 1 : -1; };
function peligros(dt) {
  const et = etapaDe(Math.max(1, yo.plat));
  if (et >= 2 && !st.cumbre) { caidaT -= dt; if (caidaT <= 0) { caidaT = Math.max(1.5, 5.2 - et * 0.5) * (0.7 + Math.random() * 0.6);
    caidas.push({ id: caidaId++, x: yo.x + adelante() * (0.5 + Math.random() * 3.5), y: yo.y + 17, vy: -4, aviso: 0, tipo: Math.floor(Math.random() * 3) }); } }
  caidas.forEach(o => {
    if (o.aviso > 0) { o.aviso -= dt; return; }
    o.vy = Math.max(-16, o.vy - 20 * dt); o.y += o.vy * dt;
    if (tiene('escudo') && Math.abs(o.x - yo.x) < 1.1 && Math.abs(o.y - (yo.y + 0.55)) < 1.1) { o.fuera = true; if (E3) { E3.chispear(o.x, o.y, '#5fd3ff', 14, 1.2); E3.texto(o.x, o.y, '¡Bloqueado!'); } return; }
    if (Math.abs(o.x - yo.x) < 0.65 && Math.abs(o.y - (yo.y + 0.55)) < 0.75) {   /* golpe: empuja al escalador y lo hace caer */
      o.fuera = true; st.golpes = (st.golpes || 0) + 1;
      if (PJ.empuje > 0) { yo.vx = (yo.x >= o.x ? 1 : -1) * 7 * PJ.empuje; yo.vy = 3.5; yo.enSuelo = false; yo.despegue = yo.y; } else if (E3) E3.texto(yo.x, yo.y + 1, '¡Ni lo siento!');
      sonar.crujir(); if (E3) { E3.cara('triste', 1.2); E3.chispear(o.x, o.y, '#ff6b5e', 16, 1.2); E3.texto(yo.x, yo.y + 1, '¡Golpe!', 'mal'); E3.sacudir(0.6); }
    }
    if (o.y < yo.y - 18) o.fuera = true;
  });
  caidas = caidas.filter(o => !o.fuera);
}
/* ══════════ Suspenso intenso ══════════
   La niebla de la recesión sube detrás del escalador. Avanza solo dentro de paso(): se detiene al leer una
   pregunta, en pausa, con la ventana oculta y en el podio. Si lo alcanza, vuelve al último punto guardado con
   algo menos de energía; nunca termina la partida ni toca la nota. */
const NIEBLA = { correa: 11, atras: 9, costo: 3 };
let nieblaEspera = 3, latidoT = 0, quietoT = 0, lentoT = 0, temblorFinalT = 0;
let cubre = null, llegadaT = 0, aturdidoT = 0;
/* Lo que se oscurece: noche cerrada cuando está cerca, algo menos si la dejas atrás */
const cuantaNoche = () => !INTENSO || st.niebla == null ? 0 : st.cumbre ? 0.35 : llegadaT > 0 ? 1 : 0.72 + 0.28 * Math.max(0, Math.min(1, (11 - (yo.y - st.niebla)) / 5));
const villana = INTENSO ? crearVillana({ yo, lugar: i => ({ x: xDe(i), y: topeDe(i) }), escudo: () => !!tiene('escudo'),
  alAviso(a) { const v = st.avisos ||= {}; v[a.tipo] = (v[a.tipo] || 0) + 1; sonar.alerta(); hudAtaques(); },
  alGolpe(g) {
    if (g.tipo === 'soplido') { sonar.rafaga(); if (g.dio && E3) { E3.ataque('viento', g.dir); E3.sacudir(0.3); } }
    else { sonar.rayo(); if (E3) { E3.rayo(g.x, g.y); E3.sacudir(g.dio ? 0.8 : 0.35); }
      if (g.dio) { const pierde0 = Math.max(0, Math.min(etapaDe(Math.max(1, yo.plat)) < 3 ? 1 : 2, st.energia - 1)), paga = DE.cubrir(st.eco, pierde0); const pierde = pierde0 - paga; st.energia -= pierde; st.rayos = (st.rayos || 0) + 1; aturdidoT = 0.5; yo.buffer = 0; if (E3) { E3.cara('triste', 1.2); if (pierde) E3.texto(yo.x, yo.y + 0.9, '−' + pierde + ' ⚡', 'mal'); else if (paga) E3.texto(yo.x, yo.y + 0.9, '🏦 −' + paga); } pulso(); hud(); }
      else if (!g.freno && Math.abs(yo.x - g.x) < 3 && Math.abs(yo.y - g.y) < 4) { if (E3) { E3.texto(yo.x, yo.y + 0.9, '¡Esquivado!'); E3.cara('feliz', 1); } } }
    if (g.freno) { sonar.hito(); avisar('🛡️ ¡Tu escudo lo frenó!', 2000); }
    hudAtaques(); },
  alAcabar() { if (E3 && !(atq && atq.efecto)) E3.ataque(null); hudAtaques(); } }) : null;
function pasoVillana(dt) {
  if (!villana) return; aturdidoT = Math.max(0, aturdidoT - dt); const otro = !!(atq && (atq.alerta || atq.efecto));
  villana.paso(dt, { libre: hayNiebla() && !otro && nieblaEspera <= 0, cerca: yo.y - (st.niebla ?? -99) < 8, etapa: etapaDe(Math.max(1, yo.plat)), energia: st.energia });
  if (villana.ocupada && atq && !otro) atq.calmar(0.3);   /* nunca dos ataques a la vez */
}
const hayNiebla = () => INTENSO && st.niebla != null && !st.cumbre;
function restaurarTorre() { plats.forEach(p => { if (p.cae || p.oculta || p.temblorT > 0) { p.cae = p.oculta = p.temblor = false; p.temblorT = 0; p.caidaY = 0; } }); }
function niebla(dt) {
  if (!INTENSO || st.cumbre) return;
  /* Unos segundos de calma y de día; después cae la noche y empieza la persecución */
  if (st.niebla == null) { if (st.tiempoMs < LLEGA * 1000 || !yo.enSuelo) return;
    st.niebla = yo.y - NIEBLA.correa; nieblaEspera = 2; llegadaT = 5; sonar.niebla(); sonar.trueno(); cartel('⛈ ¡LLEGA LA RECESIÓN!', 'Cae la noche: sube y esquiva sus ataques'); if (E3) { E3.sacudir(0.7); E3.cara('triste', 1.5); } return; }
  llegadaT = Math.max(0, llegadaT - dt);
  quietoT = teclas.size || !yo.enSuelo ? 0 : quietoT + dt;
  const et = etapaDe(Math.max(1, yo.plat)), dist = yo.y - st.niebla;
  if (nieblaEspera > 0) nieblaEspera -= dt;
  else if (dist > NIEBLA.correa) st.niebla += Math.min(6 * dt, dist - NIEBLA.correa);   /* nunca se queda tan atrás que deje de asustar */
  else if (!(quietoT > 8 && dist < 2.5)) st.niebla += (0.5 + et * 0.07) * dt;   /* si nadie está jugando, espera cerca */
  latidoT -= dt; if (dist < 6 && latidoT <= 0) { sonar.latido(dist); latidoT = 0.42 + Math.max(0, dist) * 0.1; }
  if (yo.y < st.niebla && st.eco.fondo > 0) {   /* el fondo de ahorro paga el golpe: conserva su altura */
    const paga = DE.cubrir(st.eco, DE.GOLPE), i = yo.plat; st.eco.salvadas++; sonar.hito();
    restaurarTorre(); yo.x = xDe(i); yo.y = yo.despegue = topeDe(i); yo.vx = yo.vy = 0; yo.paraca = false; aterrizar(i, yo.y); respiro();
    st.niebla = yo.y - NIEBLA.atras; nieblaEspera = 3;
    if (E3) { E3.anillo(yo.x, yo.y + 0.6, '#3bb273'); E3.sacudir(0.5); E3.cara('feliz', 1.5); }
    avisar('🏦 ¡Tu fondo pagó el golpe (' + paga + ' ⚡)! Conservas tu altura.' + (st.eco.fondo ? '' : ' Ya no te queda ahorro.'), 3800); hud(); guardar();
  } else if (yo.y < st.niebla) {
    const pierde = Math.max(0, Math.min(NIEBLA.costo, st.energia - 1)), p = plats[st.piso];
    st.energia -= pierde; st.caidas++; tropiezo(); st.atrapadas = (st.atrapadas || 0) + 1; sonar.caida();
    restaurarTorre(); yo.x = p.x; yo.y = yo.despegue = topeDe(st.piso); yo.vx = yo.vy = 0; yo.paraca = false; aterrizar(st.piso, yo.y); respiro();
    st.niebla = yo.y - NIEBLA.atras; nieblaEspera = 3;
    if (E3) { E3.cara('triste', 1.8); E3.sacudir(1); }
    avisar('💨 ¡Te alcanzó la recesión! Vuelves a tu último punto guardado' + (pierde ? ' y pierdes ' + pierde + ' ⚡.' : '.'), 3500); pulso(); hud(); guardar();
  }
}
/* Últimos 10 m: tiembla la torre y se derrumba lo que queda atrás (nunca las nubes ni la cumbre) */
const INI_FINAL = INTENSO ? Math.max(plats.length - 9, plats.findIndex(p => p.y >= plats[plats.length - 1].y - 10)) : Infinity;
const enFinal = () => INTENSO && !st.cumbre && yo.plat >= INI_FINAL;
function tramoFinal(i) {
  if (i < INI_FINAL || i === plats.length - 1) return;
  if (!st.vioFinal) { st.vioFinal = true; sonar.niebla(); cartel('¡ÚLTIMOS METROS!', 'La torre se derrumba detrás de ti'); if (E3) E3.sacudir(0.9); }
  for (let j = INI_FINAL; j < i; j++) { const p = plats[j]; if (p.tipo !== 'piso' && !p.control && !p.cae && !p.oculta && !(p.temblorT > 0)) { p.derrumba = true; p.temblorT = 0.35 + (i - j) * 0.1; } }
}

const topeDe = i => (plats[i].yAhora ?? plats[i].y) - (plats[i].caidaY || 0);
const xDe = i => plats[i].xAhora ?? plats[i].x;
function paso(dt) {
  tSim += dt; st.tiempoMs += dt * 1000; peligros(dt); poderes(dt); niebla(dt); pasoVillana(dt); limite(); if (st.agotado) return; if (atq) atq.paso(dt);
  if (enFinal()) { temblorFinalT -= dt; if (temblorFinalT <= 0) { temblorFinalT = 1.1 + Math.random(); if (E3) E3.sacudir(0.4); sonar.temblor(); } }
  /* Un instante de cámara lenta en las caídas grandes: deja ver si te salvas */
  if (yo.enSuelo) yo.lento = false; else if (INTENSO && !yo.lento && !yo.paraca && yo.vy < -9 && yo.despegue - yo.y > 2.6) { yo.lento = true; lentoT = 0.45; }
  /* Plataformas móviles y frágiles */
  plats.forEach(p => {
    if (p.tipo === 'elevador') p.yAhora = p.y + Math.sin(tSim * p.vel + p.fase) * p.ampY;
    if (p.tipo === 'movil') { const nx = p.x + Math.sin(tSim * p.vel + p.fase) * p.amp; p.dx = nx - (p.xAhora ?? nx); p.xAhora = nx; }
    if (p.tipo === 'fragil' || p.derrumba) {
      if (p.temblorT > 0) { p.temblorT -= dt; p.temblor = true; if (p.temblorT <= 0) { p.temblor = false; p.cae = true; p.caidaY = 0; sonar.crujir(); if (E3) E3.chispear(xDe(plats.indexOf(p)), p.y - 0.3, '#a8743f', 12); } }
      if (p.cae) { p.caidaY += dt * 9; if (p.caidaY > 8) { p.cae = false; p.oculta = true; p.regen = 4; } }
      if (p.oculta) { p.regen -= dt; if (p.regen <= 0) { p.oculta = false; p.caidaY = 0; } }
    }
    if (p.rebote > 0) p.rebote = Math.max(0, p.rebote - dt * 4);
  });
  const dir = aturdidoT > 0 ? 0 : (teclas.has('der') ? 1 : 0) - (teclas.has('izq') ? 1 : 0); if (aturdidoT > 0) yo.buffer = 0;
  if (dir) yo.dir = dir;
  const hielo = atq && atq.tiene('hielo') && !tiene('escudo');
  const acel = yo.enSuelo ? (hielo ? (dir ? 15 : 4) : dir && dir * yo.vx < 0 ? 70 : dir ? 42 : 42 * PJ.frenado) : (yo.paraca ? 34 : 26) * PJ.aire;
  yo.vx += Math.max(-acel * dt, Math.min(acel * dt, dir * VMAX * PJ.vmax - yo.vx));
  sueloT = yo.enSuelo ? sueloT + dt : 0;
  if (preguntaPendiente && sueloT >= 0.2) { abrirPregunta(); if (abierta()) return; }
  if (tocaDecidir()) { abrirDecision(); return; }
  /* Salto: con margen al dejar el borde y al pulsar antes de aterrizar */
  yo.aleteo = Math.max(0, (yo.aleteo || 0) - dt);
  yo.coyote = yo.enSuelo ? 0.12 : Math.max(0, yo.coyote - dt); yo.buffer = Math.max(0, yo.buffer - dt);
  if (yo.paraca) yo.buffer = 0;
  if (yo.buffer > 0 && (yo.coyote > 0 || (!yo.enSuelo && (!yo.dobleUsado || (tiene('alas') && !(yo.aleteo > 0))) && yo.buffer > 0.1))) {
    const doble = !(yo.coyote > 0);
    yo.buffer = 0;
    const gratis = tiene('alas') || tiene('super');
    const costo = doble && !tiene('alas') ? PJ.dobleCosto : 1, cobra = atq && atq.tiene('nube') ? Math.min(st.energia, costo * 2) : costo;   /* la inflación nunca impide un salto que se podía pagar */
    const ahorra = !gratis && PJ.ahorro && ((st.saltosPagados || 0) + 1) % PJ.ahorro === 0;
    if (st.energia >= costo || gratis || ahorra) {
      if (ahorra) { st.saltosPagados = 0; if (E3) E3.texto(yo.x, yo.y + 0.6, '¡Gratis!'); }
      else if (!gratis && DE.saltoGratis(st.eco, cobra)) { if (E3) E3.texto(yo.x, yo.y + 0.6, '🏭 ¡Gratis!'); }
      else if (!gratis) { st.energia -= cobra; if (cobra > costo && E3) E3.texto(yo.x, yo.y + 0.6, '−' + cobra + ' ⚡', 'mal'); st.saltosPagados = (st.saltosPagados || 0) + 1; } yo.enSuelo = false; yo.coyote = 0; yo.paraca = false;
      if (doble && tiene('alas')) { yo.vy = Math.max(yo.vy, 4.5); yo.aleteo = 0.35; yo.dobleUsado = true; sonar.doble(); if (E3) E3.anillo(yo.x, yo.y + 0.2, '#ffffff'); }
      else if (doble) { yo.vy = DOBLE * PJ.doble * impulso() * (tiene('super') ? 1.25 : 1); yo.dobleUsado = true; sonar.doble(); if (E3) E3.anillo(yo.x, yo.y + 0.2); }
      else { yo.vy = SALTO * PJ.salto * impulso() * (tiene('super') ? 1.3 : 1); yo.despegue = yo.y; yo.dobleUsado = false; sonar.salto(); if (E3) E3.polvo(yo.x, yo.y, 0.6);
        const base = plats[yo.plat]; if (base && base.dx) yo.vx += base.dx / dt; }
      if (!gratis && st.energia === 1 && respondidas.size < N) avisar('¡Te queda 1 ⚡! Pulsa RESPONDER cuando estés sobre una plataforma.', 2500);
      hud();
    }
    else { sonar.sinEnergia(); if (respondidas.size < N) { avisar('¡Sin energía! Responde una pregunta para seguir saltando.'); abrirPregunta(); } }
  }
  /* Encima de una plataforma móvil, el escalador viaja con ella */
  if (yo.enSuelo && plats[yo.plat] && plats[yo.plat].dx) yo.x += plats[yo.plat].dx;
  yo.x += yo.vx * dt;
  /* Ráfaga: se resiste con la tecla contraria. En el suelo arrastra hasta el borde, pero no tumba a quien espera quieto */
  if (atq && atq.tiene('viento')) { const e = atq.efecto; if (e) { const nx = yo.x + e.dir * (yo.enSuelo ? 1.6 : 2.2) * dt, p = plats[yo.plat]; if (!yo.enSuelo || (p && Math.abs(nx - xDe(yo.plat)) <= p.w / 2)) yo.x = nx; } }
  if (villana && villana.efecto) { const nx = yo.x + villana.efecto.dir * (yo.enSuelo ? 1.4 : 2) * dt, p = plats[yo.plat]; if (!yo.enSuelo || (p && Math.abs(nx - xDe(yo.plat)) <= p.w / 2)) yo.x = nx; }
  if (yo.enSuelo) {
    const p = plats[yo.plat];
    if (!p || p.oculta || p.cae || Math.abs(yo.x - xDe(yo.plat)) > p.w / 2 + 0.22) { yo.enSuelo = false; yo.despegue = yo.y; }
    else yo.y = topeDe(yo.plat);
  }
  if (!yo.enSuelo) {
    paracaidas();
    const yAntes = yo.y, vyAntes = yo.vy;
    yo.vy = yo.paraca ? Math.max(-PARACA_V, yo.vy - GRAV * 0.5 * dt) : Math.max(tiene('alas') ? -6 : -PJ.vterm, yo.vy - (tiene('alas') ? GRAV * 0.6 : gravCaida(yo.vy)) * dt); yo.y += yo.vy * dt;
    if (yo.vy <= 0) {
      let mejor = -1, mejorY = -Infinity;
      plats.forEach((p, i) => { if (p.oculta || p.cae) return; const top = topeDe(i), cerca = Math.abs(yo.x - xDe(i)) <= p.w / 2 + BORDE_ATERRIZA;
        if (yAntes >= top - (p.tipo === 'elevador' ? 0.25 : 0.02) && yo.y <= top && cerca && top > mejorY) { mejor = i; mejorY = top; }
        /* Ayuda de cornisa: en lo más alto del salto, si los pies quedaron apenas bajo el borde, sube a la plataforma */
        else if (vyAntes > 0 && top > yo.y && top - yo.y <= CORNISA && cerca && top > mejorY) { mejor = i; mejorY = top; } });
      if (mejor >= 0) aterrizar(mejor, mejorY);
      /* Red de seguridad: si cae por debajo de la última nube con bandera, vuelve a ella */
      else if (yo.y < plats[st.piso].y - 4) { if (INTENSO) { restaurarTorre(); if (st.niebla != null) { st.niebla = Math.min(st.niebla, plats[st.piso].y - NIEBLA.atras); nieblaEspera = Math.max(nieblaEspera, 2); } } yo.x = plats[st.piso].x; yo.vx = 0; yo.paraca = false; aterrizar(st.piso, plats[st.piso].y); respiro(); }
    }
  }
  if (yo.aplastaT > 0) yo.aplastaT = Math.max(0, yo.aplastaT - dt * 3);
  /* Energía flotante */
  orbes.forEach(o => { if (!o.tomado && Math.abs(o.x - yo.x) < 0.6 && Math.abs(o.y - (yo.y + 0.5)) < 0.8) {
    o.tomado = true; st.tomados.push(o.i); st.energia++; sonar.energia(); pulso(); if (E3) { E3.texto(o.x, o.y, '+1 ⚡'); E3.chispear(o.x, o.y, '#ffe14a', 14, 1.2); E3.anillo(o.x, o.y, '#ffe14a'); } hud(); } });
  if (yo.y > st.alturaMax) {
    st.alturaMax = yo.y;
    const hito = Math.floor(st.alturaMax / 10) * 10;
    if (hito >= 10 && hito > (st.hito || 0)) { st.hito = hito; sonar.hito(); cartel('¡' + hito + ' m!', ['¡Vas volando!', '¡Imparable!', '¡Qué escalador!', '¡Sigue así!', '¡Casi en las nubes!'][hito / 10 % 5]); if (E3) { E3.confeti(yo.x, yo.y + 1.5, 40); E3.cara('feliz', 1.5); } }
  }
  /* Sin energía y sin preguntas: la escalada termina */
  if (respondidas.size >= N && st.energia === 0 && st.eco.fondo > 0 && !st.cumbre) { st.energia = st.eco.fondo; st.eco.fondo = 0; sonar.energia(); pulso(); avisar('🏦 Usas lo que te quedaba en el fondo: +' + st.energia + ' ⚡.', 3500); hud(); }
  if (respondidas.size >= N && st.energia === 0 && yo.enSuelo && !st.cumbre && !st.agotado) {
    quietoSinEnergia += dt; if (quietoSinEnergia > 2.5) { avisar('Se acabó tu energía: llegaste a ' + Math.round(st.alturaMax) + ' m.'); finalizar(); }
  } else quietoSinEnergia = 0;
  guardarT += dt; if (guardarT > 2) { guardarT = 0; guardar(); }
}
/* ══════════ Superpoderes ══════════
   Con 3 aciertos seguidos aparece una caja de regalo en una plataforma de adelante;
   al tocarla da un poder corto al azar. Se ganan respondiendo bien, no por suerte. */
const PODERES = {
  alas:   { ico: '🕊️', nombre: 'ALAS',        txt: 'Aletea en el aire todas las veces que quieras, sin gastar energía', dur: 3 },
  escudo: { ico: '🛡️', nombre: 'ESCUDO',      txt: 'Los objetos rebotan y las plataformas frágiles aguantan', dur: 8 },
  iman:   { ico: '🧲', nombre: 'IMÁN',        txt: 'Atraes la energía ⚡ que flota cerca', dur: 8 },
  super:  { ico: '🚀', nombre: 'SÚPER SALTO', txt: 'Saltos más altos y gratis', dur: 6 }
};
const tiene = t => st.poder && st.poder.tipo === t;
function ponerRegalo() {
  if (st.regalo != null) return;
  for (let i = yo.plat + 2; i < plats.length - 1; i++) if (plats[i].tipo !== 'fragil' && plats[i].tipo !== 'resorte') { st.regalo = i; break; }
  if (st.regalo != null) avisar('🎁 ¡Racha de 3! Hay un regalo con un superpoder más adelante.', 4000);
}
function darPoder() {
  /* Orden fijo, igual para todos: así el poder no depende de la suerte */
  const ORDEN = ['escudo', 'super', 'iman', 'alas'], tipo = ORDEN[(st.regalos || 0) % ORDEN.length], P = PODERES[tipo]; st.regalos = (st.regalos || 0) + 1;
  st.regalo = null; st.poder = { tipo, resta: P.dur };
  cartel(P.ico + ' ' + P.nombre, P.txt); sonar.hito(); if (E3) { E3.poder(tipo); E3.confeti(yo.x, yo.y + 1, 40); E3.cara('feliz', 2); }
  hudPoder(); guardar();
}
function hudPoder() {
  const b = $('ccPoder'); if (!st.poder) { b.hidden = true; return; }
  const P = PODERES[st.poder.tipo]; b.hidden = false;
  b.querySelector('b').textContent = P.ico + ' ' + P.nombre; b.querySelector('i').style.width = Math.max(0, st.poder.resta / P.dur * 100) + '%';
}
function poderes(dt) {
  if (st.regalo != null) { const p = plats[st.regalo]; if (Math.abs(yo.x - xDe(st.regalo)) < 0.8 && Math.abs(yo.y + 0.5 - (topeDe(st.regalo) + 0.8)) < 1) darPoder(); else if (p.oculta) st.regalo = null; }
  const radioIman = tiene('iman') ? 6 : PJ.iman;
  if (radioIman && !tiene('iman')) orbes.forEach(o => { if (o.tomado) return; const dx = yo.x - o.x, dy = yo.y + 0.5 - o.y; if (dx * dx + dy * dy < radioIman * radioIman) { o.x += dx * dt * 3; o.y += dy * dt * 3; } });
  if (!st.poder) return;
  st.poder.resta -= dt;
  if (tiene('iman')) orbes.forEach(o => { if (o.tomado) return; const dx = yo.x - o.x, dy = yo.y + 0.5 - o.y; if (dx * dx + dy * dy < 36) { o.x += dx * dt * 3; o.y += dy * dt * 3; } });
  if (st.poder.resta <= 0) { st.poder = null; if (E3) E3.poder(null); avisar('Se acabó tu superpoder.'); }
  hudPoder();
}

/* Tutorial: una pista corta en cada una de las primeras plataformas */
function tutorial(i) {
  if (st.tuto == null || i < st.tuto) return;
  const tactil = document.body.classList.contains('tactil');
  const pistas = [
    tactil ? '👆 Muévete con ◀ ▶ y salta con ⤒' : '⌨️ Muévete con ← → y salta con ↑ o Espacio',
    '✨ En el aire, salta otra vez: ¡doble salto! (gasta 1 ⚡)',
    '⚡ Cada salto gasta 1 de energía. Recoge los ⚡ que flotan.',
    '❓ Pulsa RESPONDER para ganar energía: acertar da mucha más.',
    '🟢 Las banderas verdes guardan tu avance: si caes, vuelves ahí.'
  ];
  if (i >= pistas.length) { st.tuto = null; return; }
  st.tuto = i + 1; avisar(pistas[i], 5000);
}
function aterrizar(i, top) {
  const p = plats[i], cayo = yo.despegue - top, golpe = Math.min(1, -yo.vy / 24), salvado = yo.paraca;
  if (salvado) { yo.paraca = false; if (E3) E3.texto(yo.x, yo.y + 0.4, '🪂 ¡A salvo!'); }
  yo.y = top; yo.enSuelo = true; yo.plat = i; yo.paracaUsado = false; yo.aplastaT = 0.35 + golpe * 0.4; yo.dobleUsado = false; sonar.aterrizar();
  if (E3) { E3.polvo(yo.x, yo.y, 0.5 + golpe); if (golpe > 0.75) E3.sacudir(golpe * 0.8); }
  yo.vy = 0;
  if (p.tipo === 'resorte') {   /* trampolín: lanza alto sin gastar energía */
    yo.vy = RESORTE * PJ.resorte; yo.enSuelo = false; yo.despegue = yo.y; p.rebote = 1; sonar.resorte();
    if (E3) { E3.anillo(yo.x, yo.y, '#4fd1a5'); E3.chispear(yo.x, yo.y + 0.2, '#4fd1a5', 12); E3.texto(yo.x, yo.y, '¡BOING!'); }
  }
  if (cayo > 3.6 && !salvado) { if (E3) E3.cara('triste', 1.5); st.caidas++; tropiezo(); sonar.caida(); if (E3) { E3.texto(yo.x, yo.y, '−' + Math.round(cayo) + ' m', 'mal'); E3.sacudir(0.9); } avisar('¡Caíste ' + Math.round(cayo) + ' m! Mira bien antes de saltar.'); }
  if (p.tipo === 'fragil' && !(p.temblorT > 0) && !tiene('escudo')) p.temblorT = Math.max(0.4, 0.7 - etapaDe(i) * 0.04);
  if ((p.tipo === 'piso' || p.control) && i > st.piso) {
    st.piso = i; st.tropiezos = 0; if (E3) { E3.confeti(xDe(i) + (p.control ? 0 : p.w / 2 - 0.4), yo.y + 1.6, p.control ? 30 : 50); E3.sacudir(0.3); } sonar.bandera();
    if (i < plats.length - 1) { const g = $('ccGuardado'); g.classList.remove('show'); void g.offsetWidth; g.classList.add('show'); }
  }
  if (st.energia === 0 && respondidas.size < N && p.tipo !== 'resorte' && !tiene('alas') && !tiene('super')) preguntaPendiente = true;
  st.lejos = Math.max(st.lejos || 0, i);
  if (i >= 1 && i <= 5) tutorial(i);
  const et = etapaDe(i);
  if (et > st.etapa) { st.etapa = et; sonar.etapa(); cartel('ETAPA ' + (et + 1), ETAPAS[et].nombre); }
  tramoFinal(i);
  if (i === plats.length - 1 && !st.cumbre) {
    st.cumbre = true; if (sala && !sala.solo && !st.llegada) st.llegada = Math.max(1, Math.round((sala.hora() - sala.inicio) / 1000));   /* el mismo reloj para todos */ sonar.cumbre(); cartel('¡CUMBRE!', 'Llegaste a lo más alto del crecimiento');
    if (E3) E3.fiesta();
    if (E3) for (let k = 0; k < 6; k++) setTimeout(() => { E3.confeti(yo.x + (k % 3 - 1) * 2, yo.y + 1, 70); E3.sacudir(0.4); }, k * 300);
    if (respondidas.size < N) { avisar('Responde las preguntas que faltan para cerrar tu escalada.', 4000); setTimeout(abrirPregunta, 1800); }
    else setTimeout(finalizar, 2600);
  }
  guardar(); hud();
}

/* Paracaídas: 2 por partida. Se abre solo cuando la caída no tiene una plataforma cerca debajo;
   frena la caída y deja guiar al escalador hasta una plataforma */
function paracaidas() {
  if (yo.paraca || yo.paracaUsado || st.paracaidas <= 0 || tiene('alas') || yo.vy > -2) return;
  /* Mientras le quede el doble salto, primero puede salvarse solo */
  if (!yo.dobleUsado && st.energia > 0 && yo.y > yo.despegue - 1.5) return;
  /* ¿Puede todavía aterrizar en una plataforma que no cuente como caída, moviéndose en el aire? Entonces no hace falta */
  const v = Math.max(0, -yo.vy);
  for (let i = 0; i < plats.length; i++) {
    const p = plats[i]; if (p.oculta || p.cae) continue;
    const top = topeDe(i); if (top > yo.y || top < yo.despegue - 3.6) continue;
    const g = GRAV * PJ.caida, t = (-v + Math.sqrt(v * v + 2 * g * (yo.y - top))) / g;
    if (Math.abs(yo.x - xDe(i)) - p.w / 2 <= VMAX * PJ.vmax * t + 0.2) return;
  }
  yo.paraca = true; yo.paracaUsado = true; st.paracaidas--; yo.vy = Math.max(yo.vy, -PARACA_V);
  sonar.doble(); if (E3) E3.anillo(yo.x, yo.y + 1.5, '#ffffff');
  avisar(st.paracaidas ? '🪂 ¡Paracaídas! Guíalo con ◀ ▶ hacia una plataforma. Te queda 1.' : '🪂 ¡Paracaídas! Guíalo con ◀ ▶ hacia una plataforma. Era el último.', 3000);
  hud(); guardar();
}

/* Dónde aterrizará el escalador si sigue igual (para la marca en el aire) */
function marcaAterrizaje() {
  if (yo.enSuelo || tiene('alas')) return null;
  let x = yo.x, y = yo.y, vy = yo.vy; const dt = 1 / 30;
  for (let k = 0; k < (yo.paraca ? 150 : 75); k++) {
    const yA = y, vA = vy; vy = yo.paraca ? Math.max(-PARACA_V, vy - GRAV * 0.5 * dt) : Math.max(-PJ.vterm, vy - gravCaida(vy) * dt); y += vy * dt; x += yo.vx * dt;
    if (vy <= 0) for (let i = 0; i < plats.length; i++) { const p = plats[i]; if (p.oculta || p.cae) continue; const top = topeDe(i), cerca = Math.abs(x - xDe(i)) <= p.w / 2 + BORDE_ATERRIZA;
      if (cerca && ((yA >= top - 0.02 && y <= top) || (vA > 0 && top > y && top - y <= CORNISA))) return { x, y: top, mala: p.tipo === 'fragil' }; }
  }
  return { x, y: null };
}

/* Plataforma más alta debajo del escalador (para su sombra) */
function sueloBajo() {
  let mejor = null;
  plats.forEach((p, i) => { if (p.oculta) return; const top = topeDe(i); if (top <= yo.y + 0.01 && Math.abs(yo.x - xDe(i)) <= p.w / 2 && (mejor == null || top > mejor)) mejor = top; });
  return mejor;
}

/* ══════════ Sala en línea: compañeros en la montaña, puntos en el medidor y lugar ══════════
   Cada uno se dibuja respecto a su plataforma (las móviles no van sincronizadas entre equipos).
   Todo es adorno: no chocan, no estorban y no tocan ni la energía ni la nota. */
const otros = new Map(); let salaFin = null;
const posDe = m => { const i = Math.min(plats.length - 1, m.lugar); return { x: xDe(i) + m.dx, y: topeDe(i) + m.dy }; };
function alCambiarSala(s) {
  if (atq) atq.alLeer(s);
  const caja = $('ccSala'), ahora = performance.now(), vistos = new Set();
  const lista = s ? s.jugadores : [];
  lista.forEach(j => {
    if (j.id === sala.yoId || !j.activo || (j.fin && !j.llegada)) return;   /* quien ya terminó sin cumbre se retira de la montaña */
    vistos.add(j.id); let o = otros.get(j.id);
    if (!o) { const d = personaje(j.personaje), punto = el('u'); punto.style.background = d.color; medidor.append(punto); o = { id: j.id, nombre: j.nombre, color: d.color, gorra: d.gorra, punto, de: j, a: j, t: ahora }; otros.set(j.id, o); }
    else if (o.a.seq !== j.seq) { o.de = o.a; o.a = j; o.t = ahora; }
    o.punto.style.bottom = Math.min(100, j.prog * 100) + '%';
  });
  otros.forEach((o, k) => { if (!vistos.has(k)) { o.punto.remove(); otros.delete(k); } });
  caja.hidden = !s || lista.length < 2; if (!s) return;
  const yo = s.yo, n = lista.length;
  $('ccSalaLugar').textContent = yo ? '👥 Vas ' + yo.pos + '.º de ' + n : '👥 ' + n + ' en la sala';
  const ver = lista.slice(0, 3); if (yo && !ver.includes(yo)) ver.push(yo);
  $('ccSalaLista').textContent = ''; ver.forEach(j => { const li = el('li', j === yo ? 'yo' : null); li.append(el('span', null, j.pos + '. ' + j.nombre), el('em', null, j.llegada > 0 ? '🏁' : j.puntos + ' m')); $('ccSalaLista').append(li); });
  if (s.estado === 'fin' && !salaFin) { salaFin = s; otros.forEach(o => o.punto.remove()); otros.clear(); if (!terminado) avisar((yo ? 'La carrera terminó: quedaste ' + yo.pos + '.º de ' + n + '. ' : 'La carrera terminó. ') + 'Sigue a tu ritmo: tu nota depende de tus respuestas.', 7000); }
}
/* Los 12 más cercanos, moviéndose con suavidad entre un dato y el siguiente */
function companeros(now) {
  if (!otros.size) return null;
  const l = []; otros.forEach(o => { const k = Math.min(1, (now - o.t) / CADA), a = posDe(o.de), b = posDe(o.a), dx = b.x - a.x, dy = b.y - a.y, lejos = Math.hypot(dx, dy);
    const aire = k < 1 && lejos > 0.8; l.push({ id: o.id, nombre: o.nombre, color: o.color, gorra: o.gorra, x: a.x + dx * k, y: a.y + dy * k + (aire ? Math.sin(k * Math.PI) * Math.min(1.8, lejos * 0.25) : 0), dir: dx < 0 ? -1 : 1 }); });
  return l.filter(o => Math.abs(o.y - yo.y) < 16 && Math.abs(o.x - yo.x) < 26).sort((a, b) => Math.abs(a.y - yo.y) - Math.abs(b.y - yo.y)).slice(0, 12);
}
/* El docente cerró la sala o se acabó el tiempo de clase (porHora): se detiene el juego. Con todo respondido se
   registra la nota; si faltan preguntas, queda guardado sin nota y sin gastar el intento */
function cerrarPartida(porHora) {
  if (terminado || cerrada) return;
  if (respondidas.size >= N) { capa.hidden = true; finalizar(); return; }
  vel.interrumpir();   /* lo interrumpió el docente: al volver, la pregunta empieza de cero */
  guardar(); cerrada = true; corriendo = false; musica(false); teclas.clear();
  if (porHora && sesion.tarea) avisoPlazo(respondidas.size, N);
  else if (porHora) avisoTiempo(respondidas.size, N);
  else { avisoCerrada('Tu docente cerró la sala. Tu avance quedó guardado: respondiste ' + respondidas.size + ' de ' + N + ' preguntas. Todavía no tienes nota; si tu docente te lo indica, vuelve a entrar con tu nombre y continúas donde ibas.'); sesion.esperarNota(); }
}
function iniciarSala() {
  sesion.alCerrarse(() => cerrarPartida(true));
  if (!sala) return;
  relojSala(sala, $('ccSalaTiempo'));
  if (st.cumbre && !st.llegada && sala.llegadaPrevia) st.llegada = sala.llegadaPrevia;
  const alto = plats[plats.length - 1].y;
  sala.alCambiar(alCambiarSala);
  sala.alCerrarse(() => cerrarPartida(false));
  sala.mover(() => { const i = yo.plat; return { lugar: i, dx: yo.x - xDe(i), dy: yo.enSuelo ? 0 : yo.y - topeDe(i), puntos: st.alturaMax, prog: st.alturaMax / alto, llegada: st.llegada || 0 }; }, dormirOculto);   /* el puesto y los compañeros se mantienen al día aunque la ventana no se vea */
  /* Podio en la pantalla del estudiante al terminar la competencia o cerrarse la sala */
  podioEnJuego({ sala, ada: sesion.examen.titulo || '', curso: sesion.estudiante.curso, vel: vel, jugando: () => !terminado && !cerrada, ocupado: () => abierta(),
    alAbrir() { mirando = true; teclas.clear(); }, alCerrar() { mirando = false; ultimo = performance.now(); } });
}

/* ══════════ Final ══════════ */
async function finalizar() {
  if (terminado) return;
  if (respondidas.size < N) { abrirPregunta(); return; }
  st.fase = 'fin';
  if (!st.metrosDados) { st.metrosAntes = perfil.metros; perfil.metros += Math.round(st.alturaMax); perfil.partidas = (perfil.partidas || 0) + 1; st.metrosDados = true; }
  PF.guardar(sesion.estudiante, perfil, sesion.prueba);   /* antes de enviar la nota, por si se cierra la pestaña */
  guardar(); terminado = true;
  const salaTermina = sala ? sala.terminar() : null;   /* en paralelo: no demora ni condiciona la nota */
  const res = await sesion.terminar({ metricas: { ...vel.metrica(), altura: Math.round(st.alturaMax), tiempo: Math.round(st.tiempoMs), caidas: st.caidas, timeMs: Math.round(st.tiempoMs) } });
  $('juego').hidden = true; corriendo = false; musica(false); document.body.classList.add('en-final'); if (E3) E3.quitarTextos();
  const sg = Math.round(st.tiempoMs / 1000), tSg = Math.floor(sg / 60) + ':' + String(sg % 60).padStart(2, '0');
  sesion.mostrarResumen($('final'), res, { titulo: st.cumbre ? '¡LLEGASTE A LA CUMBRE!' : st.agotado ? 'SE ACABÓ EL TIEMPO DE ESCALADA' : 'ESCALADA TERMINADA', subtitulo: 'Llegaste a la etapa ' + (st.etapa + 1) + ': ' + ETAPAS[st.etapa].nombre + (st.cumbre ? ', en lo más alto de la economía.' : '.'),
    datos: [[Math.round(st.alturaMax) + ' m', 'Altura máxima'], vel.activa ? [vel.texto(), 'Tiempo de respuesta'] : [tSg, 'Tiempo escalando'], [st.caidas, 'Caídas']], extras: [...(vel.activa ? [['Tiempo de respuesta (aciertos)', vel.texto()]] : []), ['Altura máxima', Math.round(st.alturaMax) + ' m'], ['Tiempo escalando', Math.floor(sg / 60) + ' min ' + (sg % 60) + ' s'], ['Caídas', st.caidas], ...(INTENSO ? [['Veces que te alcanzó la niebla', st.atrapadas || 0], ['Rayos que te dieron', st.rayos || 0]] : []), ...(st.eco.hist.length ? [['Decisiones por etapa', st.eco.hist.map(h => ETAPAS[h[0]].nombre + ': ' + DE.OPCIONES[h[1]].nombre.toLowerCase()).join('; ')]] : []), ['Personaje', personaje(st.personaje).nombre]] });
  explicarCrecimiento(); recompensas();
  if (salaTermina) salaTermina.then(s => { const t = tarjetaSala(salaFin || s, sala); if (t) $('final').append(t); }).catch(() => {});
}

/* Cierre: qué decidió en cada etapa, qué le costó y qué le devolvió */
function explicarCrecimiento() {
  const R = DE.resumen(st.eco); if (!R) return;
  const t = el('div', 'ev-card cc-premios cc-crece'), fila = el('ol', 'cc-crece-fila'); t.append(el('h3', null, '📈 Cómo creciste'));
  st.eco.hist.forEach(([e, id]) => { const li = el('li', id); li.append(el('i', null, DE.OPCIONES[id].ico), el('b', null, ETAPAS[e].nombre), el('small', null, id === 'consumir' ? 'Consumir' : id === 'capital' ? 'Capital' : id === 'educacion' ? 'Educación' : 'Ahorro')); fila.append(li); });
  t.append(fila, ...R.textos.map(x => el('p', 'cc-crece-txt', x)), el('p', 'cc-crece-idea', '💡 ' + R.idea)); $('final').append(t);
}

/* Recompensas: los metros de esta escalada se suman al perfil (una sola vez) y desbloquean accesorios */
function recompensas() {
  const antes = st.metrosAntes ?? perfil.metros;
  const nuevos = PF.ACCESORIOS.filter(a => a.metros > antes && a.metros <= perfil.metros);
  const tarjeta = el('div', 'ev-card cc-premios');
  tarjeta.append(el('h3', null, '🎁 Tus recompensas'));
  const sig = PF.siguiente(perfil.metros);
  tarjeta.append(el('p', 'cc-premios-txt', 'Llevas ' + perfil.metros + ' m escalados en el año (+' + Math.round(st.alturaMax) + ' m hoy).' + (sig ? ' Te faltan ' + (sig.metros - perfil.metros) + ' m para: ' + sig.nombre + '.' : ' ¡Desbloqueaste todo!')));
  if (nuevos.length) tarjeta.append(el('p', 'cc-premios-nuevo', '✨ ¡Nuevo! ' + nuevos.map(a => a.nombre).join(', ')));
  const fila = el('div', 'cc-premios-fila');
  const pintar = () => { fila.textContent = ''; PF.ACCESORIOS.forEach(a => {
    const libre = perfil.metros >= a.metros, b = el('button', 'cc-premio' + (perfil.accesorio === a.id ? ' sel' : '') + (libre ? '' : ' bloq'), libre ? a.nombre : '🔒 ' + a.metros + ' m'); b.type = 'button'; b.disabled = !libre;
    b.addEventListener('click', () => { perfil.accesorio = a.id; if (E3) E3.accesorio(a.id); PF.guardar(sesion.estudiante, perfil, sesion.prueba); pintar(); });
    fila.append(b); }); };
  pintar(); tarjeta.append(fila, el('p', 'cc-premios-nota', 'El accesorio elegido lo lleva tu escalador en las próximas ADAs.'));
  $('final').append(tarjeta);
}

/* ══════════ Bucle ══════════ */
let ultimo = performance.now(), corriendo = true, acum = 0;
function cuadro(now) {
  const dt = Math.min((now - ultimo) / 1000, 0.1); ultimo = now;
  if (!pausado && !mirando && !enCuenta && !cerrada && !document.hidden && !abierta() && !terminado && !st.agotado) {
    let paso1 = dt; if (lentoT > 0) { lentoT -= dt; paso1 = dt * 0.35; st.tiempoMs += (dt - paso1) * 1000; }   /* el reloj no se frena */
    acum += paso1; let n = 0;
    while (acum >= PASO && n < 8 && !abierta()) { acum -= PASO; n++; paso(PASO); }
    if (n) hud();
  } else acum = 0;
  if (E3) E3.render({ yo, plats, orbes, caidas, ade: adelante(), etapa: etapaDe(Math.max(1, yo.plat)), racha: st.racha, sueloBajo: sueloBajo(), marca: marcaAterrizaje(), regalo: st.regalo != null ? { x: xDe(st.regalo), y: topeDe(st.regalo) + 0.8 } : null, mejor: st.alturaMax, otros: companeros(now), niebla: st.agotado && INTENSO ? (cubre = Math.min(yo.y + 1.5, (cubre ?? st.niebla ?? yo.y - 9) + 0.07)) : hayNiebla() ? st.niebla : null, noche: cuantaNoche(), trueno: () => sonar.trueno(), villana: villana && hayNiebla() ? { aviso: villana.aviso, presente: llegadaT > 0 || villana.ocupada || !!st.agotado, dir: (villana.aviso || villana.efecto || {}).tipo === 'soplido' ? (villana.aviso || villana.efecto).dir : 0 } : null }, now);
  nivelSala(pausado ? 0 : abierta() ? 0.5 : 1); musica(corriendo && !pausado && !musicaSala(), etapaDe(Math.max(1, yo.plat)), enFinal(), hayNiebla());
  if (corriendo) requestAnimationFrame(cuadro);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) ultimo = performance.now(); else guardar(); });

/* ══════════ Arranque ══════════ */
requestAnimationFrame(t => { ultimo = t; requestAnimationFrame(cuadro); });
iniciarSala();
if (enCuenta) { hud(); await salidaComun(sala, x => (x === 'ya' ? sonar.hito : sonar.energia)()); enCuenta = false; teclas.clear(); yo.buffer = 0; ultimo = performance.now(); }
hud(); if (st.poder && E3) E3.poder(st.poder.tipo); hudPoder();
if (sesion.estadoGuardado) avisar('Continúas donde ibas: ' + Math.round(yo.y) + ' m de altura.');
else { st.tuto = 0; tutorial(0); }
if (st.agotado) { sueloT = 1; yo.enSuelo = true; setTimeout(finalizar, 800); }
else if (st.cumbre && respondidas.size < N) setTimeout(abrirPregunta, 800);
window.__cc = { DE, COSTO, tocaDecidir, abrirDecision, decidir, limite, tropiezo, atq, villana, cuantaNoche, INTENSO, NIEBLA, INI_FINAL, enFinal, sala, otros, ponerPJ: id => { PJ = fisica(id); st.personaje = id; if (E3) E3.personaje(personaje(id)); }, get PJ() { return PJ; }, get caidas() { return caidas; }, peligros, marcaAterrizaje, darPoder, ponerRegalo, perfil, PODERES, E3, get st() { return st; }, yo, plats, orbes, sesion, teclas, paso, abrirPregunta, E_OK, get respondidas() { return respondidas; } };   /* solo para pruebas */
