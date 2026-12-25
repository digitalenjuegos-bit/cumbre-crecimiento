/* ══════════════════════════════════════════════════════════════════════════
   Ataques entre escaladores: solo en la sala en línea y si el docente los prende.
   Cada 2 aciertos seguidos dan un ataque; el juego elige al rival (el más cercano de
   los que van más arriba; quien va primero, al segundo). Nunca tocan la nota ni las respuestas.

   Quien ataca solo deja un aviso en la sala. El equipo del rival decide cuándo le llega, dentro de
   paso(): por eso se detiene al leer una pregunta, en pausa o con el podio a la vista.

   Aviso de cada jugador (sala.evento): "n|tipo|para|protegido|respuestas"
     n = contador de ataques enviados · para = id del rival · protegido = 1 si ahora no se lo puede atacar
     respuestas = "id:n:r" de los últimos recibidos (h = le llegó, e = lo frenó el escudo, p = estaba protegido)
   ══════════════════════════════════════════════════════════════════════════ */
export const ATAQUES = {
  viento: { ico: '💨', nombre: 'RÁFAGA DE VIENTO', txt: 'Lo empuja hacia un lado', aviso: 'Te empujará hacia un lado', dur: 2 },
  nube:   { ico: '☁️', nombre: 'NUBE DE INFLACIÓN', txt: 'Sus saltos cuestan el doble', aviso: 'Tus saltos costarán el doble', dur: 5 },
  hielo:  { ico: '🧊', nombre: 'CONGELAR PRECIOS', txt: 'Sus plataformas resbalan', aviso: 'Tus plataformas resbalarán', dur: 4 }
};
const ORDEN = ['viento', 'nube', 'hielo'];      /* orden fijo, igual para todos: no depende de la suerte */
export const AVISO = 2, PROTEGIDO = 20, MAX = 3, CADA_ACIERTOS = 2;

export const escribir = a => [a.n || 0, a.tipo || '', a.para || '', a.prot ? 1 : 0, (a.resp || []).join(',')].join('|');
export function leer(s) { const a = String(s || '').split('|'); if (a.length < 5) return null;
  return { n: +a[0] || 0, tipo: ATAQUES[a[1]] ? a[1] : '', para: a[2], prot: a[3] === '1', resp: a[4] ? a[4].split(',') : [] }; }

/* A quién le toca. lista: jugadores ya ordenados por puesto. null = nadie disponible ahora */
export function elegirRival(lista, yoId, ev) {
  const libre = j => j.id !== yoId && j.activo && !j.fin && !(j.llegada > 0), sube = lista.filter(j => j.id === yoId || libre(j)), yo = sube.findIndex(j => j.id === yoId);
  if (yo < 0) return null;
  const puede = j => { const e = leer((ev || {})[j.id]); return !(e && e.prot); };
  return (yo === 0 ? sube.slice(1, 2) : sube.slice(0, yo).reverse()).find(puede) || null;
}

/* st.atq se guarda con la partida: { n, listos, escudo, dados } */
export function crearAtaques({ sala, st, avisar, alCambiar, alLlegar, alAcabar, alAlerta, alBloquear, conEscudoPoder, guardar }) {
  const a = st.atq = Object.assign({ n: 0, listos: 0, escudo: 1, dados: 0, usados: 0 }, st.atq);
  let s = null, vistos = null, cola = null, alerta = 0, efecto = null, prot = 0, resp = [], calma = 0, publicado = '', enviando = false, ultimo = { tipo: '', para: '' };
  const enviados = new Map();                    /* los que aún no tienen respuesta: n → tipo */
  const vale = () => !!(s && s.estado === 'jugando' && s.op && s.op.ataques === 'si' && s.jugadores.length > 1 && !st.cumbre && !st.agotado);
  const ocupado = () => !!(cola || efecto || prot > 0);
  const siguiente = () => ORDEN[a.usados % ORDEN.length];
  async function publicar() {
    const txt = escribir({ n: a.n, tipo: ultimo.tipo, para: ultimo.para, prot: ocupado() || st.cumbre || !!st.agotado, resp }); if (txt === publicado) return true;
    const antes = publicado; publicado = txt; const ok = await sala.evento(txt); if (!ok && publicado === txt) publicado = antes; return ok;
  }
  const contestar = (c, r) => { resp = [...resp, c.de + ':' + c.n + ':' + r].slice(-3); publicar(); };
  return {
    get activo() { return vale(); }, get listos() { return a.listos; }, get escudo() { return a.escudo; }, siguiente,
    get alerta() { return cola && alerta > 0 ? { tipo: cola.tipo, dir: cola.dir, resta: alerta / AVISO, escudo: a.escudo > 0 } : null; },
    get efecto() { return efecto && { tipo: efecto.tipo, dir: efecto.dir, resta: efecto.t / ATAQUES[efecto.tipo].dur }; },
    tiene: t => !!(efecto && efecto.tipo === t),
    calmar(seg) { calma = Math.max(calma, seg); },
    /* Tras responder: devuelve el ataque ganado o null */
    acierto(racha) { if (!vale() || !racha || racha % CADA_ACIERTOS || a.listos >= MAX) return null; const t = ORDEN[(a.usados + a.listos) % ORDEN.length]; a.listos++; a.dados++; alCambiar(); return ATAQUES[t]; },
    async lanzar() {
      if (!vale() || enviando) return; if (!a.listos) { avisar('Con ' + CADA_ACIERTOS + ' aciertos seguidos ganas un ataque.', 2200); return; }
      const r = elegirRival(s.jugadores, sala.yoId, s.ev); if (!r) { avisar('Ahora no hay rivales a tu alcance. Conservas tu ataque.', 2500); return; }
      enviando = true; const previo = ultimo, tipo = siguiente(); a.n++; ultimo = { tipo, para: r.id }; const ok = await publicar(); enviando = false;
      if (!ok) { ultimo = previo; avisar('No salió: revisa el internet. Conservas tu ataque.', 2500); return; }
      a.listos--; a.usados++; enviados.set(a.n, tipo); guardar(); alCambiar(); avisar(ATAQUES[tipo].ico + ' ¡Enviado a un rival!', 2000);
    },
    retirar() { cola = null; alerta = 0; efecto = null; publicar(); alCambiar(); },   /* terminó de escalar: ya no lo pueden atacar */
    /* Botón de escudo: solo sirve mientras dura el aviso */
    bloquear() { if (!cola || !(alerta > 0) || a.escudo < 1) return false; a.escudo--; const c = cola; cola = null; alerta = 0; prot = PROTEGIDO; contestar(c, 'e'); guardar(); alBloquear(c.tipo); alCambiar(); return true; },
    /* Cada lectura de la sala: solo anota lo que llega, nunca mueve al escalador */
    alLeer(nueva) {
      s = nueva; const ev = (s && s.ev) || {};
      if (!s) { cola = null; alerta = 0; alCambiar(); return; }
      if (!vistos) { vistos = new Map(); Object.entries(ev).forEach(([k, t]) => { const e = leer(t); if (e) vistos.set(k, e.n); }); const mio = leer(ev[sala.yoId]); if (mio) { a.n = Math.max(a.n, mio.n); } alCambiar(); return; }   /* al recargar no se repite lo ya enviado */
      if (!vale()) { cola = null; alerta = 0; if (efecto) { efecto = null; alAcabar(); } alCambiar(); if (publicado) publicar(); return; }
      Object.entries(ev).forEach(([k, t]) => { if (k === sala.yoId) return; const e = leer(t); if (!e) return;
        if (e.n > (vistos.get(k) || 0)) { vistos.set(k, e.n); if (e.para === sala.yoId && e.tipo) { const c = { de: k, n: e.n, tipo: e.tipo, dir: e.n % 2 ? 1 : -1 }; if (ocupado()) contestar(c, 'p'); else { cola = c; alerta = 0; publicar(); } } }
        if (enviados.size) e.resp.forEach(x => { const [id, n, r] = x.split(':'); if (id !== sala.yoId || !enviados.has(+n)) return; const A = ATAQUES[enviados.get(+n)]; enviados.delete(+n);
          if (r === 'p') { if (a.listos < MAX) { a.listos++; a.usados = Math.max(0, a.usados - 1); } guardar(); avisar('Tu rival estaba protegido: recuperas tu ataque.', 2600); } else avisar(r === 'e' ? '🛡️ Tu rival lo frenó con su escudo.' : A.ico + ' ¡Tu ataque le llegó!', 2600); });
      });
      if (publicado && ev[sala.yoId] !== publicado) publicado = '#'; if (publicado) publicar();   /* se repite si el último aviso no quedó en la sala */
      alCambiar();
    },
    /* Reloj del juego: aviso, efecto y protección */
    paso(dt) {
      if (calma > 0) calma -= dt;
      if (prot > 0 && !efecto) { prot -= dt; if (prot <= 0) { prot = 0; publicar(); } }
      if (efecto) { efecto.t -= dt; if (efecto.t <= 0) { efecto = null; prot = PROTEGIDO; alAcabar(); alCambiar(); } }
      if (!cola) return;
      if (st.cumbre) { contestar(cola, 'p'); cola = null; alerta = 0; alCambiar(); return; }
      if (calma > 0) return;                       /* recién cayó o acaba de cerrar una pregunta */
      if (!(alerta > 0)) { alerta = AVISO; alAlerta(cola.tipo, cola.dir); alCambiar(); return; }
      alerta -= dt; if (alerta > 0) return;
      const c = cola; cola = null; alerta = 0;
      if (conEscudoPoder()) { prot = PROTEGIDO; contestar(c, 'e'); alBloquear(c.tipo); }
      else { efecto = { tipo: c.tipo, dir: c.dir, t: ATAQUES[c.tipo].dur }; st.ataquesRecibidos = (st.ataquesRecibidos || 0) + 1; contestar(c, 'h'); alLlegar(c.tipo, c.dir); }
      alCambiar();
    }
  };
}
