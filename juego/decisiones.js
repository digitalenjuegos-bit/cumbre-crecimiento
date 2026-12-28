/* ══════════════════════════════════════════════════════════════════════════
   Decisiones de crecimiento: en la primera nube de cada etapa el escalador elige qué hacer con su energía.
   Reglas puras (sin pantalla), las mismas para todos. Nunca tocan las preguntas ni la nota.
   Consumir no cambia nada; invertir cuesta energía hoy y rinde después, así que conviene temprano.
   ══════════════════════════════════════════════════════════════════════════ */
export const NIVEL_MAX = 3, GOLPE = 6;                 /* GOLPE: lo que el fondo paga cuando te alcanza La Recesión */
export const RINDE = [0, 0.08, 0.15, 0.21];            /* parte de los saltos que sale gratis: rendimientos decrecientes */
export const IMPULSO = [1, 1.015, 1.025, 1.033];       /* y cada salto llega un poco más alto */
export const extraEduc = eOk => Math.max(1, Math.round(eOk / 9));      /* energía extra por acierto y por nivel */
/* El costo crece con el número de preguntas: así invertir rinde parecido en partidas cortas y largas */
export const costo = (n, eOk) => Math.max(2, Math.min(Math.round(eOk * 0.6), Math.round(n * extraEduc(eOk) * 0.3)));
export const nueva = () => ({ capital: 0, educacion: 0, fondo: 0, hechas: [], hist: [], gasto: { capital: 0, educacion: 0, ahorro: 0 }, cobro: { capital: 0, educacion: 0 }, resto: 0, salvadas: 0, cubierto: 0 });

export const OPCIONES = {
  consumir:  { ico: '🏃', nombre: 'CONSUMIR', corto: 'consumiste' },
  capital:   { ico: '🏭', nombre: 'INVERTIR EN CAPITAL', corto: 'invertiste en capital' },
  educacion: { ico: '🎓', nombre: 'INVERTIR EN EDUCACIÓN', corto: 'invertiste en educación' },
  ahorro:    { ico: '🏦', nombre: 'AHORRAR EN UN FONDO', corto: 'ahorraste' }
};

/* Lo que se puede elegir ahora: [{ id, costo, txt, no }] · no = por qué no se puede */
export function opciones(d, { energia, c, eOk, quedan, recesion }) {
  const falta = energia < c + 1 ? 'Te falta energía: cuesta ' + c + ' ⚡' : '';
  const sube = Math.round((RINDE[Math.min(NIVEL_MAX, d.capital + 1)] || 0) * 100);
  const l = [
    { id: 'consumir', costo: 0, txt: 'Guardas toda tu energía para saltar ahora.' },
    { id: 'capital', costo: c, txt: 'Saltas más alto y ' + sube + ' de cada 100 saltos te salen gratis el resto de la partida.', no: d.capital >= NIVEL_MAX ? 'Ya tienes el nivel máximo' : falta },
    { id: 'educacion', costo: c, txt: 'Cada acierto te dará +' + extraEduc(eOk) + ' ⚡ más desde ahora. Te quedan ' + quedan + (quedan === 1 ? ' pregunta.' : ' preguntas.'), no: d.educacion >= NIVEL_MAX ? 'Ya tienes el nivel máximo' : quedan < 1 ? 'Ya no te quedan preguntas' : falta }
  ];
  if (recesion) l.push({ id: 'ahorro', costo: c, txt: 'Si La Recesión te golpea, paga el fondo y no pierdes altura. Lo que sobre lo usas al final.', no: falta });
  return l;
}
/* Aplica la elección y devuelve la energía que cuesta */
export function elegir(d, id, etapa, c) {
  const pago = id === 'consumir' ? 0 : c;
  if (id === 'capital') d.capital++; if (id === 'educacion') d.educacion++; if (id === 'ahorro') d.fondo += c;
  if (pago) d.gasto[id] += pago;
  d.hechas.push(etapa); d.hist.push([etapa, id]); return pago;
}
/* ¿Este salto sale gratis? Se acumula sin suerte: igual para todos con las mismas decisiones */
export function saltoGratis(d, cuesta) {
  if (!d.capital) return false;
  d.resto += RINDE[d.capital]; if (d.resto < 1) return false;
  d.resto -= 1; d.cobro.capital += cuesta; return true;
}
export function porAcierto(d, eOk) { const g = d.educacion * extraEduc(eOk); d.cobro.educacion += g; return g; }
/* El fondo cubre hasta `cuanto`; devuelve lo que pagó */
export function cubrir(d, cuanto) { const p = Math.min(d.fondo, cuanto); d.fondo -= p; d.cubierto += p; return p; }

/* Explicación del resultado, solo con lo que de verdad pasó en la partida */
export function resumen(d) {
  const inv = d.gasto.capital + d.gasto.educacion, dio = d.cobro.capital + d.cobro.educacion, n = d.hist.length;
  const ni = d.hist.filter(h => h[1] === 'capital' || h[1] === 'educacion').length, t = [];
  if (!n) return null;
  if (!ni) t.push('No invertiste en ninguna de tus ' + n + ' decisiones: tuviste más energía al principio, pero tus saltos y tus aciertos rindieron lo mismo de principio a fin.');
  else {
    t.push('Invertiste en ' + ni + ' de ' + n + (n === 1 ? ' decisión' : ' decisiones') + ': gastaste ' + inv + ' ⚡ y te devolvieron ' + dio + ' ⚡.');
    t.push(dio > inv ? 'Valió la pena: dejaste de consumir un poco y después pudiste subir más.' : dio === inv ? 'Quedaste igual: recuperaste justo lo que pusiste.' : 'No alcanzaste a recuperarla. Una inversión necesita tiempo para rendir: cuanto antes la haces, más devuelve.');
  }
  if (d.gasto.ahorro) t.push(d.salvadas ? 'Tu fondo de ahorro te sostuvo ' + (d.salvadas === 1 ? 'una vez' : d.salvadas + ' veces') + ' cuando te alcanzó La Recesión.' : 'Ahorraste ' + d.gasto.ahorro + ' ⚡ por si llegaba un golpe fuerte de La Recesión, y no te alcanzó.');
  return { inv, dio, n, ni, textos: t, idea: 'Crecer mañana exige dejar de consumir algo hoy: ese es el costo de oportunidad de invertir.' };
}
