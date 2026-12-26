/* Efectos de movimiento del escalador: siluetas en el doble salto, cinta de luz en el aire, frenazo con polvo y cabeza y brazos con retraso.
   Solo dibuja: lee dónde está el escalador y nunca cambia su salto, su energía ni la niebla. */
import { crearEfectos } from './efectos.js';

export function crearMovimiento({ scene, renderer, camera, polvo }) {
  const fx = crearEfectos({ scene, renderer }), aire = fx.cinta({ ancho: 0.2, vida: 0.42, color: '#dff6ff', fuerza: 0.6 });
  /* Effekseer: mejora los efectos cuando ya cargó; si no está, ef devuelve false y queda el efecto de siempre */
  let efk = null, guias = []; const ef = (n, x, y, z, esc, giro) => !!efk && efk.lanza(n, x, y, z, { esc, giro });
  const q = { suelo: true, doble: false, vx: 0, vy: 0, sil: 0, faltan: 0, r: 0, v: 0, y: 0, frena: 0, x: 0 };
  /* s: escalador; yo: su figura; cabeza y brazos: piezas ya posadas por la escena */
  function cuadro(e, s, dt, { yo, cabeza, brazos, pared }) {
    const x = s.x, y = s.y, juega = !e.portada, salto = Math.hypot(x - q.x, y - q.y) > 4; if (salto) aire.cortar(); q.x = x; q.y = y;
    if (juega && dt > 0) {
      if (q.suelo && !s.enSuelo && s.vy > 2 && !ef('salto', x, y + 0.08, 0.5, 0.8)) { fx.onda(x, y + 0.08, 0.4, '#ffffff', { radio: 1, vida: 0.35 }); for (let k = 0; k < 8; k++) fx.luz(x + (fx.azar() - 0.5) * 0.7, y + 0.1, 0.4, '#e6fbff', { vy: 1 + fx.azar() * 2, tam: 0.24, vida: 0.4 }); }
      if (!q.suelo && s.enSuelo && !salto) { const f = Math.min(1, -q.vy / 18); if (f > 0.25 && !ef('cae', x, y + 0.08, 0.5, 0.6 + 0.6 * f)) { fx.onda(x, y + 0.08, 0.4, '#ffe9b8', { radio: 0.9 + 1.4 * f, vida: 0.45 }); fx.estallido(x, y + 0.12, 0.4, '#fff0cf', 8 + 16 * f, 0.7 + 0.5 * f, { plano: true, grav: 1, tam: 0.26, vida: 0.45 }); } }
      if (s.dobleUsado && !q.doble) { q.faltan = 4; q.sil = 0; if (!ef('doble', x, y + 0.25, 0.5, 0.8)) { fx.fogonazo(x, y + 0.3, 0.3, '#ffd84a', 1.9); fx.onda(x, y + 0.1, 0.3, '#ffd84a', { radio: 1.9, vida: 0.45 }); fx.estallido(x, y + 0.2, 0.3, '#ffd23f', 24, 0.9, { color2: '#ffffff', grav: 2 }); } }
      q.sil -= dt; if (q.faltan > 0 && q.sil <= 0) { q.faltan--; q.sil = 0.055; fx.silueta(yo, ['#8a4dff', '#c04dff', '#ff5c9a', '#ffb23f'][q.faltan], 0.42); }
      /* frenazo: iba rápido y cambia de dirección */
      q.frena -= dt; if (s.enSuelo && q.frena <= 0 && Math.abs(q.vx) > 3 && (s.vx - q.vx) * Math.sign(q.vx) < -0.35) { q.frena = 0.3; const d = Math.sign(q.vx); polvo(x + d * 0.25, y, 0.7); for (let k = 0; k < 7; k++) fx.luz(x + d * 0.3, y + 0.06, 0.4, k % 2 ? '#fff0cf' : '#ffc76a', { vx: d * (1.5 + fx.azar() * 3), vy: 0.8 + fx.azar(), tam: 0.2, vida: 0.35, grav: 3 }); }
      if (!s.enSuelo) { aire.color(s.paraca ? '#ffd76a' : s.dobleUsado ? '#ffe27a' : (e.racha || 0) >= 2 ? '#ffd23f' : '#ffffff'); aire.ancho = 0.14 + Math.min(0.16, Math.abs(s.vy) * 0.012); aire.punto(x, y + 0.5, 0); }
      fx.velocidad(s.vy < -14 ? Math.min(0.6, (-s.vy - 14) / 14) : 0);
    } else fx.velocidad(0);
    /* cabeza y brazos llegan un poco después que el cuerpo */
    const ac = dt > 0 ? Math.max(-60, Math.min(60, (s.vx - q.vx) / dt)) : 0; q.v += (-q.r * 210 - q.v * 12 + ac * 0.55) * dt; q.r = Math.max(-0.38, Math.min(0.38, q.r + q.v * dt));
    cabeza.rotation.z += q.r; cabeza.rotation.x = s.enSuelo ? 0 : Math.max(-0.22, Math.min(0.25, -s.vy * 0.018)); if (s.enSuelo) brazos.forEach(b => { b.rotation.z += q.r * 0.12; });
    q.suelo = s.enSuelo; q.doble = s.dobleUsado; q.vx = s.vx; q.vy = s.enSuelo ? 0 : s.vy; fx.cuadro(dt, camera);
  }
  const brillo = (x, y, color, n, f) => { fx.fogonazo(x, y, 0.4, color, 0.9 + f * 0.5); fx.estallido(x, y, 0.4, color, n, f, { color2: '#ffffff', grav: 4 }); };
  const gala = (x, y, n) => { const cs = ['#ff4d5a', '#ffd23f', '#4fd1a5', '#5fb8ff', '#b58cff']; if (ef('gala', x, y, 0.6, 0.7)) return; fx.onda(x, y, 0.2, '#ffd23f', { radio: 2.6, vida: 0.6, suelo: false }); cs.forEach(c => fx.estallido(x, y, 0.4, c, n / 6, 1.5, { grav: 3, tam: 0.3, vida: 1 })); };
  /* Llamar justo después de renderer.render */
  function encima(dt) { if (efk) { efk.siguen(guias); efk.cuadro(dt); } guias = []; }
  return { fx, ef, encima, sigue: g => { if (!efk || fx.potencia <= 0.5) return false; guias.push(g); return true; }, ponEfk: k => { efk = k; }, get efk() { return efk; }, cuadro, brillo, gala };
}
