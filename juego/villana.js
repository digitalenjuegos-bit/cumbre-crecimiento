/* ══════════════════════════════════════════════════════════════════════════
   La Recesión ataca: soplido y rayo, siempre con aviso. Solo con el suspenso en «intenso».
   Todo corre dentro de paso(): se detiene al leer una pregunta, en pausa o con el podio a la vista.
   Nunca deja la energía en cero, no tumba a quien espera quieto y no toca respuestas ni nota.
   ══════════════════════════════════════════════════════════════════════════ */
export const GOLPES = {
  soplido: { ico: '💨', nombre: 'SOPLIDO DE LA RECESIÓN', aviso: 'Te empujará: ve en contra o espera sin saltar', durante: 'Ve en contra o espera sin saltar', seg: 1.5, dur: 1.5 },
  rayo:    { ico: '⚡', nombre: 'RAYO DE LA RECESIÓN', aviso: 'Sal del círculo o salta', durante: '', seg: 1.6, dur: 0 }
};
export const RADIO = 0.95, LLEGA = 12;      /* metros que alcanza el rayo · segundos de calma al empezar */
const CADA = [14, 14, 13, 12, 12, 11, 9, 9];  /* segundos entre ataques, por etapa */

/* yo = escalador · lugar(i) → {x, y} de la plataforma i · alGolpe({tipo, dio, x, y, dir}) */
export function crearVillana({ yo, lugar, escudo, alAviso, alGolpe, alAcabar }) {
  let espera = 5, n = 0, aviso = null, efecto = null, calma = 0;
  const cancelar = () => { const habia = aviso || efecto; aviso = efecto = null; if (habia) alAcabar(); };
  return {
    get aviso() { return aviso && { ...aviso, resta: aviso.t / GOLPES[aviso.tipo].seg, ...(aviso.tipo === 'rayo' ? punto(aviso) : {}) }; },
    get efecto() { return efecto && { ...efecto, resta: efecto.t / GOLPES[efecto.tipo].dur }; },
    get lanzados() { return n; },
    get ocupada() { return !!(aviso || efecto); },
    calmar(seg) { calma = Math.max(calma, seg); cancelar(); },
    cancelar,
    /* libre = puede atacar ahora · cerca = la niebla está a pocos metros */
    paso(dt, { libre, cerca, etapa, energia }) {
      if (efecto) { efecto.t -= dt; if (efecto.t <= 0) { efecto = null; alAcabar(); } return; }
      if (!libre) { if (aviso) cancelar(); return; }
      if (calma > 0) { calma -= dt; return; }
      if (aviso) { aviso.t -= dt; if (aviso.t > 0) return;
        const a = aviso; aviso = null;
        if (a.tipo === 'rayo') { const p = punto(a), dio = yo.enSuelo && yo.plat === a.i && Math.abs(yo.x - p.x) < RADIO; alGolpe({ tipo: 'rayo', dio: dio && !escudo(), freno: dio && escudo(), ...p }); alAcabar(); }
        else if (escudo()) { alGolpe({ tipo: 'soplido', dio: false, freno: true, dir: a.dir }); alAcabar(); }
        else { efecto = { tipo: 'soplido', dir: a.dir, t: GOLPES.soplido.dur }; alGolpe({ tipo: 'soplido', dio: true, dir: a.dir }); }
        return; }
      espera -= dt * (cerca ? 1 : 0.65); if (espera > 0) return;
      /* Se turnan; el rayo espera a que esté de pie y no se lanza a quien ya no tiene con qué saltar */
      const tipo = n % 2 && energia > 1 ? 'rayo' : 'soplido'; if (tipo === 'rayo' && !yo.enSuelo) return;
      n++; espera = CADA[Math.min(CADA.length - 1, etapa)];
      aviso = { tipo, t: GOLPES[tipo].seg, dir: n % 4 < 2 ? 1 : -1 }; if (tipo === 'rayo') { aviso.i = yo.plat; aviso.dx = yo.x - lugar(yo.plat).x; }
      alAviso(aviso);
    },
    probar(tipo) { calma = 0; espera = 0; n = tipo === 'rayo' ? 1 : 0; }   /* solo para pruebas */
  };
  function punto(a) { const p = lugar(a.i); return { x: p.x + a.dx, y: p.y }; }
}
