/* ══════════════════════════════════════════════════════════════════════════
   Cumbre del Crecimiento — escena 2D de caricatura (canvas). Diseño propio.
   Vista de costado: cielo con nubes y objetos de la economía flotando que sirven
   de plataformas (puestos de mercado, pilas de monedas, lingotes, alcancías,
   cajas, panes, vigas y columnas). Bordes gruesos y colores planos.
   Coordenadas del mundo en metros: x a la derecha, y hacia arriba.
   ══════════════════════════════════════════════════════════════════════════ */
export const ETAPAS = [
  { nombre: 'Agricultura', cielo: ['#7fd3f7', '#bfeaff'] },
  { nombre: 'Artesanía', cielo: ['#76c8f2', '#b4e3fb'] },
  { nombre: 'Industria', cielo: ['#6cb8ea', '#a9d8f5'] },
  { nombre: 'Comercio', cielo: ['#64a6e0', '#a0cdef'] },
  { nombre: 'Servicios', cielo: ['#5b90d4', '#97bde6'] },
  { nombre: 'Tecnología', cielo: ['#5277c2', '#8aa6d9'] },
  { nombre: 'Innovación', cielo: ['#4a5fae', '#7e8fca'] },
  { nombre: 'Sostenibilidad', cielo: ['#3f4b96', '#7179b8'] }
];
export const FORMAS = { puesto: 3.0, monedas: 1.3, lingote: 1.7, alcancia: 1.9, caja: 1.8, pan: 1.6, viga: 3.4, columna: 1.5 };

const TINTA = '#2b2d42';
export function crearEscena(canvas) {
  const ctx = canvas.getContext('2d'); if (!ctx) return null;
  let W = 0, H = 0, dpr = 1, esc = 40, cam = { x: 0, y: 2 };
  function redimensionar() { dpr = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; canvas.width = W * dpr; canvas.height = H * dpr; canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    esc = Math.min(W / 16, H / 10.5); }
  addEventListener('resize', redimensionar); redimensionar();
  const sx = x => W / 2 + (x - cam.x) * esc, sy = y => H * 0.58 - (y - cam.y) * esc;

  let plats = [], etapaDe = () => 0;
  function construir(p, fn) { plats = p; etapaDe = fn; }

  /* Nubes: posiciones fijas por capa (paralaje) */
  const nubes = Array.from({ length: 40 }, (_, k) => ({ x: ((k * 97) % 60) - 30, y: (k * 7.3) % 40, r: 0.8 + (k * 13 % 10) / 8, capa: k % 3 }));

  function trazo(fill, w = 3) { ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = w; ctx.strokeStyle = TINTA; ctx.stroke(); }
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
  function circ(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); }

  /* ── Dibujo de cada objeto-plataforma; (0,0) es el centro de su borde superior ── */
  function dibujarForma(p, s) {
    const w = p.w * s, f = p.forma;
    ctx.lineJoin = 'round';
    if (f === 'suelo') {   /* suelo de salida: pasto sobre una isla de tierra */
      rr(-w / 2, 0, w, 0.5 * s, 8); trazo('#7bc74d'); rr(-w / 2 + 10, 0.5 * s, w - 20, 2.5 * s, 8); trazo('#b07a4a');
      for (let k = 0; k < 14; k++) { ctx.fillStyle = '#8a5a32'; ctx.fillRect(-w / 2 + 30 + k * (w - 60) / 14, 1.1 * s + (k % 3) * 0.4 * s, 10, 6); } return;
    }
    if (f === 'nube' || p.tipo === 'piso') {   /* nube firme con bandera: red de seguridad */
      /* nube: primero el borde grueso de todos los círculos, luego el relleno encima (sin líneas internas) */
      const n = Math.max(3, Math.round(p.w / 1.1)), cs = [];
      for (let k = 0; k < n; k++) cs.push([-w / 2 + (k + 0.5) * w / n, (k % 2 ? 0.28 : 0.22) * s, (w / n) * 0.75]);
      cs.push([0, 0.42 * s, w * 0.3]);
      const forma = () => { ctx.beginPath(); cs.forEach(([cx, cy, r]) => { ctx.moveTo(cx + r, cy); ctx.arc(cx, cy, r, 0, Math.PI * 2); }); ctx.save(); ctx.scale(1, 1); ctx.restore(); };
      ctx.save(); ctx.scale(1, 0.55); ctx.translate(0, 0.12 * s);
      forma(); ctx.lineWidth = 6; ctx.strokeStyle = TINTA; ctx.stroke(); forma(); ctx.fillStyle = '#ffffff'; ctx.fill();
      ctx.restore();
      if (p.bandera) { ctx.beginPath(); ctx.moveTo(w / 2 - 0.6 * s, -0.05 * s); ctx.lineTo(w / 2 - 0.6 * s, -1.9 * s); ctx.lineWidth = 3; ctx.strokeStyle = TINTA; ctx.stroke();
        const ond = Math.sin(performance.now() / 200) * 0.08 * s; ctx.beginPath(); ctx.moveTo(w / 2 - 0.6 * s, -1.9 * s); ctx.lineTo(w / 2 + 0.25 * s, -1.65 * s + ond); ctx.lineTo(w / 2 - 0.6 * s, -1.35 * s); ctx.closePath(); trazo(p.final ? '#ffd23f' : '#e4513f'); }
      return;
    }
    if (f === 'puesto') {   /* puesto de mercado: se camina sobre el toldo de rayas */
      ctx.beginPath(); ctx.moveTo(-w / 2 - 4, 0); ctx.lineTo(w / 2 + 4, 0); ctx.lineTo(w / 2, 0.45 * s); ctx.lineTo(-w / 2, 0.45 * s); ctx.closePath(); trazo('#ffffff');
      for (let k = 0; k < 6; k += 2) { ctx.fillStyle = '#e4513f'; ctx.fillRect(-w / 2 + k * w / 6 + 2, 3, w / 6, 0.45 * s - 5); }
      for (let k = 0; k < 6; k++) { ctx.beginPath(); const x0 = -w / 2 + k * w / 6; ctx.moveTo(x0, 0.45 * s); ctx.lineTo(x0 + w / 12, 0.75 * s); ctx.lineTo(x0 + w / 6, 0.45 * s); ctx.closePath(); trazo(k % 2 ? '#ffffff' : '#e4513f', 2); }
      ctx.lineWidth = 3; ctx.strokeStyle = TINTA; [-1, 1].forEach(d => { ctx.beginPath(); ctx.moveTo(d * (w / 2 - 6), 0.45 * s); ctx.lineTo(d * (w / 2 - 6), 1.7 * s); ctx.stroke(); });
      [[-0.25, '#c8743a'], [0.05, '#8e5bd6'], [0.3, '#3bb273']].forEach(([dx, c]) => { circ(dx * w, 1.5 * s, 0.17 * s); trazo(c, 2); });
      rr(-w / 2, 1.65 * s, w, 0.8 * s, 4); trazo('#b07a4a');
      for (let k = 0; k < 6; k++) { ctx.fillStyle = k % 2 ? '#ffffff' : '#e4513f'; ctx.fillRect(-w / 2 + 3 + k * (w - 6) / 6, 1.7 * s, (w - 6) / 6, 0.3 * s); }
      circ(-w / 4, 2.5 * s, 0.32 * s); trazo('#8a5a32'); return;
    }
    if (f === 'monedas') {   /* pila de monedas */
      for (let k = 3; k >= 0; k--) { ctx.beginPath(); ctx.ellipse(0, k * 0.22 * s + 0.1 * s, w / 2, 0.16 * s, 0, 0, Math.PI * 2); trazo(k ? '#e6a817' : '#ffd23f', 2.5); }
      ctx.fillStyle = TINTA; ctx.font = 'bold ' + Math.round(0.22 * s) + 'px system-ui'; ctx.textAlign = 'center'; ctx.fillText('$', 0, 0.18 * s); return;
    }
    if (f === 'lingote') {   /* lingote de oro */
      ctx.beginPath(); ctx.moveTo(-w / 2 + 0.25 * s, 0); ctx.lineTo(w / 2 - 0.25 * s, 0); ctx.lineTo(w / 2, 0.55 * s); ctx.lineTo(-w / 2, 0.55 * s); ctx.closePath(); trazo('#ffcc33');
      ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(-w / 2 + 0.35 * s, 0.1 * s, w * 0.35, 0.08 * s); return;
    }
    if (f === 'alcancia') {   /* alcancía de cerdito, diseño propio */
      ctx.beginPath(); ctx.ellipse(0, 0.5 * s, w / 2, 0.55 * s, 0, 0, Math.PI * 2); trazo('#f59ab5');
      ctx.fillStyle = '#ffd7e3'; ctx.fillRect(-w / 2 + 8, 0.05 * s, w - 16, 0.06 * s);
      rr(-0.25 * s, -0.04 * s, 0.5 * s, 0.1 * s, 3); trazo(TINTA, 1);
      circ(w / 2 - 0.05 * s, 0.45 * s, 0.16 * s); trazo('#f07ca0', 2); circ(w / 4, 0.32 * s, 0.05 * s); ctx.fillStyle = TINTA; ctx.fill();
      [-0.35, 0.35].forEach(d => { rr(d * w - 0.1 * s, 0.9 * s, 0.2 * s, 0.25 * s, 3); trazo('#f07ca0', 2); }); return;
    }
    if (f === 'caja') {   /* cajas de mercancía */
      rr(-w / 2, 0, w, 0.85 * s, 3); trazo('#c98a4b');
      ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(w / 2, 0.85 * s); ctx.moveTo(w / 2, 0); ctx.lineTo(-w / 2, 0.85 * s); ctx.lineWidth = 2.5; ctx.stroke();
      rr(-w / 2 + 0.2 * s, 0.85 * s, w * 0.55, 0.6 * s, 3); trazo('#b07a4a'); return;
    }
    if (f === 'pan') {   /* pan largo (canasta básica) */
      ctx.beginPath(); ctx.ellipse(0, 0.3 * s, w / 2, 0.32 * s, -0.05, 0, Math.PI * 2); trazo('#e8a95a');
      ctx.lineWidth = 2.5; for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(k * w * 0.22 - 0.1 * s, 0.12 * s); ctx.lineTo(k * w * 0.22 + 0.1 * s, 0.32 * s); ctx.stroke(); } return;
    }
    if (f === 'viga') {   /* viga de madera con farol colgando */
      rr(-w / 2, 0, w, 0.38 * s, 3); trazo('#9a6a3a');
      rr(-w / 2 - 0.1 * s, -0.05 * s, 0.5 * s, 0.48 * s, 3); trazo('#9aa3ad');
      ctx.beginPath(); ctx.moveTo(w / 4, 0.38 * s); ctx.lineTo(w / 4, 0.8 * s); ctx.lineWidth = 2; ctx.stroke();
      rr(w / 4 - 0.18 * s, 0.8 * s, 0.36 * s, 0.42 * s, 3); trazo('#ffe27a'); return;
    }
    /* columna de piedra */
    rr(-w / 2, 0, w, 0.45 * s, 3); trazo('#b9bec7');
    rr(-w / 2 + 0.15 * s, 0.45 * s, w - 0.3 * s, 1.2 * s, 2); trazo('#9aa3ad');
    ctx.beginPath(); ctx.moveTo(-w / 4, 0.7 * s); ctx.lineTo(w / 6, 0.95 * s); ctx.moveTo(-w / 4, 1.2 * s); ctx.lineTo(w / 6, 1.35 * s); ctx.lineWidth = 2; ctx.stroke();
    rr(-w / 2 - 0.1 * s, 1.65 * s, w + 0.2 * s, 0.4 * s, 3); trazo('#b9bec7');
  }

  /* ── Escalador: personaje propio (casco azul con linterna, chaqueta naranja, mochila) ── */
  function dibujarYo(e, t) {
    const s = esc, x = sx(e.x), y = sy(e.y), d = e.dir;
    const ap = e.aplastaT > 0 ? e.aplastaT : 0, corre = e.enSuelo && Math.abs(e.vx) > 0.5, f = Math.sin(t / 70);
    ctx.save(); ctx.translate(x, y); ctx.scale(d * (1 + ap * 0.25), 1 - ap * 0.25 + (e.enSuelo ? 0 : 0.06));
    ctx.lineJoin = 'round';
    /* piernas */
    [[-0.13, corre ? f : 0], [0.13, corre ? -f : 0]].forEach(([dx, a]) => { rr((dx - 0.07) * s, -0.32 * s - Math.max(0, a) * 0.1 * s, 0.14 * s, 0.32 * s, 4); trazo('#2f3a5c', 2.5); });
    /* mochila */
    rr(-0.42 * s, -0.95 * s, 0.22 * s, 0.5 * s, 5); trazo('#3b8a55', 2.5);
    /* cuerpo */
    ctx.beginPath(); ctx.ellipse(0, -0.62 * s, 0.3 * s, 0.34 * s, 0, 0, Math.PI * 2); trazo('#ff8a3d');
    rr(-0.3 * s, -0.86 * s, 0.6 * s, 0.1 * s, 4); trazo('#e4513f', 2);
    /* cabeza y casco */
    circ(0.02 * s, -1.12 * s, 0.27 * s); trazo('#ffd2a8');
    ctx.beginPath(); ctx.arc(0.02 * s, -1.16 * s, 0.3 * s, Math.PI, 0); ctx.lineTo(0.36 * s, -1.14 * s); ctx.lineTo(-0.3 * s, -1.14 * s); ctx.closePath(); trazo('#2f7de1');
    circ(0.3 * s, -1.24 * s, 0.07 * s); trazo('#fff59a', 2);
    /* ojos y sonrisa */
    ctx.fillStyle = TINTA; [0.05, 0.17].forEach(ox => { ctx.beginPath(); ctx.ellipse(ox * s, -1.08 * s, 0.035 * s, 0.05 * s, 0, 0, Math.PI * 2); ctx.fill(); });
    ctx.beginPath(); ctx.arc(0.11 * s, -1.0 * s, 0.06 * s, 0.2, Math.PI - 0.2); ctx.lineWidth = 2; ctx.strokeStyle = TINTA; ctx.stroke();
    ctx.restore();
  }

  /* ── Energía flotante (rayo en una burbuja) ── */
  function dibujarOrbe(o, t) {
    const x = sx(o.x), y = sy(o.y + Math.sin(t / 300 + o.x) * 0.1), r = 0.28 * esc;
    circ(x, y, r); ctx.fillStyle = 'rgba(255,240,150,.55)'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#d18a12'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + r * 0.15, y - r * 0.7); ctx.lineTo(x - r * 0.35, y + r * 0.1); ctx.lineTo(x, y + r * 0.1); ctx.lineTo(x - r * 0.15, y + r * 0.7); ctx.lineTo(x + r * 0.4, y - r * 0.15); ctx.lineTo(x + r * 0.05, y - r * 0.15); ctx.closePath();
    ctx.fillStyle = '#ffd23f'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = TINTA; ctx.stroke();
  }

  /* Chispas y textos flotantes */
  const chispas = [];
  function chispear(x, y, color, n, f = 1) { for (let k = 0; k < n; k++) { const a = Math.random() * Math.PI * 2; chispas.push({ x, y, vx: Math.cos(a) * 2.5 * f, vy: Math.sin(a) * 2.5 * f + 1.5, t: 0, color }); } while (chispas.length > 160) chispas.shift(); }
  const capa = document.createElement('div'); capa.className = 'cc-textos'; document.body.append(capa);
  const textos = [];
  function texto(x, y, txt, clase = '') { const d = document.createElement('div'); d.className = 'cc-flota ' + clase; d.textContent = txt; capa.append(d); textos.push({ d, x, y, t: 0 }); }

  let tPrev = performance.now();
  function render(e, t) {
    const dt = Math.min(0.05, (t - tPrev) / 1000); tPrev = t;
    const yo = e.yo;
    cam.x += (yo.x - cam.x) * Math.min(1, dt * 4); cam.y += (yo.y + 1 - cam.y) * Math.min(1, dt * 5);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    /* Cielo de la etapa actual, con franjas suaves */
    const et = ETAPAS[Math.min(ETAPAS.length - 1, Math.max(0, e.etapa || 0))];
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, et.cielo[0]); g.addColorStop(1, et.cielo[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,.07)'; const fr = 26; const off = ((cam.y * esc * 0.3) % (fr * 2) + fr * 2) % (fr * 2);
    for (let yy = -fr * 2 + off; yy < H; yy += fr * 2) ctx.fillRect(0, yy, W, fr);
    /* Nubes de fondo (paralaje) */
    nubes.forEach(n => { const k = [0.25, 0.45, 0.65][n.capa], per = 60;
      const nx = W / 2 + ((((n.x - cam.x * k) % per) + per * 1.5) % per - per / 2) * esc, ny = H * 0.58 - ((((n.y - cam.y * k) % 40) + 60) % 40 - 20) * esc, r = n.r * esc;
      ctx.fillStyle = 'rgba(255,255,255,' + (0.45 + n.capa * 0.15) + ')'; ctx.beginPath(); ctx.arc(nx, ny, r, 0, 7); ctx.arc(nx + r * 0.9, ny + r * 0.15, r * 0.75, 0, 7); ctx.arc(nx - r * 0.9, ny + r * 0.2, r * 0.7, 0, 7); ctx.fill(); });
    /* Plataformas visibles */
    const ymin = cam.y - H / esc, ymax = cam.y + H / esc;
    (e.plats || plats).forEach((p, i) => {
      const py = p.y - (p.caidaY || 0); if (py < ymin - 3 || py > ymax + 3 || p.oculta) return;
      ctx.save(); ctx.translate(sx(p.xAhora ?? p.x), sy(py)); if (p.temblor) ctx.rotate(Math.sin(t / 25) * 0.05);
      if (p.tipo === 'fragil') ctx.globalAlpha = 0.9;
      dibujarForma(p, esc);
      if (p.tipo === 'fragil') { ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-p.w * esc * 0.2, 2); ctx.lineTo(-p.w * esc * 0.05, 0.3 * esc); ctx.lineTo(p.w * esc * 0.1, 0.12 * esc); ctx.stroke(); }
      if (p.tipo === 'movil') { ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.font = 'bold ' + Math.round(0.35 * esc) + 'px system-ui'; ctx.textAlign = 'center'; ctx.fillText('⇆', 0, -0.15 * esc); }
      ctx.restore();
    });
    (e.orbes || []).forEach(o => { if (!o.tomado && o.y > ymin - 2 && o.y < ymax + 2) dibujarOrbe(o, t); });
    dibujarYo(yo, t);
    for (let k = chispas.length - 1; k >= 0; k--) { const c = chispas[k]; c.t += dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vy -= 8 * dt;
      if (c.t > 0.8) { chispas.splice(k, 1); continue; } ctx.globalAlpha = 1 - c.t / 0.8; circ(sx(c.x), sy(c.y), 0.07 * esc); ctx.fillStyle = c.color; ctx.fill(); ctx.globalAlpha = 1; }
    for (let k = textos.length - 1; k >= 0; k--) { const o = textos[k]; o.t += dt;
      o.d.style.transform = 'translate(' + sx(o.x) + 'px,' + sy(o.y + 1.2 + o.t) + 'px) translate(-50%,-50%)'; o.d.style.opacity = String(1 - o.t / 1.2); if (o.t > 1.2) { o.d.remove(); textos.splice(k, 1); } }
  }
  return { construir, render, chispear, texto, aPantalla: (x, y) => ({ x: sx(x), y: sy(y) }), quitarTextos: () => capa.remove() };
}
