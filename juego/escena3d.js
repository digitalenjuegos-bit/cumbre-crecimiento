/* ══════════════════════════════════════════════════════════════════════════
   Cumbre del Crecimiento — escena 3D de caricatura (Three.js). Diseño propio.
   Estilo «toon»: sombreado en bandas y contorno negro (malla invertida), cielo
   que cambia por etapa, nubes 3D, islas lejanas y efectos: estela al saltar,
   polvo al aterrizar, anillo del doble salto, confeti en las banderas, destellos
   de energía, aura de racha, líneas de velocidad al caer y sacudida de cámara.
   Coordenadas en metros: x a la derecha, y hacia arriba, z hacia la cámara.
   ══════════════════════════════════════════════════════════════════════════ */
import * as THREE from 'three';
import { crearPaisaje } from './altura.js';
import { crearEfk } from './efk.js';
import { crearMovimiento } from './movimiento.js';
import { crearCima } from './cima.js';
import { crearNoche } from './noche.js';
import { M, G, pieza, TINTA, rampa, modelo3d, lote, hay, toonFragil, toon, MAT } from './modelos3d.js';
import { crearEscalador } from './escalador.js';
import { crearTormenta } from './tormenta.js';
import { crearRecesion } from './recesion.js';


export const ETAPAS = [
  { nombre: 'Agricultura', cielo: ['#6fd0ff', '#d9f4ff'] },
  { nombre: 'Artesanía', cielo: ['#64c2fb', '#cdeeff'] },
  { nombre: 'Industria', cielo: ['#5aaff0', '#c4e4fb'] },
  { nombre: 'Comercio', cielo: ['#ff9f6b', '#ffe0b3'] },
  { nombre: 'Servicios', cielo: ['#e0709a', '#ffc9b8'] },
  { nombre: 'Tecnología', cielo: ['#7a5ad0', '#e0a8d8'] },
  { nombre: 'Innovación', cielo: ['#3b3fa8', '#9a7ad6'] },
  { nombre: 'Sostenibilidad', cielo: ['#141a4a', '#4a3f9a'] }
];
export const FORMAS = { puesto: 3.0, monedas: 1.4, lingote: 1.7, alcancia: 1.9, caja: 1.8, pan: 1.7, viga: 3.4, columna: 1.5 };

export function crearEscena(canvas) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
  let calidad = Math.min(window.devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(calidad); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(45, 1, 0.1, 300);

  /* Cielo: degradado en una esfera grande que sigue a la cámara */
  const uCielo = { arriba: { value: new THREE.Color('#6fd0ff') }, abajo: { value: new THREE.Color('#d9f4ff') }, noche: { value: 0 }, destello: { value: 0 }, velo: { value: 0 }, pant: { value: new THREE.Vector2(1, 1) } };
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(150, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: uCielo,
    vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    /* noche: 0 = de día (todo el juego) · 1 = noche a la izquierda (portada ancha) · 2 = noche arriba (portada en celular) */
    fragmentShader: 'uniform vec3 arriba, abajo; uniform float noche, destello, velo; uniform vec2 pant; varying vec3 p; void main(){ float t = clamp(p.y*0.8+0.45,0.0,1.0); vec3 c = mix(abajo, arriba, t);' +
      ' if (noche > 0.5) { vec2 u = gl_FragCoord.xy / pant; float n = noche < 1.5 ? 1.0 - smoothstep(0.30, 0.56, u.x + sin(u.y * 7.0) * 0.025 - u.y * 0.05) : smoothstep(0.40, 0.66, u.y);' +
      ' vec3 osc = mix(vec3(0.20, 0.13, 0.36), vec3(0.035, 0.03, 0.12), smoothstep(0.15, 0.95, u.y)) + vec3(0.62, 0.58, 0.95) * destello * (0.35 + 0.5 * u.y); c = mix(c, osc, n); } if (velo > 0.0) c = mix(c, mix(vec3(0.17, 0.13, 0.34), vec3(0.04, 0.035, 0.14), t), velo) + vec3(0.5, 0.47, 0.8) * destello * velo * (0.3 + 0.5 * t); gl_FragColor = vec4(c, 1.0); }' }));
  scene.add(cielo);
  /* Estrellas que aparecen en las etapas altas */
  const estrellasGeo = new THREE.BufferGeometry(), ePos = [];
  for (let k = 0; k < 400; k++) { const a = Math.random() * Math.PI * 2, b = Math.random() * 0.9 + 0.1; ePos.push(Math.cos(a) * 120 * Math.cos(b), Math.sin(b) * 120, Math.sin(a) * 120 * Math.cos(b) - 40); }
  estrellasGeo.setAttribute('position', new THREE.Float32BufferAttribute(ePos, 3));
  const estrellas = new THREE.Points(estrellasGeo, new THREE.PointsMaterial({ color: '#ffffff', size: 0.6, transparent: true, opacity: 0, depthWrite: false })); scene.add(estrellas);

  const paisaje = crearPaisaje({ scene, camera, abajo: uCielo.abajo.value, velo: uCielo.velo });   /* ciudad, mar de nubes, luna y aurora según la altura */
  const luzCielo = new THREE.HemisphereLight('#ffffff', '#8f86b8', 1.15); scene.add(luzCielo);
  const sol = new THREE.DirectionalLight('#fff8ea', 1.95); sol.position.set(-5, 9, 10); scene.add(sol, sol.target);

  /* Halo de luz: un sprite con degradado que se suma al color (brillo barato) */
  const texHalo = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const halos = [];
  function halo(color, tam, latido = 0) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texHalo, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 }));
    sp.scale.setScalar(tam); sp.userData = { tam, latido, f: Math.random() * 6 }; if (latido) halos.push(sp); return sp; }

  /* ── Fondo: islas flotantes lejanas y nubes 3D ── */
  const fondo = new THREE.Group(); scene.add(fondo);
  for (let k = 0; k < 10; k++) {
    const isla = new THREE.Group(), r = 2 + (k * 37 % 5) * 0.6;
    const roca = pieza(G.cono, M('#9a6a4a'), [0, -r * 0.6, 0], [r, r * 1.3, r], 0); roca.rotation.x = Math.PI; isla.add(roca);
    isla.add(pieza(G.cil, M('#7bc74d'), [0, 0, 0], [r, 0.4, r], 0));
    for (let a = 0; a < 3; a++) isla.add(pieza(G.cono, M('#3f9a4a'), [Math.cos(a * 2) * r * 0.5, 0.9, Math.sin(a * 2) * r * 0.4], [0.5, 1.4, 0.5], 0));
    isla.position.set(-40 + k * 9, k * 14 - 10, -35 - (k % 3) * 8); isla.userData.f = k; fondo.add(isla);
  }
  const nubes = [];
  const mNube = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#ffffff', emissiveIntensity: 0.3 });
  for (let k = 0; k < 30; k++) {
    const n = new THREE.Group(); [[0, 0, 1.3], [1.2, 0.1, 1], [-1.2, 0.05, 0.9], [0.4, 0.6, 0.9]].forEach(([x, y, r]) => n.add(pieza(G.esferaB, M('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.45 }), [x, y, 0], [r, r * 0.75, r * 0.8], 0)));
    const z = -6 - (k % 4) * 5; n.position.set(-20 + (k * 53 % 40), k * 6 - 4, z); n.userData = { v: 0.2 + (k % 5) * 0.08, z }; scene.add(n); nubes.push(n);
  }

  /* ── Plataformas de Blender. Cada una se modeló con el ancho de FORMAS; si la torre pide otro, se estira (menos en alto y fondo) ── */
  const mBandera = {}, tinte = c => mBandera[c] || (mBandera[c] = toon(c, { vertexColors: true }));
  function modeloB(p) {
    const g = new THREE.Group(), w = p.w, f = p.forma, fragil = p.tipo === 'fragil', mFr = fragil ? toonFragil() : null, mats = fragil ? { fijo: mFr, liso: mFr } : {};
    const pon = (n, x = 0, y = 0, z = 0, op = {}) => { const m = modelo3d(n, { mats, borde: 0.028, ...op }); m.position.set(x, y, z); return m; };
    const bandera = (x, z, color) => { const a = new THREE.Group(), t = new THREE.Group(); a.position.set(x, 0, z); a.add(pon('asta')); t.position.set(0.04, 1.68, 0); t.add(pon('tela', 0, 0, 0, { mats: { tinte: tinte(color) }, borde: 0.02 }), pon('emblema')); a.add(t); g.add(a); g.userData.bandera = t; };
    if (f === 'suelo') { g.add(pon('suelo'), pon('pradera', 0, 0, 0, { borde: 0 }));
      for (let k = 0; k < 13; k++) { const t = pon('pino', -8.4 + k * 1.4 + Math.sin(k * 5) * 0.25, -0.02, -1.25 - (k % 3) * 0.22); t.scale.setScalar(0.62 + (k * 7 % 5) * 0.11); t.rotation.y = k; t.userData.pino = true; g.add(t); } return g; }
    if (p.tipo === 'piso') { const n = p.final && hay('cimaNieve') ? pon('cimaNieve', 0, 0, 0, { borde: 0.04 }) : pon('nube', 0, 0, 0, { borde: 0.04, mats: { tinte: MAT.nube } }); n.scale.x = w / 6; g.add(n); if (p.bandera) bandera(w / 2 - 0.75, -0.4, p.final ? '#ffd23f' : '#ff4d5a'); return g; }
    const base = f === 'resorte' ? 1.6 : FORMAS[f], k = w / base, kf = Math.pow(k, 0.6), c = new THREE.Group(); c.scale.set(k, kf, kf); g.add(c);
    c.add(pon(f)); g.userData.fragil = mFr;
    if (f === 'resorte') { const m = pon('muelle'); m.position.y = -0.46; g.userData.muelle = m; g.userData.muelleY = 1; c.add(m); }
    if (f === 'viga') { const fa = pon('farol', 0.85, -0.36, 0); fa.scale.x = 1 / k; g.userData.farol = fa; if (!fragil) { const h = halo('#ffc040', 1.5, 1); h.position.set(0, -0.62, 0.2); fa.add(h); } c.add(fa); }
    if (fragil) { const gr = pon('grieta', 0, -0.03, ({ puesto: 0.86, monedas: 0.71, lingote: 0.6, alcancia: 0.62, caja: 0.76, pan: 0.5, viga: 0.36, columna: 0.72 })[f] * kf, { mats: {} }); g.add(gr); }
    if (p.control) bandera(w / 2 - 0.2, -0.35, '#36c26b');
    if (p.tipo === 'elevador') [-1, 1].forEach(s => { const a = pon('sube', w / 2 + 0.38, s * 0.27 - 0.2, 0); if (s < 0) a.rotation.z = Math.PI; g.add(a); });
    if (p.tipo === 'movil') [-1, 1].forEach(s => { const a = pon('flecha', s * (w / 2 + 0.4), -0.22, 0); if (s < 0) a.rotation.z = Math.PI; g.add(a); });
    return g;
  }

  /* ── Las mismas plataformas armadas en código (respaldo si no llega el modelo); borde superior en y = 0 ── */
  function modelo(p) {
    if (hay('puesto')) return modeloB(p);
    const g = new THREE.Group(), w = p.w, d = p.tipo === 'piso' ? 2.2 : 1.6, f = p.forma;
    if (f === 'suelo') {
      g.add(pieza(G.caja, M('#7bc74d'), [0, -0.25, 0], [w, 0.5, 4], 0.05));
      g.add(pieza(G.caja, M('#a8714a'), [0, -1.9, 0], [w * 0.97, 2.8, 3.6], 0.05));
      for (let k = 0; k < 12; k++) g.add(pieza(G.cono, M('#4fa84a'), [-w / 2 + 1 + k * (w - 2) / 11, 0.35, -1.2], [0.25, 0.7, 0.25], 0.04));
    } else if (p.tipo === 'piso') {   /* nube firme con bandera */
      [[-w * 0.32, 0, 0.75], [0, 0.1, 0.95], [w * 0.32, 0, 0.75], [-w * 0.15, -0.1, 0.8], [w * 0.15, -0.1, 0.8]].forEach(([x, y, r]) => g.add(pieza(G.esferaB, M('#ffffff', { emissive: '#dff1ff', emissiveIntensity: 0.4 }), [x, y - 0.45, 0], [w * 0.22 * r / 0.95 + 0.4, 0.55 * r, 1.1], 0.06)));
      if (p.bandera) {
        g.add(pieza(G.cil, M('#e8e8f0'), [w / 2 - 0.6, 0.95, -0.4], [0.06, 1.9, 0.06], 0.03));
        const tela = pieza(G.caja, M(p.final ? '#ffd23f' : '#ff4d5a'), [w / 2 - 0.15, 1.65, -0.4], [0.85, 0.5, 0.04], 0.03); g.add(tela); g.userData.bandera = tela;
      }
    } else if (f === 'puesto') {
      g.add(pieza(G.caja, M('#ffffff'), [0, -0.12, 0], [w, 0.24, d], 0.05));
      for (let k = 0; k < 5; k += 2) g.add(pieza(G.caja, M('#ff4d5a'), [-w / 2 + (k + 0.5) * w / 5, -0.1, 0], [w / 5, 0.27, d + 0.02], 0));
      [-1, 1].forEach(s => g.add(pieza(G.cil, M('#8a5a32'), [s * (w / 2 - 0.15), -0.85, 0.5], [0.06, 1.3, 0.06], 0.03)));
      g.add(pieza(G.caja, M('#c98a4b'), [0, -1.75, 0.1], [w, 0.6, d * 0.8], 0.05));
      [['#ff8a3d', -0.7], ['#8e5bd6', 0], ['#3bb273', 0.7]].forEach(([c, x]) => g.add(pieza(G.esfera, M(c), [x * w / 3, -1.32, 0.3], [0.2, 0.2, 0.2], 0.03)));
      const rueda = pieza(G.rueda, M('#8a5a32'), [-w / 4, -2.2, d * 0.45], [0.35, 1, 0.35], 0.04); rueda.rotation.x = Math.PI / 2; g.add(rueda);
    } else if (f === 'monedas') {
      for (let k = 0; k < 5; k++) g.add(pieza(G.cil, M(k ? '#f2b632' : '#ffd84a', { emissive: '#5a3a00', emissiveIntensity: 0.15 }), [Math.sin(k) * 0.05, -0.1 - k * 0.2, 0], [w / 2, 0.18, w / 2], 0.04));
    } else if (f === 'lingote') {
      const l = pieza(G.cil, M('#ffcc33', { emissive: '#6a4800', emissiveIntensity: 0.2 }), [0, -0.3, 0], [w / 2 * 1.15, 0.6, 0.65], 0.05);
      l.children.forEach(m => { m.geometry = new THREE.CylinderGeometry(0.8, 1, 1, 4); m.rotation.y = Math.PI / 4; }); g.add(l);
    } else if (f === 'alcancia') {
      g.add(pieza(G.esfera, M('#ff9ab8'), [0, -0.55, 0], [w / 2, 0.6, 0.7], 0.05));
      const hocico = pieza(G.cil, M('#ff7aa0'), [w / 2, -0.5, 0], [0.2, 0.15, 0.2], 0.03); hocico.rotation.z = Math.PI / 2; g.add(hocico);
      [-1, 1].forEach(s => g.add(pieza(G.cono, M('#ff7aa0'), [w / 4 + s * 0.15, -0.02, 0.2], [0.15, 0.25, 0.1], 0.03)));
      [[-0.45, 0.35], [0.45, 0.35], [-0.45, -0.35], [0.45, -0.35]].forEach(([x, z]) => g.add(pieza(G.cil, M('#ff7aa0'), [x * w / 2, -1.15, z], [0.12, 0.3, 0.12], 0.03)));
      g.add(pieza(G.caja, M('#23243a'), [0, 0.03, 0], [0.5, 0.05, 0.1], 0));
    } else if (f === 'caja') {
      g.add(pieza(G.caja, M('#d49a5a'), [0, -0.45, 0], [w, 0.9, d], 0.05));
      g.add(pieza(G.caja, M('#b07a4a'), [-w * 0.15, -1.25, 0.1], [w * 0.6, 0.7, d * 0.85], 0.05));
      [[0, -0.45], [-w * 0.15, -1.25]].forEach(([x, y]) => g.add(pieza(G.caja, M('#8a5a32'), [x, y, d / 2 + 0.01], [0.12, 0.6, 0.02], 0)));
    } else if (f === 'pan') {
      const hogaza = pieza(G.capsula, M('#f0a85a'), [0, -0.3, 0], [0.32, w / 3, 0.38], 0.05); hogaza.rotation.z = Math.PI / 2; g.add(hogaza);
      for (let k = -1; k <= 1; k++) g.add(pieza(G.caja, M('#c97a3a'), [k * w * 0.22, -0.02, 0.15], [0.08, 0.04, 0.35], 0));
    } else if (f === 'viga') {
      g.add(pieza(G.caja, M('#a8743f'), [0, -0.2, 0], [w, 0.4, 0.7], 0.05));
      g.add(pieza(G.caja, M('#9aa3ad'), [-w / 2 + 0.25, -0.2, 0], [0.55, 0.55, 0.85], 0.05));
      g.add(pieza(G.cil, M('#4a4a5a'), [w / 4, -0.6, 0], [0.02, 0.5, 0.02], 0));
      const farol = pieza(G.caja, M('#ffe27a', { emissive: '#ffb000', emissiveIntensity: 0.9 }), [w / 4, -1.0, 0], [0.3, 0.38, 0.3], 0.04); g.add(farol); g.userData.farol = farol; const hf = halo('#ffc040', 1.6, 1); hf.position.set(w / 4, -1.0, 0.2); g.add(hf);
    } else if (f === 'resorte') {   /* trampolín: rebota sin gastar energía */
      g.add(pieza(G.cil, M('#4fd1a5'), [0, -0.1, 0], [w / 2, 0.2, 0.7], 0.05));
      const muelle = pieza(G.cil, M('#c8ccd8', { emissive: '#222', emissiveIntensity: 0.1 }), [0, -0.5, 0], [0.18, 0.6, 0.18], 0.03); g.add(muelle); g.userData.muelle = muelle;
      g.add(pieza(G.cil, M('#3a8a6a'), [0, -0.9, 0], [w / 2 * 0.8, 0.2, 0.6], 0.05));
    } else {   /* columna */
      g.add(pieza(G.caja, M('#c9ced8'), [0, -0.2, 0], [w, 0.4, 1.4], 0.05));
      g.add(pieza(G.cil, M('#aab2bf'), [0, -1.1, 0], [w * 0.35, 1.4, w * 0.35], 0.05));
      g.add(pieza(G.caja, M('#c9ced8'), [0, -1.95, 0], [w * 0.9, 0.35, 1.2], 0.05));
    }
    if (p.tipo === 'fragil') g.traverse(o => { if (o.isMesh && o.material !== TINTA) { o.material = o.material.clone(); o.material.color.offsetHSL(0, -0.25, -0.1); } });
    if (p.control) {   /* banderín verde de punto de control */
      g.add(pieza(G.cil, M('#e8e8f0'), [w / 2 - 0.2, 1.05, -0.35], [0.06, 2.1, 0.06], 0.03));
      const tela = pieza(G.caja, M('#36c26b'), [w / 2 + 0.22, 1.85, -0.35], [0.8, 0.5, 0.04], 0.03); g.add(tela); g.userData.bandera = tela;
    }
    if (p.tipo === 'elevador') { [-1, 1].forEach(s => { const c = pieza(G.cono, M('#ffe14a'), [w / 2 + 0.3, s * 0.35 - 0.15, 0], [0.15, 0.26, 0.15], 0.03); if (s < 0) c.rotation.z = Math.PI; g.add(c); }); }
    if (p.tipo === 'movil') { const fl = new THREE.Group(); [-1, 1].forEach(s => { const c = pieza(G.cono, M('#ffffff'), [s * (w / 2 + 0.35), -0.2, 0], [0.16, 0.3, 0.16], 0.03); c.rotation.z = -s * Math.PI / 2; fl.add(c); }); g.add(fl); }
    return g;
  }

  let mallas = [], cima = null, platCima = null;
  /* Objetos que caen: saco de impuestos, pesa de deuda o ancla de precios, con un rayo rojo de aviso */
  const grupoCaidas = new THREE.Group(); scene.add(grupoCaidas); const mallasCaida = new Map();
  const matAviso = new THREE.MeshBasicMaterial({ color: '#ff3b30', transparent: true, opacity: 0.25, depthWrite: false });
  function mallaCaida(tipo) {
    const g = new THREE.Group(), cuerpo = new THREE.Group(); g.add(cuerpo);
    if (hay('saco')) cuerpo.add(modelo3d(['saco', 'pesa', 'ancla'][tipo] || 'ancla', { borde: 0.024 }));
    else if (tipo === 0) { cuerpo.add(pieza(G.esfera, M('#b8875a'), [0, 0, 0], [0.42, 0.38, 0.42])); cuerpo.add(pieza(G.cil, M('#7a5232'), [0, 0.38, 0], [0.12, 0.12, 0.12], 0.03)); cuerpo.add(pieza(G.caja, M('#3a2a1a'), [0, 0, 0.4], [0.24, 0.05, 0.02], 0)); }
    else if (tipo === 1) { cuerpo.add(pieza(G.caja, M('#d9534f'), [0, 0, 0], [0.7, 0.6, 0.6])); cuerpo.add(pieza(G.caja, M('#ffffff'), [0, 0, 0.31], [0.4, 0.08, 0.01], 0)); }
    else { cuerpo.add(pieza(G.cil, M('#6b7a8f'), [0, 0, 0], [0.1, 0.7, 0.1], 0.03)); cuerpo.add(pieza(G.caja, M('#6b7a8f'), [0, -0.3, 0], [0.7, 0.12, 0.12], 0.03)); cuerpo.add(pieza(G.esfera, M('#6b7a8f'), [0, 0.38, 0], [0.14], 0.03)); }
    const rayo = new THREE.Mesh(G.caja, matAviso); rayo.scale.set(0.9, 26, 0.05); g.add(rayo); g.userData = { cuerpo, rayo };
    grupoCaidas.add(g); return g;
  }
  /* Escenas de fondo de cada etapa (sin contorno, para que pesen poco) */
  const anim = [];   /* partes que se mueven: aspas, humo, llamas */
  const B = (geo, c, pos, esc, extra) => pieza(geo, M(c, extra), pos, esc, 0);
  /* Escena de Blender: una malla por etapa; aquí solo se agregan las partes que se mueven */
  function escenaB(et, g) {
    const m = modelo3d('etapa' + et, { borde: 0 }); g.add(m);
    const gira = (x, y, z, c, l) => { const a = new THREE.Group(); a.position.set(x, y, z); for (let k = 0; k < 3; k++) { const piv = new THREE.Group(); piv.rotation.z = k * Math.PI * 2 / 3; piv.add(B(G.caja, c, [0.03, l / 2, 0], [0.13, l, 0.04])); a.add(piv); } a.add(B(G.esferaB, '#ffd23f', [0, 0, 0.03], [0.09, 0.09, 0.06])); g.add(a); anim.push({ o: a, tipo: 'gira', v: 1.2 }); };
    const brillo = (c, t, x, y, z) => { const h = halo(c, t, 1); h.position.set(x, y, z); g.add(h); return h; };
    if (et === 0) gira(1.4, 2.4, 0.52, '#ffffff', 1.25);
    else if (et === 2) [-0.9, 0.3].forEach(x => { for (let k = 0; k < 3; k++) { const h = B(G.esferaB, '#eef0f6', [x, 3.2 + k * 0.6, -0.35], [0.3, 0.3, 0.3]); g.add(h); anim.push({ o: h, tipo: 'humo', base: 3.2, f: k / 3 }); } });
    else if (et === 5) { const l = B(G.esferaB, '#ff4d5a', [-1.2, 3.2, 0], [0.12, 0.12, 0.12], { emissive: '#ff2030', emissiveIntensity: 1 }); g.add(l); anim.push({ o: l, tipo: 'parpadea' }, { o: brillo('#ff4050', 1.2, -1.2, 3.2, 0), tipo: 'parpadea' }); }
    else if (et === 6) { const fu = B(G.cono, '#ffb000', [0.4, 0.15, 0], [0.2, 0.6, 0.2], { emissive: '#ff6a00', emissiveIntensity: 1 }); fu.rotation.x = Math.PI; g.add(fu); anim.push({ o: fu, tipo: 'llama' }); brillo('#ff8a20', 2, 0.4, 0.1, 0.4); }
    else if (et === 7) [-1.4, 0.2].forEach(x => gira(x, 2.62, 0.26, '#ffffff', 1.1));
    return g;
  }
  function escenaEtapa(et) {
    const g = new THREE.Group();
    if (hay('etapa0')) return escenaB(et, g);
    const casa = (x, z, c, techo) => { g.add(B(G.caja, c, [x, 0.6, z], [1.2, 1.2, 1])); const t = B(G.cono, techo, [x, 1.55, z], [0.95, 0.7, 0.8]); t.children[0].geometry = new THREE.ConeGeometry(1, 1, 4); t.rotation.y = Math.PI / 4; g.add(t); };
    const aspas = (x, y, z, c, largo) => { const a = new THREE.Group(); a.position.set(x, y, z + 0.3); for (let k = 0; k < 3; k++) { const h = B(G.caja, c, [0, largo / 2, 0], [0.12, largo, 0.04]); const piv = new THREE.Group(); piv.rotation.z = k * Math.PI * 2 / 3; piv.add(h); a.add(piv); } g.add(a); anim.push({ o: a, tipo: 'gira', v: 1.2 }); };
    if (et === 0) {   /* Agricultura: granero, molino, trigo */
      g.add(B(G.caja, '#c8443a', [-1.5, 0.7, 0], [1.6, 1.4, 1.2])); casa(-1.5, 0, '#c8443a', '#7a4a2a');
      g.add(B(G.cil, '#efe6d0', [1.4, 1.2, 0], [0.35, 2.4, 0.35])); aspas(1.4, 2.4, 0.35, '#ffffff', 1.3);
      for (let k = 0; k < 6; k++) g.add(B(G.caja, '#f2c94c', [-0.2 + (k % 3) * 0.5, 0.25, 1 + Math.floor(k / 3) * 0.5], [0.4, 0.5, 0.3]));
    } else if (et === 1) {   /* Artesanía: talleres y vasijas */
      casa(-1.2, 0, '#e0b07a', '#a0522d'); casa(0.6, -0.4, '#d9c2a0', '#8a4a2a'); g.add(B(G.cil, '#9a9aa8', [0.9, 1.9, -0.4], [0.12, 0.8, 0.12]));
      [['#c96b3a', -0.3], ['#d98b4a', 0.2], ['#a8563a', 0.7]].forEach(([c, x]) => g.add(B(G.esfera, c, [x, 0.25, 1.1], [0.25, 0.3, 0.25])));
    } else if (et === 2) {   /* Industria: fábrica con chimeneas que echan humo */
      g.add(B(G.caja, '#8a8f9a', [0, 0.8, 0], [3, 1.6, 1.4])); [-0.9, 0.3].forEach(x => { g.add(B(G.cil, '#6a6f7a', [x, 2.2, -0.3], [0.22, 1.6, 0.22]));
        for (let k = 0; k < 3; k++) { const h = B(G.esferaB, '#e0e0e8', [x, 3.1 + k * 0.6, -0.3], [0.3, 0.3, 0.3]); g.add(h); anim.push({ o: h, tipo: 'humo', base: 3.1, f: k / 3 }); } });
      for (let k = 0; k < 4; k++) g.add(B(G.caja, '#ffd27a', [-1.1 + k * 0.7, 0.9, 0.71], [0.35, 0.3, 0.02], { emissive: '#ffb000', emissiveIntensity: 0.6 }));
      const eng = B(G.toro, '#c9a24a', [1.9, 1.2, 0.3], [0.5, 0.5, 2.5]); g.add(eng); anim.push({ o: eng, tipo: 'gira', v: 0.8 });
    } else if (et === 3) {   /* Comercio: puestos con toldos y monedas */
      [-1.2, 0.4].forEach((x, i) => { g.add(B(G.caja, '#c98a4b', [x, 0.4, 0], [1.2, 0.8, 0.8]));
        for (let k = 0; k < 4; k++) g.add(B(G.caja, k % 2 ? '#ffffff' : (i ? '#3b8ad9' : '#ff4d5a'), [x - 0.45 + k * 0.3, 1.3, 0], [0.3, 0.12, 0.95])); });
      for (let k = 0; k < 4; k++) g.add(B(G.cil, '#ffcc33', [1.6, 0.1 + k * 0.18, 0.5], [0.3, 0.15, 0.3], { emissive: '#6a4800', emissiveIntensity: 0.3 }));
    } else if (et === 4) {   /* Servicios: edificios con ventanas encendidas y hospital */
      [[-1.3, 2.4, '#7aa0c8'], [0, 3.2, '#9ab4d0'], [1.3, 1.8, '#f0f0f0']].forEach(([x, h, c]) => { g.add(B(G.caja, c, [x, h / 2, 0], [1, h, 1]));
        for (let y = 0.5; y < h - 0.2; y += 0.55) [-0.25, 0.25].forEach(dx => g.add(B(G.caja, '#fff3a0', [x + dx, y, 0.51], [0.22, 0.25, 0.02], { emissive: '#ffd84a', emissiveIntensity: 0.7 }))); });
      g.add(B(G.caja, '#ff4d5a', [1.3, 1.5, 0.52], [0.4, 0.12, 0.02])); g.add(B(G.caja, '#ff4d5a', [1.3, 1.5, 0.52], [0.12, 0.4, 0.02]));
    } else if (et === 5) {   /* Tecnología: antena, pantallas y antena parabólica */
      g.add(B(G.cil, '#c0c4d0', [-1.2, 1.6, 0], [0.08, 3.2, 0.08])); const luz = B(G.esferaB, '#ff4d5a', [-1.2, 3.25, 0], [0.12, 0.12, 0.12], { emissive: '#ff2030', emissiveIntensity: 1 }); g.add(luz); anim.push({ o: luz, tipo: 'parpadea' }); const hz = halo('#ff4050', 1.2); hz.position.copy(luz.position); g.add(hz); anim.push({ o: hz, tipo: 'parpadea' });
      g.add(B(G.caja, '#2a2f4a', [0.5, 1, 0], [1.6, 1, 0.15])); g.add(B(G.caja, '#5fd0ff', [0.5, 1, 0.08], [1.4, 0.8, 0.02], { emissive: '#2aa0ff', emissiveIntensity: 0.9 }));
      const plato = B(G.esfera, '#e0e4ee', [1.8, 0.7, 0], [0.5, 0.5, 0.2]); plato.rotation.x = -0.6; g.add(plato);
    } else if (et === 6) {   /* Innovación: cohete con fuego y laboratorio */
      g.add(B(G.cil, '#f0f0f5', [0.4, 1.4, 0], [0.35, 1.8, 0.35])); g.add(B(G.cono, '#ff4d5a', [0.4, 2.65, 0], [0.35, 0.7, 0.35])); g.add(B(G.esferaB, '#5fd0ff', [0.4, 1.8, 0.33], [0.13, 0.13, 0.05], { emissive: '#2aa0ff', emissiveIntensity: 0.6 }));
      [-1, 1].forEach(sx => g.add(B(G.caja, '#ff4d5a', [0.4 + sx * 0.4, 0.6, 0], [0.25, 0.5, 0.06])));
      const fuego = B(G.cono, '#ffb000', [0.4, 0.25, 0], [0.25, 0.6, 0.25], { emissive: '#ff6a00', emissiveIntensity: 1 }); fuego.rotation.x = Math.PI; g.add(fuego); anim.push({ o: fuego, tipo: 'llama' }); const hfu = halo('#ff8a20', 2.2, 1); hfu.position.set(0.4, 0.1, 0.2); g.add(hfu);
      g.add(B(G.esfera, '#9fffc8', [-1.3, 0.4, 0.4], [0.3, 0.35, 0.3], { emissive: '#3fd08a', emissiveIntensity: 0.5 })); g.add(B(G.cil, '#c0c4d0', [-1.3, 0.85, 0.4], [0.08, 0.3, 0.08]));
    } else {   /* Sostenibilidad: molinos de viento, paneles solares y árboles */
      [-1.4, 0.2].forEach(x => { g.add(B(G.cil, '#f4f4f8', [x, 1.3, 0], [0.07, 2.6, 0.07])); aspas(x, 2.6, 0, '#f4f4f8', 1.1); });
      for (let k = 0; k < 2; k++) { const pan = B(G.caja, '#2a3f8a', [1.3 + k * 0.7, 0.4, 0.6], [0.6, 0.04, 0.45], { emissive: '#1a2f7a', emissiveIntensity: 0.3 }); pan.rotation.x = -0.5; g.add(pan); }
      [[-0.5, 0.9], [1.6, -0.5]].forEach(([x, z]) => { g.add(B(G.cil, '#7a5a3a', [x, 0.35, z], [0.08, 0.7, 0.08])); g.add(B(G.esferaB, '#3fae5a', [x, 0.95, z], [0.4, 0.45, 0.4])); });
    }
    return g;
  }
  const islasEtapa = new THREE.Group(); scene.add(islasEtapa);
  let ultima = null;
  function construir(plats, etapaDe) {
    ultima = [plats, etapaDe];
    mallas.forEach(m => { if (m.userData.fragil) m.userData.fragil.dispose(); });
    mallas.forEach(m => scene.remove(m));
    mallas = plats.map(p => { const m = modelo(p); m.position.set(p.x, p.y, 0); scene.add(m); return m; });
    /* Dos islas por etapa, a la altura de esa etapa, a ambos lados de la torre */
    islasEtapa.clear(); anim.length = 0; for (let k = halos.length - 1; k >= 0; k--) { let o = halos[k]; while (o.parent) o = o.parent; if (o !== scene) halos.splice(k, 1); }
    platCima = etapaDe ? plats[plats.length - 1] : null; if (cima) cima.poner(platCima);
    if (!etapaDe) return;
    const rangos = {}, rx = {}; plats.forEach((p, i) => { const e = etapaDe(i); (rangos[e] = rangos[e] || []).push(p.y); (rx[e] = rx[e] || []).push(p.x); });
    Object.entries(rangos).forEach(([e, ys]) => { e = +e; const y0 = Math.min(...ys), y1 = Math.max(...ys);
      [-1, 1].forEach((lado, k) => { const isla = new THREE.Group(), r = 3.2;
        if (hay('roca')) { const base = new THREE.Group(); base.add(modelo3d('roca', { borde: 0 }), modelo3d('cesped', { borde: 0, mats: { tinte: tinte(et_suelo(e)) } })); base.scale.set(r, r * 0.85, r * 0.85); base.position.y = -0.2; base.rotation.y = e + k; isla.add(base); }
        else { const roca = B(G.cono, '#8a6a4a', [0, -r * 0.55, 0], [r, r * 1.2, r * 0.8]); roca.rotation.x = Math.PI; isla.add(roca);
        isla.add(B(G.cil, et_suelo(e), [0, -0.1, 0], [r, 0.3, r * 0.8])); }
        const esc = escenaEtapa(e); esc.position.y = 0.05; isla.add(esc);
        const xs = rx[e], x0 = Math.min(...xs), x1 = Math.max(...xs);
        isla.position.set(x0 + (x1 - x0) * (0.25 + k * 0.5), y0 + (y1 - y0) * (0.3 + k * 0.4) + lado * 7, -34 - (e % 3) * 5 - k * 4); isla.rotation.y = -0.25 + k * 0.5;
        isla.userData = { f: e * 2 + k, y: isla.position.y }; islasEtapa.add(isla); }); });
    fondo.visible = false;
  }
  const et_suelo = e => ['#7bc74d', '#a8c860', '#8a9a7a', '#9ad06a', '#7bc7a0', '#6a8ac8', '#8a7ac8', '#5fc77a'][e] || '#7bc74d';

  /* Al llegar cada archivo se cambian las figuras simples por los modelos, sin mover nada del juego */
  const rehacer = () => { if (ultima) construir(...ultima); };
  lote('plataformas').then(ok => ok && rehacer()); lote('cumbre').then(ok => ok && rehacer());
  lote('objetos').then(ok => { if (!ok) return; rehacer(); nubes.forEach((n, k) => { n.clear(); const m = modelo3d('cielo' + k % 3, { borde: 0, mats: { liso: mNube } }); m.rotation.y = (k % 2) * Math.PI; n.add(m); });
    regalo.children.filter(h => h !== hReg).forEach(h => regalo.remove(h)); regalo.add(modelo3d('regalo', { borde: 0.024 })); orbes.forEach(m => scene.remove(m)); orbes.clear(); mallasCaida.forEach(g => grupoCaidas.remove(g)); mallasCaida.clear(); });
  /* ── Escalador (ver escalador.js): bolita redonda propia, con ojos grandes, gorra con linterna, bracitos y botas ── */
  const E = crearEscalador(), { yo, cuerpo, cabeza, ojos, sonrisa, boca, piernas, brazos, alas, iman, mChaqueta, mCasco, accesorio } = E, personajeVisual = E.poner; scene.add(yo); yo.scale.setScalar(1.3);
  const hl = halo('#fff59a', 0.5); hl.position.set(0, 0.43, 0.33); hl.userData.fijo = true; cabeza.add(hl);
  let caraT = 0, caraTipo = '', parpadeo = 3;
  /* Superpoderes: burbuja de escudo y anillo de súper salto (alas e imán vienen con el escalador) */
  const burbuja = new THREE.Mesh(new THREE.SphereGeometry(0.95, 24, 16), new THREE.MeshBasicMaterial({ color: '#3fc8ff', transparent: true, opacity: 0.38, depthWrite: false })); burbuja.position.y = 0.55; burbuja.visible = false; yo.add(burbuja);
  const anilloSuper = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 8, 24), new THREE.MeshBasicMaterial({ color: '#36e07a' })); anilloSuper.rotation.x = Math.PI / 2; anilloSuper.position.y = 0.05; anilloSuper.visible = false; yo.add(anilloSuper);
  /* Paracaídas: cúpula de gajos rojos y blancos con cuerdas */
  const paraca = new THREE.Group(); paraca.position.y = 0.95; paraca.visible = false; yo.add(paraca);
  const cupula = new THREE.Group(); cupula.position.y = 1.55; paraca.add(cupula);
  for (let k = 0; k < 8; k++) {
    const gajo = new THREE.Mesh(new THREE.SphereGeometry(1, 6, 6, k * Math.PI / 4, Math.PI / 4, 0, Math.PI / 2.2), new THREE.MeshToonMaterial({ color: k % 2 ? '#ffffff' : '#e8434f', gradientMap: rampa, side: THREE.DoubleSide }));
    gajo.scale.set(1.05, 0.55, 1.05); cupula.add(gajo);
  }
  const mCuerda = new THREE.MeshBasicMaterial({ color: '#5b4a3a' });
  [[-0.95, 0.3], [0.95, 0.3], [-0.95, -0.3], [0.95, -0.3], [0, 0.95], [0, -0.95]].forEach(([cx, cz]) => {
    const largo = Math.hypot(cx, 1.55, cz), c = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, largo, 4), mCuerda);
    c.position.set(cx / 2, 1.55 / 2, cz / 2); c.lookAt(cx, 1.55, cz); c.rotateX(Math.PI / 2); paraca.add(c);
  });
  E.listo.then(ok => { if (ok) { cupula.clear(); cupula.add(modelo3d('cupula', { borde: 0.03 })); } });
  let paracaT = 0;
  let poderAct = null;
  const poder = tipo => { poderAct = tipo; alas.forEach(a => { a.visible = tipo === 'alas'; }); burbuja.visible = tipo === 'escudo'; iman.visible = tipo === 'iman'; anilloSuper.visible = tipo === 'super'; };
  /* Caja de regalo que aparece tras una racha de 3 aciertos */
  const regalo = new THREE.Group(); regalo.add(pieza(G.caja, M('#e8434f'), [0, 0, 0], [0.5, 0.45, 0.5], 0.04), pieza(G.caja, M('#ffd23f'), [0, 0, 0], [0.52, 0.47, 0.12], 0), pieza(G.caja, M('#ffd23f'), [0, 0, 0], [0.12, 0.47, 0.52], 0), pieza(G.esfera, M('#ffd23f'), [0, 0.3, 0], [0.12, 0.08, 0.12], 0.02));
  const hReg = halo('#ffd84a', 1.6, 1); regalo.add(hReg); regalo.visible = false; scene.add(regalo);

  /* ── Compañeros de la sala: versión liviana del escalador (sin contorno, formas compartidas), un poco por detrás.
     Se crean al aparecer y se reutilizan; el nombre va en HTML encima ── */
  const otros = new Map();
  function ponerOtros(lista, t) {
    const vivos = new Set();
    (lista || []).forEach(o => { vivos.add(o.id); let c = otros.get(o.id);
      if (!c) { const g = new THREE.Group(), b = (geo, col, pos, esc) => { const m = new THREE.Mesh(geo, M(col)); m.position.set(...pos); m.scale.set(...esc); g.add(m); };
        b(G.esferaB, o.color, [0, 0.5, 0], [0.42, 0.42, 0.42]); b(G.esferaB, o.gorra, [0, 0.8, -0.05], [0.36, 0.18, 0.36]);
        [-1, 1].forEach(sx => { b(G.esferaB, '#ffffff', [sx * 0.15, 0.57, 0.34], [0.13, 0.16, 0.08]); b(G.esferaB, '#23243a', [sx * 0.14, 0.56, 0.41], [0.06, 0.08, 0.03]); b(G.esferaB, '#2f3a5c', [sx * 0.15, 0.08, 0.05], [0.12, 0.08, 0.16]); });
        const d = document.createElement('div'); d.className = 'cc-otro'; d.textContent = o.nombre; d.style.borderColor = o.color; capa.append(d); scene.add(g); c = { g, d }; otros.set(o.id, c); }
      c.g.position.set(o.x, o.y, -0.75); c.g.rotation.y = o.dir * 0.3; c.g.scale.setScalar(1.05 + Math.sin(t / 300 + o.x) * 0.015);
      const p = aPantalla(o.x, o.y + 1.35, -0.75); c.d.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px) translate(-50%,-100%)'; });
    otros.forEach((c, k) => { if (!vivos.has(k)) { scene.remove(c.g); c.d.remove(); otros.delete(k); } });
  }

  /* Sombra redonda debajo del escalador (proyectada sobre la plataforma más cercana) */
  const sombra = new THREE.Mesh(new THREE.CircleGeometry(0.4, 20), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.25, depthWrite: false }));
  sombra.rotation.x = -Math.PI / 2; scene.add(sombra);
  const matMarca = new THREE.MeshBasicMaterial({ color: '#36e07a', transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide });
  const aterriza = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.42, 24), matMarca); aterriza.rotation.x = -0.25; aterriza.visible = false; scene.add(aterriza);
  /* Aura de racha: anillo de energía que gira alrededor del escalador */
  const aura = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 8, 32), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.85 }));
  aura.rotation.x = Math.PI / 2; yo.add(aura);
  const luzYo = new THREE.PointLight('#ffd23f', 0, 4); luzYo.position.set(0, 0.8, 0.8); yo.add(luzYo);

  /* Marca de tu mejor altura: una cinta punteada dorada con banderita */
  const marca = new THREE.Group(); scene.add(marca);
  for (let k = 0; k < 14; k++) marca.add(pieza(G.caja, M('#ffd23f', { emissive: '#ffb000', emissiveIntensity: 0.6 }), [-6.5 + k, 0, -0.6], [0.5, 0.06, 0.06], 0));
  marca.add(pieza(G.cil, M('#ffffff'), [7.2, 0.4, -0.6], [0.04, 0.8, 0.04], 0.02), pieza(G.caja, M('#ffd23f'), [7.5, 0.65, -0.6], [0.55, 0.32, 0.03], 0.03));

  /* ── Orbes de energía ── */
  const orbes = new Map(), matOrbe = new THREE.MeshToonMaterial({ color: '#ffe14a', gradientMap: rampa, emissive: '#f2a000', emissiveIntensity: 0.8 });
  const matHalo = new THREE.MeshBasicMaterial({ color: '#fff3a0', transparent: true, opacity: 0.35, depthWrite: false });

  /* ── Partículas (un solo grupo reutilizable) ── */
  const parts = [], geoP = new THREE.SphereGeometry(1, 6, 5), geoC = new THREE.BoxGeometry(1, 1, 0.2);
  function particula(x, y, z, color, { vx = 0, vy = 0, vz = 0, vida = 0.7, tam = 0.07, grav = 8, caja = false, crece = 0 } = {}) {
    const m = new THREE.Mesh(caja ? geoC : geoP, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1, depthWrite: false }));
    m.position.set(x, y, z); m.scale.setScalar(tam); m.userData = { vx, vy, vz, vida, t: 0, grav, tam, crece, rot: caja ? (Math.random() - 0.5) * 12 : 0 };
    scene.add(m); parts.push(m); if (parts.length > 260) { const o = parts.shift(); scene.remove(o); o.material.dispose(); }
  }
  function chispear(x, y, color, n, f = 1) { movi.brillo(x, y, color, n, f * 0.8); for (let k = 0; k < n; k++) { const a = Math.random() * Math.PI * 2; particula(x, y, 0.3, color, { vx: Math.cos(a) * 2.6 * f, vy: Math.sin(a) * 2.6 * f + 1.5, vz: (Math.random() - 0.5) * 2, tam: 0.06 + Math.random() * 0.04 }); } }
  function polvo(x, y, fuerza = 1) { for (let k = 0; k < 10 * fuerza; k++) { const s = k % 2 ? 1 : -1; particula(x + s * Math.random() * 0.2, y + 0.05, 0.2 + Math.random() * 0.3, '#ffffff', { vx: s * (1 + Math.random() * 2) * fuerza, vy: Math.random() * 0.8, vida: 0.5, tam: 0.1, grav: 0, crece: 0.25 }); } }
  function confeti(x, y, n = 60) { movi.gala(x, y, n); const cs = ['#ff4d5a', '#ffd23f', '#4fd1a5', '#5fb8ff', '#b58cff', '#ff9ab8']; for (let k = 0; k < n; k++) particula(x, y, 0.4, cs[k % 6], { vx: (Math.random() - 0.5) * 7, vy: 4 + Math.random() * 5, vz: (Math.random() - 0.5) * 4, vida: 1.8, tam: 0.12, grav: 7, caja: true }); }
  const anillos = [], movi = crearMovimiento({ scene, renderer, camera, polvo });   /* efectos de movimiento: solo dibujan */
  cima = crearCima({ scene, fx: movi.fx, halo }); cima.poner(platCima);
  const noche = crearNoche({ scene, camera, fx: movi.fx, ef: movi.ef }), nubeDia = new THREE.Color('#ffffff'), nubeNoche = new THREE.Color('#5a5688');
  function anillo(x, y, color = '#7fe0ff') { const m = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.06, 6, 28), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 })); m.position.set(x, y, 0.2); m.rotation.x = Math.PI / 2; m.userData.t = 0; scene.add(m); anillos.push(m); }

  /* Líneas de velocidad al caer rápido */
  const lineas = new THREE.Group(); scene.add(lineas);
  for (let k = 0; k < 18; k++) { const l = new THREE.Mesh(G.caja, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0 })); l.scale.set(0.03, 1.4, 0.03); l.userData = { x: (Math.random() - 0.5) * 14, y: (Math.random() - 0.5) * 10, z: Math.random() * 3 }; lineas.add(l); }

  /* Niebla de la recesión: dos cortinas con borde ondulado y unas volutas encima; solo existe en suspenso intenso */
  /* Noche de tormenta de la portada: solo existe ahí; al empezar a jugar se quita y vuelve el día */
  let tormenta = null, luzPortada = 0;
  function pintarTormenta(e, dt) {
    if (!e.portada) { if (tormenta) { tormenta.quitar(); tormenta = null; uCielo.noche.value = 0; nubes.forEach(n => n.scale.setScalar(1)); document.documentElement.style.removeProperty('--rayo'); } return; }
    if (!tormenta) { tormenta = crearTormenta(() => e.trueno?.()); scene.add(tormenta.g); }
    const ancha = camera.aspect > 1.1, luz = tormenta.animar(dt, 5), an = Math.tan(22.5 * Math.PI / 180) * cam.d * camera.aspect;
    renderer.getDrawingBufferSize(uCielo.pant.value); uCielo.noche.value = ancha ? 1 : 2; uCielo.destello.value = luzPortada = luz; document.documentElement.style.setProperty('--rayo', luz.toFixed(2));
    v.set(ancha ? -0.62 : 0, ancha ? 0.86 : 0.56, 0.5).unproject(camera).sub(camera.position); const k = (-5.5 - camera.position.z) / v.z;
    tormenta.g.position.set(camera.position.x + v.x * k, camera.position.y + v.y * k, -5.5); tormenta.g.scale.setScalar(ancha ? Math.max(0.8, an / 9) : 0.6);
    /* Las nubes blancas se encogen al entrar en la noche */
    nubes.forEach(n => { v.copy(n.position).project(camera); n.scale.setScalar(Math.max(0.001, THREE.MathUtils.smoothstep(ancha ? v.x : -v.y, ancha ? 0.12 : -0.05, ancha ? 0.42 : 0.25))); });
  }
  let pres = 0, bruma = null, monstruo = null, asoma = 0, xMonstruo = 0, lanzaT = 0, alza = 0, corriente = null, ladoM = 0, ladoT = 0, golpeM = '', despejado = false;
  /* En la portada se quitan los pinos que le tapan la cara; al jugar vuelven */
  const pinos = fn => scene.traverse(o => { if (o.userData.pino) o.visible = fn(o); });
  const lanzarRayo = (x, y) => { lanzaT = 0.75; noche.caer(x, y); };
  /* La Recesión asoma de la niebla cuando está cerca del escalador; en la portada es la villana */
  function pintarRecesion(e, t, dt) {
    const s = e.yo, d = e.niebla == null ? 99 : s.y - e.niebla, vi = e.portada ? null : e.villana, ver = e.portada || d < 8 || !!(vi && vi.presente) || pres > 0.01 || lanzaT > 0;
    if (!ver && asoma < 0.01) { if (monstruo) monstruo.g.visible = false; if (corriente) corriente.visible = false; return; }
    if (!monstruo) { monstruo = crearRecesion(); scene.add(monstruo.g); xMonstruo = s.x; }
    if (!e.portada && despejado) { despejado = false; pinos(() => true); }
    const m = monstruo.g; m.visible = true;
    if (e.portada) { const an = Math.tan(22.5 * Math.PI / 180) * cam.d * camera.aspect, ancha = camera.aspect > 1.1;
      /* Pantalla ancha: se alza tras la colina, a la izquierda. Celular: se asoma por encima de la tarjeta de inicio */
      let y = -0.3; if (!ancha) { v.set(0, 1 - 2 * (e.tarjeta || innerHeight * 0.4) / innerHeight, 0.5).unproject(camera).sub(camera.position); y = camera.position.y + v.y * (-3.2 - camera.position.z) / v.z - 0.65; }
      m.position.set(ancha ? cam.x - an * 1.02 : cam.x, y + Math.sin(t / 1300) * 0.12, -3.2); m.scale.setScalar(ancha ? 1.5 : 1);
      if (ancha) { despejado = true; v.set(m.position.x + 0.5, 1.5, m.position.z).project(camera); const xb = v.x; pinos(o => { o.getWorldPosition(v).project(camera); return Math.abs(v.x - xb) > 0.17; }); } else if (despejado) { despejado = false; pinos(() => true); }
      m.rotation.y = ancha ? 0.35 : 0; monstruo.animar(t, ancha ? 0.9 : Math.sin(t / 1900) * 0.7, ancha ? -0.25 : -0.7, 0.55 + Math.sin(t / 1500) * 0.35, { rayo: luzPortada > 0.35 ? 1 : 0, izq: ancha }); if (corriente) corriente.visible = false; return; }
    asoma += ((d < 8 ? Math.min(1, (8 - d) / 5) : 0) - asoma) * Math.min(1, dt * 2.5);
    /* Al llegar y al atacar se alza por el borde de abajo; para soplar se pone del lado del viento e infla el cuerpo */
    lanzaT = Math.max(0, lanzaT - dt); pres += ((vi && vi.presente || lanzaT > 0 ? 1 : 0) - pres) * Math.min(1, dt * 3.2); const av = vi && vi.aviso, carga = av && av.tipo === 'soplido' ? Math.min(1, (1 - av.resta) * 1.5) : 0, sopla = vi && vi.dir && !av ? 1 : 0, ray = av && av.tipo === 'rayo' ? 1 - av.resta : 0, an = Math.tan(22.5 * Math.PI / 180) * (cam.d + 2.4);
    /* Nunca justo debajo del escalador: siempre a un costado y con la cara completa dentro de la pantalla.
       Pantalla ancha: detrás de él, lejos del próximo salto. Celular: del lado donde hay sitio */
    /* Se alza por el borde de abajo o, si la niebla está más arriba, por encima de ella */
    const yN = (e.niebla ?? s.y - 9) - 3.6 + asoma * 2.9, yA = Math.max(cam.y - an + 0.2, Math.min((e.niebla ?? -99) - 0.35, s.y - 4.6)) + (alza += ((carga || sopla || ray || lanzaT > 0 ? 0.45 : 0) - alza) * Math.min(1, dt * 5));
    const medio = an * camera.aspect, ancho = camera.aspect > 1.1, dirV = vi ? vi.dir : 0, lejos = Math.min(4.8, medio * 0.6), borde = Math.max(0.6, medio - 2.3), limita = x => Math.max(cam.x - borde, Math.min(cam.x + borde, x));
    /* Elige el sitio donde menos plataformas le tapan la cara; mientras lanza un golpe no se cambia */
    ladoT -= dt; const golpe = av ? av.tipo + dirV : '', nuevo = pres < 0.05 && asoma < 0.05 || (golpe && golpe !== golpeM); golpeM = golpe; if (nuevo || ladoT <= 0 && !ray && lanzaT <= 0 && !sopla || dirV && Math.sign(ladoM) !== -dirV) {
      const quiere = dirV ? -dirV : (e.ade || 1) * (ancho ? -1 : 1), cerca = (e.plats || []).filter(p => !p.oculta && Math.abs((p.xAhora ?? p.x) - s.x) < 12 && Math.abs(p.y - yA - 2) < 5);
      const fondo = cam.d / (cam.d + 1.1), tapa = (a, b, c, f) => Math.max(0, Math.min(b, f) - Math.max(a, c));   /* fondo: ella está detrás de las plataformas y se ve más cerca del centro; al girar, la cara queda corrida hacia el escalador */
      const costo = o => { const x0 = limita(s.x + o), x = cam.x + (x0 - Math.sign(o) * (dirV ? 1.15 : 0.5) - cam.x) * fondo, y = cam.y + (Math.max(yN, yA) + 1.7 - cam.y) * fondo;
        return cerca.reduce((a, p) => { const px = p.x, py = p.yAhora ?? p.y, m = p.w / 2 + 0.25 + (p.amp || 0) * 0.8, alto = p.forma === 'puesto' ? 2.5 : p.tipo === 'piso' ? 1.2 : 1.9; return a + 1.6 * tapa(x - 1.4, x + 1.4, px - m, px + m) * tapa(y - 1.2, y + 1.2, py - alto, py + 0.4); }, 0) + (Math.sign(o) === quiere ? 0 : dirV ? 99 : 0.6) + Math.max(0, 3 - Math.abs(x0 - s.x)) * 0.8 + Math.abs(Math.abs(o) - lejos) * 0.12; };
      const mejor = [1, 1.2, 1.4, 1.6, 1.85, 0.85, 0.7].flatMap(f => [f * lejos, -f * lejos]).reduce((a, o) => costo(o) < costo(a) ? o : a); if (nuevo || !ladoM || costo(mejor) < costo(ladoM) - 0.5) ladoM = mejor; ladoT = 1.2; }
    const xQ = limita(s.x + ladoM);
    if (pres < 0.03 && asoma < 0.03) xMonstruo = xQ; else xMonstruo += (xQ - xMonstruo) * Math.min(1, dt * (dirV ? 4 : 2));
    m.position.set(xMonstruo, yN + Math.max(0, yA - yN) * pres, -2.4); m.scale.setScalar(0.95); m.rotation.y = Math.max(-0.4, Math.min(0.4, (s.x - xMonstruo) * 0.09));
    monstruo.animar(t, Math.max(-1, Math.min(1, (s.x - xMonstruo) / 3)), 0.8, Math.max(asoma, pres), { carga, sopla, rayo: ray, lanza: lanzaT > 0.3 ? 1 : 0, lado: vi ? vi.dir : 0 });
    pintarCorriente(sopla, s, t, dt);
  }
  /* El soplido: corriente de aire que sale de la boca y alcanza al escalador. La malla mide 1 de largo y se abre hacia el final */
  function pintarCorriente(sopla, s, t, dt) {
    if (!corriente) { if (!sopla) return; const n = 20, p = [], uv = [], ix = []; for (let k = 0; k <= n; k++) { const a = k / n, h = 0.2 + Math.pow(a, 0.7) * 1.9; p.push(a, h, 0, a, -h, 0); uv.push(a, 1, a, 0); if (k) { const b = k * 2; ix.push(b - 2, b - 1, b, b - 1, b + 1, b); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
      corriente = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, k: { value: 0 }, l: { value: 1 } },
        vertexShader: 'varying vec2 q; uniform float t; void main(){ q = uv; vec3 p = position; p.y += sin(p.x * 5. - t * 7.) * .3 * p.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
        fragmentShader: 'varying vec2 q; uniform float t, k, l; float h(float n){ return fract(sin(n * 91.7) * 437.5); } float capa(float n, float s, float v){ float y = q.y * n + sin(q.x * 5. - t * 5. + s) * .5, c = floor(y), f = abs(fract(y) - .5) * 2., r = h(c + s), x = fract(q.x * l * .11 - t * (v + r * .8) + r * 7.); float cola = smoothstep(0., .75, x) * smoothstep(1., .93, x); return step(.22, r) * cola * smoothstep(.16 + .4 * cola, .0, f); } void main(){ float borde = smoothstep(0., .3, q.y) * smoothstep(1., .7, q.y), r = capa(5., 0., 1.3) + .7 * capa(8., 3., 1.8); float a = (borde * .3 + r * .95 * borde) * smoothstep(1., .45, q.x) * smoothstep(0., .12, q.x) * k; gl_FragColor = vec4(mix(vec3(.74, .70, 1.), vec3(.97, .97, 1.), min(1., r)), a); }' })); corriente.renderOrder = 4; corriente.frustumCulled = false; scene.add(corriente); }
    const u = corriente.material.uniforms; u.k.value += ((sopla ? 1 : 0) - u.k.value) * Math.min(1, dt * 9); u.t.value = (t / 1000) % 1000; corriente.visible = u.k.value > 0.02; if (!corriente.visible) return;
    monstruo.boca(v); const dx = s.x - v.x, dy = s.y + 0.5 - v.y, l = Math.hypot(dx, dy) * 1.55 + 1.5; u.l.value = l; corriente.position.set(v.x, v.y, -0.75); corriente.rotation.z = Math.atan2(dy, dx); corriente.scale.set(l, 1, 1);
  }
  function pintarNiebla(y, t, lim = 999) {
    if (y == null) { if (bruma) bruma.g.visible = false; return; }
    if (!bruma) {
      const g = new THREE.Group(), capa1 = z => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { lim: { value: 999 }, t: { value: 0 }, x0: { value: 0 }, f: { value: z } },
        vertexShader: 'varying vec2 p; varying float q; uniform float x0; void main(){ q = position.x; p = vec2(position.x + x0, position.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'varying vec2 p; varying float q; uniform float t, f, lim; void main(){ float o = sin(p.x * .55 + t * .9 + f) * .35 + sin(p.x * 1.3 - t * 1.3 + f * 2.) * .18; float d = o - p.y; float a = smoothstep(0., 1.6, d) * (f > 0. ? .82 : .95); float r = sin(p.x * .8 + t * .5) * sin(p.y * 1.1 - t * .7) * .06; vec3 c = mix(vec3(.55, .47, .68), vec3(.16, .11, .26), clamp(d / 7., 0., 1.)) + r; gl_FragColor = vec4(c, a * (1. - smoothstep(lim - 6., lim + 4., q))); }' });
        const q = new THREE.Mesh(new THREE.PlaneGeometry(90, 44), m); q.geometry.translate(0, -20, 0); q.position.z = z; q.frustumCulled = false; q.renderOrder = z > 0 ? 5 : 1; g.add(q); return q; };
      const capas = [capa1(-1.8), capa1(1.5)], vol = [];
      for (let k = 0; k < 12; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texHalo, color: k % 2 ? '#9a86bd' : '#6d5a94', transparent: true, opacity: 0.55, depthWrite: false })); s.renderOrder = 6; g.add(s); vol.push(s); }
      scene.add(g); bruma = { g, capas, vol };
    }
    bruma.g.visible = y > cam.y - 26; if (!bruma.g.visible) return;
    bruma.g.position.set(cam.x, y, 0);
    bruma.capas.forEach(q => { q.material.uniforms.t.value = t / 1000; q.material.uniforms.x0.value = cam.x; q.material.uniforms.lim.value = lim; });
    bruma.vol.forEach((s, k) => { const x = ((k * 4 + t / 1400 * (k % 2 ? 1 : 1.5) - cam.x) % 48 + 48) % 48 - 24; s.position.set(x, -0.3 + Math.sin(t / 900 + k * 1.7) * 0.45, 1.6); s.scale.set(4.2 + k % 3, 1.9 + (k % 4) * 0.3, 1); s.visible = x < lim; });
  }

  /* Textos flotantes en HTML que siguen un punto 3D */
  /* Ataques recibidos: ráfaga (vetas que cruzan), nube de inflación sobre la cabeza y hielo en la plataforma. Solo dibujan */
  let atqTipo = null, atqDir = 1;
  const nubeInfla = new THREE.Group(), matNubeI = new THREE.MeshLambertMaterial({ color: '#8d6bb8', emissive: '#4a2f6e', emissiveIntensity: 0.5, transparent: true, opacity: 0.92 });
  [[0, 0, 0.42], [-0.42, -0.06, 0.3], [0.42, -0.06, 0.3], [0.16, 0.2, 0.3]].forEach(([x, y, r]) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), matNubeI); m.position.set(x, y, 0); nubeInfla.add(m); }); nubeInfla.visible = false; scene.add(nubeInfla);
  const capaHielo = new THREE.Mesh(new THREE.BoxGeometry(1, 0.12, 1.3), new THREE.MeshPhongMaterial({ color: '#a8ecff', emissive: '#3fa8d8', emissiveIntensity: 0.35, shininess: 90, transparent: true, opacity: 0.72 })); capaHielo.visible = false; scene.add(capaHielo);
  let xActual = 0, yActual = 0;
  function pintarAtaque(e, s, t) { xActual = s.x; yActual = s.y;
    nubeInfla.visible = atqTipo === 'nube'; capaHielo.visible = atqTipo === 'hielo' && s.enSuelo && !!e.plats[s.plat]; if (!atqTipo) return;
    if (atqTipo === 'nube') { nubeInfla.position.set(s.x, s.y + 1.95 + Math.sin(t / 260) * 0.06, 0.2); if (Math.random() < 0.3) particula(s.x + (Math.random() - 0.5) * 0.9, s.y + 1.7, 0.3, '#c9a6ff', { vy: -1.5, vida: 0.6, tam: 0.05, grav: 3 }); }
    if (capaHielo.visible) { const p = e.plats[s.plat]; capaHielo.scale.x = p.w; capaHielo.position.set(p.xAhora ?? p.x, s.y + 0.02, 0.15); if (Math.random() < 0.25) particula(s.x + (Math.random() - 0.5) * p.w, s.y + 0.1, 0.5, '#ffffff', { vy: 0.7, vida: 0.6, tam: 0.05, grav: 0 }); }
    if (atqTipo === 'viento' && !movi.sigue({ id: 'viento', n: 'viento', x: s.x - atqDir * 3.4, y: s.y - 0.1, z: 0.6, giro: atqDir * Math.PI / 2, esc: 1 }) && Math.random() < 0.8) particula(s.x - atqDir * (2 + Math.random() * 3), s.y + Math.random() * 2.2 - 0.2, 0.4 + Math.random(), Math.random() < 0.7 ? '#ffffff' : '#bfe8ff', { vx: atqDir * (9 + Math.random() * 5), vida: 0.65, tam: 0.07, grav: 0, caja: true });
  }
  const capa = document.createElement('div'); capa.className = 'cc-textos'; document.body.append(capa);
  const textos = [];
  function texto(x, y, txt, clase = '') { const d = document.createElement('div'); d.className = 'cc-flota ' + clase; d.textContent = txt; capa.append(d); textos.push({ d, x, y, t: 0 }); }
  const v = new THREE.Vector3();
  const aPantalla = (x, y, z = 0) => { v.set(x, y, z).project(camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; };

  function redimensionar() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
  addEventListener('resize', redimensionar); redimensionar();

  /* Zoom: 0 cerca, 1 normal (por defecto), 2 lejos; se recuerda en el equipo */
  const ZOOM = [0.95, 1.3, 1.65]; let zoom = Math.min(2, Math.max(0, +(localStorage.getItem('cc_zoom') ?? 1)));
  let sacudida = 0, cam = { x: 0, y: 2, d: 20 }, tPrev = performance.now(), fpsT = 0, fpsN = 0;
  const cA = new THREE.Color(), cB = new THREE.Color(), cArr = new THREE.Color(), cAba = new THREE.Color();
  function render(e, t) {
    const dt = Math.min(0.05, (t - tPrev) / 1000); tPrev = t;
    /* Calidad automática: si el equipo va lento, baja la resolución */
    fpsT += dt; fpsN++; if (fpsT > 2) { const fps = fpsN / fpsT; fpsT = 0; fpsN = 0; if (fps < 30 && calidad > 0.75) { calidad = Math.max(0.75, calidad - 0.25); renderer.setPixelRatio(calidad); redimensionar(); } }
    const s = e.yo, cayendo = !s.enSuelo && s.vy < -16 && !s.paraca;
    /* Cámara: un poco de lado y desde arriba; se aleja al caer rápido y en pantallas angostas */
    const dBase = e.portada ? Math.max(12, 6.2 / (Math.tan(22.5 * Math.PI / 180) * camera.aspect)) * 0.85
      : Math.max(14, 6.8 / (Math.tan(22.5 * Math.PI / 180) * camera.aspect)) * ZOOM[zoom];
    cam.d += ((dBase + (cayendo ? 3 : 0)) - cam.d) * Math.min(1, dt * 3);
    cam.x += ((e.portada ? 0 : s.x + (e.ade || 1) * 2.2 + s.vx * 0.25) - cam.x) * Math.min(1, dt * 4);
    cam.y += ((s.y + (e.portada ? (camera.aspect < 0.75 ? 5.6 : 3.4) : 1.8 + zoom * 0.6) + (cayendo ? -1 : 0)) - cam.y) * Math.min(1, dt * (cayendo ? 8 : 5));
    sacudida = Math.max(0, sacudida - dt * 2.5);
    const sh = sacudida * sacudida * 0.6;
    camera.position.set(cam.x + 0.9 + (e.portada ? Math.sin(t / 2500) * 2 : 0) + (Math.random() - 0.5) * sh, cam.y + (e.portada ? 1.6 : 1.2) + (Math.random() - 0.5) * sh, cam.d);
    camera.lookAt(cam.x, cam.y, 0);
    cielo.position.copy(camera.position); estrellas.position.set(camera.position.x, camera.position.y, 0);

    /* Cielo de la etapa, con transición suave */
    const et = Math.min(ETAPAS.length - 1, Math.max(0, e.etapa || 0));
    cArr.set(ETAPAS[et].cielo[0]); cAba.set(ETAPAS[et].cielo[1]);
    uCielo.arriba.value.lerp(cArr, Math.min(1, dt * 1.5)); uCielo.abajo.value.lerp(cAba, Math.min(1, dt * 1.5));
    { const q = noche.mover(dt, { noche: e.portada ? 0 : e.noche || 0, aviso: e.villana && e.villana.aviso, trueno: e.trueno }); if (!e.portada) { uCielo.velo.value = q.velo; uCielo.destello.value = q.luz; } else uCielo.velo.value = 0;
      const kn = e.portada ? 0 : q.velo; luzCielo.intensity = 1.15 * (1 - kn * 0.2) + q.luz * 0.5 * kn; sol.intensity = 1.95 * (1 - kn * 0.22); mNube.color.copy(nubeDia).lerp(nubeNoche, kn); mNube.emissiveIntensity = 0.3 * (1 - kn * 0.8); }
    estrellas.material.opacity += ((et >= 5 ? (et - 4) * 0.3 : 0) - estrellas.material.opacity) * Math.min(1, dt);
    { const pl = e.plats || [], cima = pl.length ? pl[pl.length - 1].y : 1; paisaje.mover(dt, { cam, alto: cam.y / Math.max(1, cima), portada: e.portada, equipo: movi.fx.potencia }); }
    fondo.position.y = cam.y * 0.8; fondo.children.forEach(i => { i.position.y += Math.sin(t / 1500 + i.userData.f) * 0.004; });
    cima.mover(dt, t, cam.y);
    halos.forEach(h => { if (h.parent && h.parent.visible !== false) h.scale.setScalar(h.userData.tam * (1 + Math.sin(t / 260 + h.userData.f) * 0.15 * h.userData.latido)); });
    islasEtapa.children.forEach(i => { i.visible = Math.abs(i.position.y - cam.y) < 45 && Math.abs(i.position.x - cam.x) < 70; i.position.y = i.userData.y + Math.sin(t / 1800 + i.userData.f) * 0.3; });
    anim.forEach(a => { if (a.tipo === 'gira') a.o.rotation.z += dt * a.v; else if (a.tipo === 'humo') { const k = (t / 2500 + a.f) % 1; a.o.position.y = a.base + k * 1.8; a.o.scale.setScalar(0.25 + k * 0.4); }
      else if (a.tipo === 'parpadea') a.o.visible = Math.sin(t / 300) > 0; else if (a.tipo === 'llama') a.o.scale.y = 0.6 + Math.sin(t / 50) * 0.15; });
    nubes.forEach(n => { n.position.x += n.userData.v * dt; if (n.position.x > cam.x + 30) n.position.x -= 60; if (n.position.x < cam.x - 30) n.position.x += 60; if (n.position.y < cam.y - 25) n.position.y += 50; if (n.position.y > cam.y + 25) n.position.y -= 50; const q = !e.portada && platCima; n.visible = !(q && Math.abs(n.position.x - q.x) < 8 && n.position.y > q.y - 3 && n.position.y < q.y + 9); });   /* ninguna tapa el monumento de la cima */

    /* Plataformas */
    (e.plats || []).forEach((p, i) => { const m = mallas[i]; if (!m) return;
      const py = (p.yAhora ?? p.y) - (p.caidaY || 0); m.visible = !p.oculta && Math.abs(py - cam.y) < 22;
      if (!m.visible) return;
      m.position.set(p.xAhora ?? p.x, py, 0);
      m.rotation.z = p.temblor ? Math.sin(t / 22) * 0.05 : (p.cae ? p.caidaY * 0.08 : 0);
      if (p.tipo === 'fragil') { const rojo = p.temblor || p.cae ? 0.35 + Math.abs(Math.sin(t / 70)) * 0.5 : 0;
        if (m.userData.rojo !== rojo) { m.userData.rojo = rojo; if (m.userData.fragil) m.userData.fragil.emissiveIntensity = rojo; else m.traverse(o => { if (o.isMesh && o.material !== TINTA && o.material.emissive) { o.material.emissive.set('#ff2a1a'); o.material.emissiveIntensity = rojo; } }); } }
      m.position.y += Math.sin(t / 900 + i) * 0.04;   /* flotan un poquito */
      if (m.userData.bandera) m.userData.bandera.rotation.y = Math.sin(t / 250 + i) * 0.35;
      if (m.userData.muelle) m.userData.muelle.scale.y = (m.userData.muelleY || 0.6) * (1 - (p.rebote || 0) * 0.6);
      if (m.userData.farol) m.userData.farol.rotation.z = Math.sin(t / 700 + i) * 0.2;
    });

    /* Objetos que caen */
    const vivos = new Set();
    (e.caidas || []).forEach(o => { vivos.add(o.id); let g = mallasCaida.get(o.id); if (!g) { g = mallaCaida(o.tipo); mallasCaida.set(o.id, g); }
      g.position.set(o.x, o.y, 0.1); g.userData.cuerpo.rotation.z = o.aviso > 0 ? 0 : t / 180;
      g.userData.rayo.visible = false; g.userData.rayo.position.y = -13; g.userData.cuerpo.visible = o.aviso <= 0; matAviso.opacity = 0.18 + Math.abs(Math.sin(t / 90)) * 0.25; });
    mallasCaida.forEach((g, id) => { if (!vivos.has(id)) { grupoCaidas.remove(g); mallasCaida.delete(id); } });

    /* Escalador: estirar y aplastar, carrera, brazos, mirada */
    yo.position.set(s.x, s.y, 0.15); yo.scale.setScalar(e.portada ? (camera.aspect > 1.95 ? 2 : camera.aspect > 1.1 ? 2.4 : 1.5) : 1.3);   /* en la portada es protagonista */
    if (s.paraca) { if (!paraca.visible) { paraca.visible = true; paracaT = 0; } paracaT = Math.min(1, paracaT + dt * 4);
      const ab = 0.2 + 0.8 * (1 - Math.pow(1 - paracaT, 3)); cupula.scale.set(ab, 0.6 + 0.4 * ab, ab); paraca.rotation.z = Math.sin(t / 380) * 0.12 - (s.vx || 0) * 0.04; }
    else if (paraca.visible) paraca.visible = false;
    yo.rotation.y += ((s.dir > 0 ? 0.3 : -0.3) + (e.portada ? 0.2 : 0) - yo.rotation.y) * Math.min(1, dt * 12);
    const corre = s.enSuelo && Math.abs(s.vx) > 0.5, fase = Math.sin(t / 65);
    /* Piernas: zancada al correr, recogidas en el aire, firmes y respirando en reposo */
    piernas.forEach((pi, k) => { const lado = k ? -1 : 1;
      const obj = s.enSuelo ? (corre ? fase * 0.9 * lado : 0) : (s.vy > 0 ? (k ? -0.9 : 0.4) : (k ? -0.3 : 0.25));
      pi.rotation.x += (obj - pi.rotation.x) * Math.min(1, dt * 18); });
    const estira = s.enSuelo ? 0 : Math.max(-0.2, Math.min(0.25, s.vy * 0.02)), ap = s.aplastaT > 0 ? s.aplastaT : 0;
    cuerpo.scale.set(1 + ap * 0.35 - estira * 0.4, 1 - ap * 0.35 + estira, 1 + ap * 0.35 - estira * 0.4);
    cuerpo.rotation.z = -s.vx * (s.enSuelo ? 0.025 : 0.05);
    /* Brazos: balanceo al correr, arriba en el aire, saludo cuando está feliz */
    const festeja = caraT > 0 && caraTipo === 'feliz';
    brazos.forEach((b, k) => { const lado = k ? -1 : 1; let rx, rz;
      if (festeja && k === 1) { rx = 0; rz = 2.6 + Math.sin(t / 90) * 0.4; }
      else if (!s.enSuelo) { rx = -0.3; rz = lado * -2.5; }
      else if (corre) { rx = -fase * 0.9 * lado; rz = lado * -0.15; }
      else { rx = Math.sin(t / 700) * 0.05; rz = lado * -0.12; }
      b.rotation.x += (rx - b.rotation.x) * Math.min(1, dt * 16); b.rotation.z += (-rz - b.rotation.z) * Math.min(1, dt * 16); });
    if (s.enSuelo && !corre) cuerpo.position.y = Math.sin(t / 500) * 0.012; else cuerpo.position.y = 0;
    cabeza.rotation.z = Math.sin(t / 400) * 0.05;
    parpadeo -= dt; const cerrado = parpadeo < 0.12; if (parpadeo < 0) parpadeo = 2 + Math.random() * 3;
    caraT = Math.max(0, caraT - dt); const feliz = caraT > 0 && caraTipo === 'feliz', triste = caraT > 0 && caraTipo === 'triste', asombro = !s.enSuelo && s.vy < -16;
    E.mirar(feliz ? 'feliz' : cerrado ? 'cerrado' : null);
    sonrisa.visible = feliz || (!triste && !asombro); sonrisa.scale.setScalar(feliz ? 1.4 : 0.8); sonrisa.rotation.z = Math.PI;
    boca.visible = triste || asombro; boca.scale.y = asombro ? 0.06 : 0.03;
    marca.visible = !e.portada && e.mejor > 2 && e.mejor - s.y > 1.5; marca.position.set(cam.x, e.mejor, 0);
    /* Ambiente de cada etapa: hojas, chispas, monedas, burbujas, píxeles, estrellas */
    if (!e.portada && Math.random() < 0.35) { const A = [['#7bc74d', '#ffb347'], ['#e0a060', '#ffd23f'], ['#ffb347', '#9aa3ad'], ['#ffd23f', '#ffe14a'], ['#ffffff', '#ff9ab8'], ['#5fffd0', '#5fb8ff'], ['#b58cff', '#ffffff'], ['#ffffff', '#9fe0ff']][et];
      particula(cam.x + (Math.random() - 0.5) * 26, cam.y + 11, -1 - Math.random() * 3, A[Math.random() < 0.5 ? 0 : 1], { vx: 0.6 + Math.random(), vy: -1.2 - Math.random(), vida: 9, tam: 0.08 + Math.random() * 0.06, grav: 0, caja: et < 4 }); }
    if (e.regalo) { regalo.visible = true; regalo.position.set(e.regalo.x, e.regalo.y + Math.sin(t / 250) * 0.15, 0.2); regalo.rotation.y = t / 500; } else regalo.visible = false;
    if (poderAct === 'alas') alas.forEach((a, k) => { a.rotation.z = (k ? -1 : 1) * (0.2 + Math.sin(t / 70) * 0.5); });
    if (poderAct === 'escudo') burbuja.scale.setScalar(1 + Math.sin(t / 160) * 0.05);
    if (poderAct === 'iman') iman.rotation.y = t / 200;
    if (poderAct === 'super') { anilloSuper.scale.setScalar(1 + (t / 400 % 1) * 0.6); anilloSuper.material.opacity = 1; }
    const racha = e.racha || 0;
    aura.visible = racha >= 2; aura.rotation.z = t / 200; aura.position.y = 0.6 + Math.sin(t / 150) * 0.25; aura.material.color.set(racha >= 3 ? '#ff6a3d' : '#ffd23f');
    luzYo.intensity = racha >= 2 ? 1.5 : 0;
    if (racha >= 2 && Math.random() < 0.5) particula(s.x + (Math.random() - 0.5) * 0.5, s.y + Math.random() * 1.1, 0.3, racha >= 3 ? '#ff6a3d' : '#ffd23f', { vy: 1.2, vida: 0.6, tam: 0.05, grav: -1 });
    /* Estela en el aire */
    if (!s.enSuelo && Math.random() < 0.7) particula(s.x, s.y + 0.4, 0.1, s.dobleUsado ? '#7fe0ff' : '#ffffff', { vida: 0.4, tam: 0.07, grav: 0, crece: -0.15 });
    /* Sombra sobre la plataforma de abajo */
    if (e.marca && e.marca.y != null) { aterriza.visible = true; aterriza.position.set(e.marca.x, e.marca.y + 0.25, 0.9); matMarca.color.set(e.marca.mala ? '#ffb020' : '#36e07a'); const k = 1 + Math.sin(t / 90) * 0.12; aterriza.scale.set(k, k * 0.45, k); }
    else aterriza.visible = false;
    if (e.sueloBajo != null) { sombra.visible = true; sombra.position.set(s.x, e.sueloBajo + 0.03, 0.15); const h = Math.max(0, s.y - e.sueloBajo); sombra.scale.setScalar(Math.max(0.3, 1 - h * 0.12)); sombra.material.opacity = Math.max(0.05, 0.3 - h * 0.03); } else sombra.visible = false;

    /* Orbes */
    (e.orbes || []).forEach(o => { let m = orbes.get(o);
      if (!m) { m = new THREE.Group(); m.add(hay('rayo3d') ? modelo3d('rayo3d', { borde: 0.024 }) : pieza(G.octa, matOrbe, [0, 0, 0], [0.2, 0.3, 0.2], 0.04)); const h = halo('#ffd84a', 1.2, 1); m.add(h); scene.add(m); orbes.set(o, m); }
      m.visible = !o.tomado && Math.abs(o.y - cam.y) < 22; if (!m.visible) return;
      m.position.set(o.x, o.y + Math.sin(t / 300 + o.x) * 0.12, 0.1); m.children[0].rotation.y = hay('rayo3d') ? Math.sin(t / 420 + o.x) * 0.75 : t / 300; });

    /* Líneas de velocidad */
    lineas.children.forEach(l => { l.material.opacity += ((cayendo ? 0.55 : 0) - l.material.opacity) * Math.min(1, dt * 8);
      l.userData.y += dt * 25; if (l.userData.y > 6) l.userData.y -= 12; l.position.set(cam.x + l.userData.x, cam.y + l.userData.y, l.userData.z); });

    /* Partículas y anillos */
    for (let k = parts.length - 1; k >= 0; k--) { const p = parts[k], u = p.userData; u.t += dt;
      p.position.x += u.vx * dt; p.position.y += u.vy * dt; p.position.z += u.vz * dt; u.vy -= u.grav * dt; u.vx *= 1 - dt * 1.5;
      if (u.rot) { p.rotation.x += u.rot * dt; p.rotation.y += u.rot * dt * 0.7; }
      p.scale.setScalar(Math.max(0.005, u.tam + u.crece * u.t)); p.material.opacity = Math.max(0, 1 - u.t / u.vida);
      if (u.t > u.vida) { scene.remove(p); p.material.dispose(); parts.splice(k, 1); } }
    for (let k = anillos.length - 1; k >= 0; k--) { const a = anillos[k]; a.userData.t += dt; a.scale.setScalar(1 + a.userData.t * 6); a.material.opacity = Math.max(0, 0.9 - a.userData.t * 2.2);
      if (a.userData.t > 0.45) { scene.remove(a); a.geometry.dispose(); a.material.dispose(); anillos.splice(k, 1); } }
    for (let k = textos.length - 1; k >= 0; k--) { const o = textos[k]; o.t += dt; const p = aPantalla(o.x, o.y + 1.2 + o.t * 1.2, 0.3);
      o.d.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px) translate(-50%,-50%) scale(' + (1 + Math.max(0, 0.3 - o.t)) + ')'; o.d.style.opacity = String(1 - o.t / 1.2); if (o.t > 1.2) { o.d.remove(); textos.splice(k, 1); } }
    pintarNiebla(e.portada ? (camera.aspect > 1.1 ? 1.1 : -1.1) + Math.sin(t / 1700) * 0.15 : e.niebla, t, e.portada && camera.aspect > 1.1 ? -4.2 : 999); pintarRecesion(e, t, dt); pintarTormenta(e, dt);
    ponerOtros(e.otros, t); pintarAtaque(e, s, t);
    movi.cuadro(e, s, dt, { yo, cabeza, brazos });
    renderer.render(scene, camera); movi.encima(dt);
  }
  /* quieto(): cuándo se puede arrancar sin que se note */
  async function conEfk(quieto) { movi.ponEfk(await crearEfk({ renderer, camera, quieto, activo: () => movi.fx.potencia > 0.5, nombres: ['salto', 'cae', 'doble', 'gala', 'rayo', 'viento', 'hielo'] })); return !!movi.efk; }
  return { conEfk, movi, rayo: lanzarRayo, fiesta: () => cima.fiesta(), ataque: (tipo, dir = 1) => { if (tipo === 'hielo' && atqTipo !== 'hielo') movi.ef('hielo', xActual, yActual + 0.4, 0.6, 0.7); atqTipo = tipo; atqDir = dir; }, info: () => ({ llamadas: renderer.info.render.calls, triangulos: renderer.info.render.triangles }), personaje: personajeVisual, accesorio, poder, zoom: () => { zoom = (zoom + 1) % 3; localStorage.setItem('cc_zoom', zoom); return ['CERCA', 'NORMAL', 'LEJOS'][zoom]; }, colores: (ch, ca) => { mChaqueta.color.set(ch); mCasco.color.set(ca); }, cara: (tipo, seg = 1.5) => { caraTipo = tipo; caraT = seg; }, construir, render, chispear, polvo, confeti, anillo, texto, aPantalla, sacudir: f => { sacudida = Math.max(sacudida, f); }, quitarTextos: () => capa.remove() };
}
