/* ═══════════════════════════════════════════════════════════════
   Cumbre del Crecimiento — retratos 3D de la galería de personajes.
   Un solo motor 3D (fuera de pantalla) dibuja a cada personaje, con el
   mismo modelo y estilo del juego, y copia la imagen a su lienzo de la
   tarjeta. Solo corre con la galería abierta, a unos 30 cuadros por segundo.
   ═══════════════════════════════════════════════════════════════ */
import * as THREE from 'three';

export function crearRetratos(PERSONAJES) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); } catch (e) { return null; }
  const TAM = 160;
  renderer.setPixelRatio(1); renderer.setSize(TAM, TAM, false); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 30);
  camera.position.set(0, 0.8, 3.3); camera.lookAt(0, 0.66, 0);
  scene.add(new THREE.HemisphereLight('#ffffff', '#7a6a9a', 1));
  const sol = new THREE.DirectionalLight('#fff4dc', 1.8); sol.position.set(-3, 5, 6); scene.add(sol);

  /* Mismo sombreado de caricatura y contorno negro que el juego */
  const rampa = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat);
  rampa.minFilter = rampa.magFilter = THREE.NearestFilter; rampa.needsUpdate = true;
  const M = (c, extra = {}) => new THREE.MeshToonMaterial({ color: c, gradientMap: rampa, ...extra });
  const TINTA = new THREE.MeshBasicMaterial({ color: '#23243a', side: THREE.BackSide });
  const G = { caja: new THREE.BoxGeometry(1, 1, 1), esfera: new THREE.SphereGeometry(1, 20, 14), esferaB: new THREE.SphereGeometry(1, 10, 8),
    cil: new THREE.CylinderGeometry(1, 1, 1, 18), cono: new THREE.ConeGeometry(1, 1, 18), capsula: new THREE.CapsuleGeometry(1, 1, 6, 14) };
  function pieza(geo, mat, [x = 0, y = 0, z = 0] = [], [sx = 1, sy = sx, sz = sx] = [], borde = 0.06) {
    const g = new THREE.Group(), m = new THREE.Mesh(geo, mat); g.add(m);
    if (borde) { const o = new THREE.Mesh(geo, TINTA); o.scale.set(1 + borde / sx, 1 + borde / sy, 1 + borde / sz); g.add(o); }
    g.position.set(x, y, z); g.scale.set(sx, sy, sz); return g;
  }

  /* El escalador, igual al del juego, con el rasgo de cada personaje */
  function modelo(def) {
    const yo = new THREE.Group(), cuerpo = new THREE.Group(); yo.add(cuerpo);
    const mCuerpo = M(def.color), mGorra = M(def.gorra), mOscuro = M('#23243a');
    const cabeza = new THREE.Group(); cabeza.position.y = 0.55; cabeza.scale.set(def.forma[0], def.forma[1], def.forma[2]); cuerpo.add(cabeza);
    cabeza.add(pieza(G.esfera, mCuerpo, [0, 0, 0], [0.42, 0.4, 0.42], 0.05));
    cabeza.add(pieza(G.esfera, M('#fff1d6'), [0, -0.2, 0.15], [0.26, 0.19, 0.26], 0));
    cabeza.add(pieza(G.esfera, mGorra, [0, 0.3, -0.06], [0.37, 0.19, 0.37], 0.04));
    cabeza.add(pieza(G.caja, mGorra, [0, 0.3, 0.27], [0.34, 0.045, 0.2], 0.03));
    const linterna = pieza(G.cil, M('#fff59a', { emissive: '#ffe55a', emissiveIntensity: 1 }), [0, 0.42, 0.2], [0.06, 0.05, 0.06], 0.02); linterna.rotation.x = Math.PI / 2.4; cabeza.add(linterna);
    const ojos = [-1, 1].map(s => { const o = new THREE.Group(); o.position.set(s * 0.15, 0.08, 0.34); cabeza.add(o);
      o.add(pieza(G.esfera, M('#ffffff'), [0, 0, 0], [0.15, 0.18, 0.1], 0.03));
      o.add(pieza(G.esfera, mOscuro, [s * -0.015, -0.015, 0.075], [0.07, 0.09, 0.035], 0));
      o.add(pieza(G.esferaB, M('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.6 }), [0.025, 0.04, 0.105], [0.025, 0.025, 0.012], 0)); return o; });
    [-1, 1].forEach(s => cabeza.add(pieza(G.esferaB, M('#ff8aa8'), [s * 0.26, -0.07, 0.31], [0.055, 0.035, 0.02], 0)));
    const sonrisa = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.018, 6, 18, Math.PI), mOscuro); sonrisa.position.set(0, -0.11, 0.41); sonrisa.rotation.z = Math.PI; cabeza.add(sonrisa);
    const piernas = [-1, 1].map(s => { const cad = new THREE.Group(); cad.position.set(s * 0.15, 0.2, 0); yo.add(cad);
      cad.add(pieza(G.capsula, M('#2f3a5c'), [0, -0.05, 0], [0.055, 0.04, 0.055], 0.03));
      cad.add(pieza(G.esfera, M('#ff4d5a'), [0, -0.15, 0.05], [0.11, 0.07, 0.15], 0.03)); return cad; });
    const brazos = [-1, 1].map(s => { const hom = new THREE.Group(); hom.position.set(s * 0.38, 0.55, 0); cuerpo.add(hom);
      hom.add(pieza(G.capsula, mCuerpo, [0, -0.09, 0], [0.05, 0.05, 0.05], 0.03));
      hom.add(pieza(G.esfera, M('#ffffff'), [0, -0.19, 0], [0.065, 0.065, 0.065], 0.025)); return hom; });
    const r = def.rasgo, extra = new THREE.Group(); cabeza.add(extra);
    if (r === 'chanchito') { const h = pieza(G.cil, M('#ff7f9e'), [0, -0.04, 0.42], [0.13, 0.06, 0.13], 0.03); h.rotation.x = Math.PI / 2; extra.add(h);
      [-1, 1].forEach(sx => { extra.add(pieza(G.esferaB, mOscuro, [sx * 0.045, -0.04, 0.455], [0.025, 0.03, 0.01], 0)); extra.add(pieza(G.cono, M('#ff7f9e'), [sx * 0.3, 0.33, 0.02], [0.09, 0.13, 0.06], 0.02)); }); }
    if (r === 'orejas') [-1, 1].forEach(sx => { const o = pieza(G.capsula, M('#fff4c2'), [sx * 0.14, 0.55, -0.08], [0.07, 0.2, 0.05], 0.03); o.rotation.z = -sx * 0.2; extra.add(o); });
    if (r === 'rayo') { const m = M('#ffd23f', { emissive: '#ffb000', emissiveIntensity: 0.5 });
      [[0.03, -0.1, -0.5], [-0.02, -0.22, 0.5], [0.03, -0.33, -0.5]].forEach(([x, y, rz]) => { const b = pieza(G.caja, m, [x, y, 0.4], [0.05, 0.14, 0.02], 0.02); b.rotation.z = rz; extra.add(b); }); }
    if (r === 'aletas') [-1, 1].forEach(sx => { const a = pieza(G.esfera, M('#ffffff'), [sx * 0.46, 0, -0.05], [0.22, 0.07, 0.16], 0.03); a.rotation.z = sx * 0.4; extra.add(a); });
    if (r === 'antena') extra.add(pieza(G.cil, mOscuro, [0, 0.56, -0.05], [0.015, 0.2, 0.015], 0), pieza(G.esfera, M('#e8434f', { emissive: '#e8434f', emissiveIntensity: 0.4 }), [0, 0.68, -0.05], [0.07, 0.07, 0.07], 0.02));
    if (r === 'armadura') { const mm = M('#c9d0dc'), t = pieza(new THREE.TorusGeometry(0.4, 0.06, 8, 24), mm, [0, -0.12, 0], [1, 1, 1], 0.03); t.rotation.x = Math.PI / 2; extra.add(t);
      [-1, 1].forEach(sx => extra.add(pieza(G.esfera, mm, [sx * 0.36, 0.06, 0], [0.14, 0.1, 0.14], 0.03))); }
    if (r === 'goggles') [-1, 1].forEach(sx => { const g = pieza(G.cil, M('#e8a33d'), [sx * 0.12, 0.25, 0.3], [0.09, 0.04, 0.09], 0.02); g.rotation.x = Math.PI / 2.6; extra.add(g);
      extra.add(pieza(G.esferaB, M('#7fd3f7', { emissive: '#7fd3f7', emissiveIntensity: 0.3 }), [sx * 0.12, 0.26, 0.33], [0.065, 0.05, 0.02], 0)); });
    if (r === 'cola') { const c = pieza(new THREE.TorusGeometry(0.14, 0.045, 8, 18, Math.PI * 1.5), M('#ff6fae'), [0, -0.15, -0.42], [1, 1, 1], 0.03); c.rotation.y = Math.PI / 2; extra.add(c); }
    if (r === 'resortes') piernas.forEach(cad => { for (let k = 0; k < 3; k++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 6, 14), M('#9aa3b5')); t.rotation.x = Math.PI / 2; t.position.set(0, -0.24 - k * 0.05, 0.03); cad.add(t); } });
    const sombra = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.18, depthWrite: false }));
    sombra.rotation.x = -Math.PI / 2; sombra.position.y = -0.02;
    const raiz = new THREE.Group(); raiz.add(yo, sombra); raiz.visible = false; scene.add(raiz);
    return { raiz, yo, cuerpo, cabeza, ojos, piernas, brazos, sombra, rasgo: r || 'base', fase: Math.random() * 6, parpadeo: 1 + Math.random() * 3 };
  }

  /* Movimiento propio de cada personaje (en reposo y al elegirlo) */
  function animar(p, t, dt, feliz) {
    const { yo, cuerpo, cabeza, brazos, piernas } = p, f = t + p.fase;
    let y = 0, rz = 0, ry = Math.sin(f * 0.6) * 0.35, sx = 1, sy = 1, brazo = Math.sin(f * 2) * 0.15, pierna = 0;
    if (feliz) { const s = Math.abs(Math.sin(t * 7)); y = s * 0.35; sx = 1 + (1 - s) * 0.08; sy = 1 - (1 - s) * 0.08; brazo = -2.4 + Math.sin(t * 14) * 0.4; ry = Math.sin(t * 3) * 0.5; }
    else switch (p.rasgo) {
      case 'orejas': case 'resortes': { const s = Math.max(0, Math.sin(f * 4.5)); y = s * 0.45; sy = s > 0.05 ? 1.06 : 0.9; sx = 2 - sy; pierna = s * 0.6; brazo = -s * 1.4; break; }
      case 'rayo': pierna = Math.sin(f * 14) * 0.9; brazo = -Math.sin(f * 14) * 0.9; rz = -0.12; y = Math.abs(Math.sin(f * 14)) * 0.05; ry = 0.9; break;
      case 'aletas': case 'goggles': y = 0.18 + Math.sin(f * 1.6) * 0.12; rz = Math.sin(f * 1.6) * 0.2; brazo = -1.3 + Math.sin(f * 3) * 0.3; break;
      case 'antena': { const s = 1 + Math.max(0, Math.sin(f * 4)) * 0.07; sx = sy = s; break; }
      case 'armadura': y = 0; ry = Math.sin(f * 0.4) * 0.2; brazo = 0.05; if ((f % 4) < 0.3) { sy = 0.94; sx = 1.05; } break;
      case 'cola': ry = (f % 5) < 1 ? (f % 5) * Math.PI * 2 : 0; y = Math.abs(Math.sin(f * 2)) * 0.06; break;
      case 'chanchito': rz = Math.sin(f * 3) * 0.16; pierna = Math.sin(f * 3) * 0.3; break;
      default: y = Math.abs(Math.sin(f * 2.2)) * 0.08; brazo = Math.sin(f * 2.2) * 0.4; pierna = -Math.sin(f * 2.2) * 0.3;
    }
    yo.position.y = y; yo.rotation.y = ry; cuerpo.rotation.z = rz; cuerpo.scale.set(sx, sy, sx);
    brazos.forEach((b, i) => { b.rotation.x = i ? brazo : (feliz ? brazo : -brazo * 0.6); b.rotation.z = (i ? -1 : 1) * (feliz ? 0.4 : 0.15); });
    piernas.forEach((l, i) => { l.rotation.x = i ? pierna : -pierna; });
    p.sombra.scale.setScalar(1 - Math.min(y, 0.5) * 0.8);
    p.parpadeo -= dt; const cerrado = p.parpadeo < 0.12; if (p.parpadeo < 0) p.parpadeo = 2 + Math.random() * 3;
    p.ojos.forEach(o => { o.scale.y = cerrado ? 0.15 : 1; });
    cabeza.rotation.x = feliz ? -0.15 : 0;
  }

  const modelos = new Map(PERSONAJES.map(d => [d.id, modelo(d)]));
  const lienzos = new Map();
  let activo = false, t0 = 0, ult = 0, elegido = null, encima = null;
  function cuadro(ahora) {
    if (!activo) return; requestAnimationFrame(cuadro);
    if (ahora - ult < 33) return;
    const dt = Math.min(0.1, (ahora - (ult || ahora)) / 1000); ult = ahora; const t = (ahora - t0) / 1000;
    lienzos.forEach((cv, id) => {
      if (!cv.isConnected || !cv.offsetParent) return;
      const p = modelos.get(id); p.raiz.visible = true;
      animar(p, t, dt, id === elegido || id === encima);
      renderer.render(scene, camera); p.raiz.visible = false;
      const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(renderer.domElement, 0, 0, cv.width, cv.height);
    });
  }
  return {
    lienzo(id) {
      const cv = document.createElement('canvas'); cv.width = cv.height = TAM; cv.className = 'cc-pj3d'; cv.setAttribute('aria-hidden', 'true');
      lienzos.set(id, cv); return cv;
    },
    elegir(id) { elegido = id; },
    encima(id) { encima = id; },
    iniciar() { if (activo) return; activo = true; t0 = t0 || performance.now(); ult = 0; requestAnimationFrame(cuadro); },
    detener() { activo = false; }
  };
}
