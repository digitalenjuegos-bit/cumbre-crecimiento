/* ══════════════════════════════════════════════════════════════════════════
   Cumbre del Crecimiento — escena 3D de caricatura (Three.js). Diseño propio.
   Estilo «toon»: sombreado en bandas y contorno negro (malla invertida), cielo
   que cambia por etapa, nubes 3D, islas lejanas y efectos: estela al saltar,
   polvo al aterrizar, anillo del doble salto, confeti en las banderas, destellos
   de energía, aura de racha, líneas de velocidad al caer y sacudida de cámara.
   Coordenadas en metros: x a la derecha, y hacia arriba, z hacia la cámara.
   ══════════════════════════════════════════════════════════════════════════ */
import * as THREE from 'three';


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
  const uCielo = { arriba: { value: new THREE.Color('#6fd0ff') }, abajo: { value: new THREE.Color('#d9f4ff') } };
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(150, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: uCielo,
    vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 arriba; uniform vec3 abajo; varying vec3 p; void main(){ float t = clamp(p.y*0.8+0.45,0.0,1.0); gl_FragColor = vec4(mix(abajo, arriba, t),1.0); }' }));
  scene.add(cielo);
  /* Estrellas que aparecen en las etapas altas */
  const estrellasGeo = new THREE.BufferGeometry(), ePos = [];
  for (let k = 0; k < 400; k++) { const a = Math.random() * Math.PI * 2, b = Math.random() * 0.9 + 0.1; ePos.push(Math.cos(a) * 120 * Math.cos(b), Math.sin(b) * 120, Math.sin(a) * 120 * Math.cos(b) - 40); }
  estrellasGeo.setAttribute('position', new THREE.Float32BufferAttribute(ePos, 3));
  const estrellas = new THREE.Points(estrellasGeo, new THREE.PointsMaterial({ color: '#ffffff', size: 0.6, transparent: true, opacity: 0, depthWrite: false })); scene.add(estrellas);

  scene.add(new THREE.HemisphereLight('#ffffff', '#7a6a9a', 0.9));
  const sol = new THREE.DirectionalLight('#fff4dc', 1.7); sol.position.set(-5, 9, 10); scene.add(sol, sol.target);

  /* Sombreado de caricatura: 3 bandas de luz */
  const rampa = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat);
  rampa.minFilter = rampa.magFilter = THREE.NearestFilter; rampa.needsUpdate = true;
  const cacheM = new Map();
  const M = (c, extra = {}) => { const k = c + JSON.stringify(extra); if (!cacheM.has(k)) cacheM.set(k, new THREE.MeshToonMaterial({ color: c, gradientMap: rampa, ...extra })); return cacheM.get(k); };
  const TINTA = new THREE.MeshBasicMaterial({ color: '#23243a', side: THREE.BackSide });
  const G = { caja: new THREE.BoxGeometry(1, 1, 1), esfera: new THREE.SphereGeometry(1, 20, 14), esferaB: new THREE.SphereGeometry(1, 10, 8),
    cil: new THREE.CylinderGeometry(1, 1, 1, 18), cono: new THREE.ConeGeometry(1, 1, 18), octa: new THREE.OctahedronGeometry(1, 0),
    capsula: new THREE.CapsuleGeometry(1, 1, 6, 14), toro: new THREE.TorusGeometry(1, 0.12, 8, 32), rueda: new THREE.CylinderGeometry(1, 1, 0.2, 16) };
  /* Halo de luz: un sprite con degradado que se suma al color (brillo barato) */
  const texHalo = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const halos = [];
  function halo(color, tam, latido = 0) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texHalo, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 }));
    sp.scale.setScalar(tam); sp.userData = { tam, latido, f: Math.random() * 6 }; if (latido) halos.push(sp); return sp; }
  /* Pieza con contorno: la misma forma un poco más grande, negra y vista por dentro */
  function pieza(geo, mat, [x = 0, y = 0, z = 0] = [], [sx = 1, sy = sx, sz = sx] = [], borde = 0.06) {
    const g = new THREE.Group(), m = new THREE.Mesh(geo, mat); g.add(m);
    if (borde) { const o = new THREE.Mesh(geo, TINTA); o.scale.set(1 + borde / sx, 1 + borde / sy, 1 + borde / sz); g.add(o); }
    g.position.set(x, y, z); g.scale.set(sx, sy, sz); return g;
  }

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
  for (let k = 0; k < 30; k++) {
    const n = new THREE.Group(); [[0, 0, 1.3], [1.2, 0.1, 1], [-1.2, 0.05, 0.9], [0.4, 0.6, 0.9]].forEach(([x, y, r]) => n.add(pieza(G.esferaB, M('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.45 }), [x, y, 0], [r, r * 0.75, r * 0.8], 0)));
    const z = -6 - (k % 4) * 5; n.position.set(-20 + (k * 53 % 40), k * 6 - 4, z); n.userData = { v: 0.2 + (k % 5) * 0.08, z }; scene.add(n); nubes.push(n);
  }

  /* ── Objetos-plataforma en 3D; su borde superior está en y = 0 ── */
  function modelo(p) {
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

  let mallas = [];
  /* Objetos que caen: saco de impuestos, caja de deuda o ancla de precios, con un rayo rojo de aviso */
  const grupoCaidas = new THREE.Group(); scene.add(grupoCaidas); const mallasCaida = new Map();
  const matAviso = new THREE.MeshBasicMaterial({ color: '#ff3b30', transparent: true, opacity: 0.25, depthWrite: false });
  function mallaCaida(tipo) {
    const g = new THREE.Group(), cuerpo = new THREE.Group(); g.add(cuerpo);
    if (tipo === 0) { cuerpo.add(pieza(G.esfera, M('#b8875a'), [0, 0, 0], [0.42, 0.38, 0.42])); cuerpo.add(pieza(G.cil, M('#7a5232'), [0, 0.38, 0], [0.12, 0.12, 0.12], 0.03)); cuerpo.add(pieza(G.caja, M('#3a2a1a'), [0, 0, 0.4], [0.24, 0.05, 0.02], 0)); }
    else if (tipo === 1) { cuerpo.add(pieza(G.caja, M('#d9534f'), [0, 0, 0], [0.7, 0.6, 0.6])); cuerpo.add(pieza(G.caja, M('#ffffff'), [0, 0, 0.31], [0.4, 0.08, 0.01], 0)); }
    else { cuerpo.add(pieza(G.cil, M('#6b7a8f'), [0, 0, 0], [0.1, 0.7, 0.1], 0.03)); cuerpo.add(pieza(G.caja, M('#6b7a8f'), [0, -0.3, 0], [0.7, 0.12, 0.12], 0.03)); cuerpo.add(pieza(G.esfera, M('#6b7a8f'), [0, 0.38, 0], [0.14], 0.03)); }
    const rayo = new THREE.Mesh(G.caja, matAviso); rayo.scale.set(0.9, 26, 0.05); g.add(rayo); g.userData = { cuerpo, rayo };
    grupoCaidas.add(g); return g;
  }
  /* Escenas de fondo de cada etapa (sin contorno, para que pesen poco) */
  const anim = [];   /* partes que se mueven: aspas, humo, llamas */
  const B = (geo, c, pos, esc, extra) => pieza(geo, M(c, extra), pos, esc, 0);
  function escenaEtapa(et) {
    const g = new THREE.Group();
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
  function construir(plats, etapaDe) {
    mallas.forEach(m => scene.remove(m));
    mallas = plats.map(p => { const m = modelo(p); m.position.set(p.x, p.y, 0); scene.add(m); return m; });
    /* Dos islas por etapa, a la altura de esa etapa, a ambos lados de la torre */
    islasEtapa.clear(); anim.length = 0;
    if (!etapaDe) return;
    const rangos = {}, rx = {}; plats.forEach((p, i) => { const e = etapaDe(i); (rangos[e] = rangos[e] || []).push(p.y); (rx[e] = rx[e] || []).push(p.x); });
    Object.entries(rangos).forEach(([e, ys]) => { e = +e; const y0 = Math.min(...ys), y1 = Math.max(...ys);
      [-1, 1].forEach((lado, k) => { const isla = new THREE.Group(), r = 3.2;
        const roca = B(G.cono, '#8a6a4a', [0, -r * 0.55, 0], [r, r * 1.2, r * 0.8]); roca.rotation.x = Math.PI; isla.add(roca);
        isla.add(B(G.cil, et_suelo(e), [0, -0.1, 0], [r, 0.3, r * 0.8]));
        const esc = escenaEtapa(e); esc.position.y = 0.05; isla.add(esc);
        const xs = rx[e], x0 = Math.min(...xs), x1 = Math.max(...xs);
        isla.position.set(x0 + (x1 - x0) * (0.25 + k * 0.5), y0 + (y1 - y0) * (0.3 + k * 0.4) + lado * 7, -34 - (e % 3) * 5 - k * 4); isla.rotation.y = -0.25 + k * 0.5;
        isla.userData = { f: e * 2 + k, y: isla.position.y }; islasEtapa.add(isla); }); });
    fondo.visible = false;
  }
  const et_suelo = e => ['#7bc74d', '#a8c860', '#8a9a7a', '#9ad06a', '#7bc7a0', '#6a8ac8', '#8a7ac8', '#5fc77a'][e] || '#7bc74d';

  /* ── Escalador «Chispa»: bolita redonda propia, con ojos grandes, gorra con linterna, bracitos y zapatos ── */
  const yo = new THREE.Group(), cuerpo = new THREE.Group(); yo.add(cuerpo); scene.add(yo); yo.scale.setScalar(1.3);
  const mChaqueta = new THREE.MeshToonMaterial({ color: '#ff8a3d', gradientMap: rampa }), mCasco = new THREE.MeshToonMaterial({ color: '#2f7de1', gradientMap: rampa });
  const R = 0.42, cabeza = new THREE.Group(); cabeza.position.y = 0.55; cuerpo.add(cabeza);
  cabeza.add(pieza(G.esfera, mChaqueta, [0, 0, 0], [R, R * 0.96, R], 0.05));                 /* cuerpo redondo */
  cabeza.add(pieza(G.esfera, M('#fff1d6'), [0, -0.2, 0.15], [0.26, 0.19, 0.26], 0));          /* barriga clara */
  cabeza.add(pieza(G.esfera, mCasco, [0, 0.3, -0.06], [0.37, 0.19, 0.37], 0.04));               /* gorra */
  cabeza.add(pieza(G.caja, mCasco, [0, 0.3, 0.27], [0.34, 0.045, 0.2], 0.03));                  /* visera */
  const linterna = pieza(G.cil, M('#fff59a', { emissive: '#ffe55a', emissiveIntensity: 1 }), [0, 0.42, 0.2], [0.06, 0.05, 0.06], 0.02); linterna.rotation.x = Math.PI / 2.4; cabeza.add(linterna);
  const hl = halo('#fff59a', 0.5); hl.position.set(0, 0.43, 0.27); cabeza.add(hl);
  /* Ojos grandes: blanco, pupila y brillo; el grupo se aplasta para parpadear */
  const ojos = [-1, 1].map(s => { const o = new THREE.Group(); o.position.set(s * 0.15, 0.08, 0.34); cabeza.add(o);
    o.add(pieza(G.esfera, M('#ffffff'), [0, 0, 0], [0.15, 0.18, 0.1], 0.03));
    o.add(pieza(G.esfera, M('#23243a'), [s * -0.015, -0.015, 0.075], [0.07, 0.09, 0.035], 0));
    o.add(pieza(G.esferaB, M('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.6 }), [0.025, 0.04, 0.105], [0.025, 0.025, 0.012], 0)); return o; });
  [-1, 1].forEach(s => cabeza.add(pieza(G.esferaB, M('#ff8aa8'), [s * 0.26, -0.07, 0.31], [0.055, 0.035, 0.02], 0)));   /* mejillas */
  const sonrisa = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.018, 6, 18, Math.PI), M('#23243a')); sonrisa.position.set(0, -0.11, 0.41); sonrisa.rotation.z = Math.PI; cabeza.add(sonrisa);
  const boca = new THREE.Mesh(G.esferaB, M('#7a2a3a')); boca.scale.set(0.045, 0.05, 0.02); boca.position.set(0, -0.12, 0.41); cabeza.add(boca);
  let caraT = 0, caraTipo = '', parpadeo = 3;
  /* Piernas cortitas con zapatos y bracitos con guantes; giran en la cadera y el hombro */
  const piernas = [-1, 1].map(s => { const cad = new THREE.Group(); cad.position.set(s * 0.15, 0.2, 0); yo.add(cad);
    cad.add(pieza(G.capsula, M('#2f3a5c'), [0, -0.05, 0], [0.055, 0.04, 0.055], 0.03));
    cad.add(pieza(G.esfera, M('#ff4d5a'), [0, -0.15, 0.05], [0.11, 0.07, 0.15], 0.03)); return cad; });
  const brazos = [-1, 1].map(s => { const hom = new THREE.Group(); hom.position.set(s * 0.38, 0.55, 0); cuerpo.add(hom);
    hom.add(pieza(G.capsula, mChaqueta, [0, -0.09, 0], [0.05, 0.05, 0.05], 0.03));
    hom.add(pieza(G.esfera, M('#ffffff'), [0, -0.19, 0], [0.065, 0.065, 0.065], 0.025)); return hom; });
  /* Rasgos de cada personaje (ver personajes.js): uno visible a la vez */
  const rasgos = {};
  const mRasgo = M('#ffffff'), mOscuro = M('#23243a');
  rasgos.chanchito = new THREE.Group();
  rasgos.chanchito.add(pieza(G.cil, M('#ff7f9e'), [0, -0.04, 0.42], [0.13, 0.06, 0.13], 0.03)); rasgos.chanchito.children[0].rotation.x = Math.PI / 2;
  [-1, 1].forEach(sx => { rasgos.chanchito.add(pieza(G.esferaB, mOscuro, [sx * 0.045, -0.04, 0.455], [0.025, 0.03, 0.01], 0)); rasgos.chanchito.add(pieza(G.cono, M('#ff7f9e'), [sx * 0.3, 0.33, 0.02], [0.09, 0.13, 0.06], 0.02)); });
  rasgos.orejas = new THREE.Group(); [-1, 1].forEach(sx => { const o = pieza(G.capsula, M('#fff4c2'), [sx * 0.14, 0.55, -0.08], [0.07, 0.2, 0.05], 0.03); o.rotation.z = -sx * 0.2; rasgos.orejas.add(o); });
  rasgos.rayo = new THREE.Group(); const mRayo = M('#ffd23f', { emissive: '#ffb000', emissiveIntensity: 0.5 });
  [[0.03, -0.1, -0.5], [-0.02, -0.22, 0.5], [0.03, -0.33, -0.5]].forEach(([x, y, rz]) => { const b = pieza(G.caja, mRayo, [x, y, 0.4], [0.05, 0.14, 0.02], 0.02); b.rotation.z = rz; rasgos.rayo.add(b); });
  rasgos.aletas = new THREE.Group(); [-1, 1].forEach(sx => { const a = pieza(G.esfera, mRasgo, [sx * 0.46, 0, -0.05], [0.22, 0.07, 0.16], 0.03); a.rotation.z = sx * 0.4; rasgos.aletas.add(a); });
  rasgos.antena = new THREE.Group(); rasgos.antena.add(pieza(G.cil, mOscuro, [0, 0.56, -0.05], [0.015, 0.2, 0.015], 0), pieza(G.esfera, M('#e8434f', { emissive: '#e8434f', emissiveIntensity: 0.4 }), [0, 0.68, -0.05], [0.07, 0.07, 0.07], 0.02));
  rasgos.armadura = new THREE.Group(); const mMetal = M('#c9d0dc');
  rasgos.armadura.add(pieza(new THREE.TorusGeometry(0.4, 0.06, 8, 24), mMetal, [0, -0.12, 0], [1, 1, 1], 0.03)); rasgos.armadura.children[0].rotation.x = Math.PI / 2;
  [-1, 1].forEach(sx => rasgos.armadura.add(pieza(G.esfera, mMetal, [sx * 0.36, 0.06, 0], [0.14, 0.1, 0.14], 0.03)));
  rasgos.goggles = new THREE.Group(); const mBorde = M('#e8a33d');
  [-1, 1].forEach(sx => { const g = pieza(G.cil, mBorde, [sx * 0.12, 0.25, 0.3], [0.09, 0.04, 0.09], 0.02); g.rotation.x = Math.PI / 2.6; rasgos.goggles.add(g); rasgos.goggles.add(pieza(G.esferaB, M('#7fd3f7', { emissive: '#7fd3f7', emissiveIntensity: 0.3 }), [sx * 0.12, 0.26, 0.33], [0.065, 0.05, 0.02], 0)); });
  rasgos.cola = new THREE.Group(); const cola = pieza(new THREE.TorusGeometry(0.14, 0.045, 8, 18, Math.PI * 1.5), M('#ff6fae'), [0, -0.15, -0.42], [1, 1, 1], 0.03); cola.rotation.y = Math.PI / 2; rasgos.cola.add(cola);
  Object.values(rasgos).forEach(g => { g.visible = false; cabeza.add(g); });
  /* Resortes bajo los zapatos (Rebote) */
  const resortes = piernas.map(cad => { const g = new THREE.Group(); for (let k = 0; k < 3; k++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 6, 14), M('#9aa3b5')); t.rotation.x = Math.PI / 2; t.position.set(0, -0.24 - k * 0.05, 0.03); g.add(t); } g.visible = false; cad.add(g); return g; });
  const personajeVisual = def => {
    mChaqueta.color.set(def.color); mCasco.color.set(def.gorra);
    cabeza.scale.set(def.forma[0], def.forma[1], def.forma[2]);
    Object.entries(rasgos).forEach(([k, g]) => { g.visible = k === def.rasgo; });
    resortes.forEach(g => { g.visible = def.rasgo === 'resortes'; });
  };
  /* Accesorios que se desbloquean con los metros escalados en el año */
  const acc = {};
  acc.gafas = new THREE.Group(); [-1, 1].forEach(sx => acc.gafas.add(pieza(G.esferaB, M('#1b1d2e'), [sx * 0.15, 0.08, 0.42], [0.12, 0.1, 0.03], 0.02)));
  acc.gafas.add(pieza(G.caja, M('#1b1d2e'), [0, 0.1, 0.43], [0.12, 0.025, 0.02], 0)); cabeza.add(acc.gafas);
  acc.bufanda = new THREE.Group(); acc.bufanda.add(pieza(new THREE.TorusGeometry(0.3, 0.075, 8, 24), M('#e8434f'), [0, -0.3, 0], [1, 1, 1], 0.03));
  acc.bufanda.children[0].rotation.x = Math.PI / 2; acc.bufanda.add(pieza(G.caja, M('#e8434f'), [0.18, -0.46, 0.25], [0.1, 0.25, 0.04], 0.03)); cabeza.add(acc.bufanda);
  acc.copa = new THREE.Group(); acc.copa.add(pieza(G.cil, M('#23243a'), [0, 0.6, -0.04], [0.2, 0.36, 0.2], 0.03), pieza(G.cil, M('#23243a'), [0, 0.43, -0.04], [0.32, 0.04, 0.32], 0.03), pieza(G.cil, M('#e8434f'), [0, 0.5, -0.04], [0.205, 0.06, 0.205], 0)); cabeza.add(acc.copa);
  acc.capa = new THREE.Group(); acc.capa.add(pieza(G.caja, M('#7b3fe4'), [0, 0.35, -0.38], [0.62, 0.7, 0.04], 0.03)); acc.capa.children[0].rotation.x = 0.25; cuerpo.add(acc.capa);
  acc.corona = new THREE.Group(); const mOro = M('#ffd23f', { emissive: '#ffb000', emissiveIntensity: 0.4 });
  acc.corona.add(pieza(G.cil, mOro, [0, 0.47, -0.04], [0.26, 0.08, 0.26], 0.03)); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; acc.corona.add(pieza(G.cono, mOro, [Math.sin(a) * 0.22, 0.57, Math.cos(a) * 0.22 - 0.04], [0.06, 0.12, 0.06], 0.02)); }
  cabeza.add(acc.corona);
  const accesorio = id => { Object.entries(acc).forEach(([k, g]) => { g.visible = k === id; }); if (id === 'copa' || id === 'corona') { linterna.visible = hl.visible = true; } };
  accesorio(null);
  /* Superpoderes: alas, burbuja de escudo, imán y zapatos de súper salto */
  const alas = [-1, 1].map(sx => { const g = new THREE.Group(); g.position.set(sx * 0.3, 0.75, -0.3); g.add(pieza(G.esfera, M('#ffffff', { emissive: '#cfe8ff', emissiveIntensity: 0.5 }), [sx * 0.32, 0.12, 0], [0.38, 0.16, 0.05], 0.03)); g.visible = false; yo.add(g); return g; });
  const burbuja = new THREE.Mesh(new THREE.SphereGeometry(0.95, 24, 16), new THREE.MeshBasicMaterial({ color: '#3fc8ff', transparent: true, opacity: 0.38, depthWrite: false })); burbuja.position.y = 0.55; burbuja.visible = false; yo.add(burbuja);
  const iman = new THREE.Group(); iman.add(pieza(new THREE.TorusGeometry(0.16, 0.06, 8, 18, Math.PI), M('#e8434f'), [0, 0, 0], [1, 1, 1], 0.03)); iman.children[0].rotation.z = Math.PI;
  [-1, 1].forEach(sx => iman.add(pieza(G.caja, M('#d9dce6'), [sx * 0.16, 0.05, 0], [0.12, 0.1, 0.12], 0.02))); iman.position.set(0, 1.45, 0); iman.visible = false; yo.add(iman);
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
  function chispear(x, y, color, n, f = 1) { for (let k = 0; k < n; k++) { const a = Math.random() * Math.PI * 2; particula(x, y, 0.3, color, { vx: Math.cos(a) * 2.6 * f, vy: Math.sin(a) * 2.6 * f + 1.5, vz: (Math.random() - 0.5) * 2, tam: 0.06 + Math.random() * 0.04 }); } }
  function polvo(x, y, fuerza = 1) { for (let k = 0; k < 10 * fuerza; k++) { const s = k % 2 ? 1 : -1; particula(x + s * Math.random() * 0.2, y + 0.05, 0.2 + Math.random() * 0.3, '#ffffff', { vx: s * (1 + Math.random() * 2) * fuerza, vy: Math.random() * 0.8, vida: 0.5, tam: 0.1, grav: 0, crece: 0.25 }); } }
  function confeti(x, y, n = 60) { const cs = ['#ff4d5a', '#ffd23f', '#4fd1a5', '#5fb8ff', '#b58cff', '#ff9ab8']; for (let k = 0; k < n; k++) particula(x, y, 0.4, cs[k % 6], { vx: (Math.random() - 0.5) * 7, vy: 4 + Math.random() * 5, vz: (Math.random() - 0.5) * 4, vida: 1.8, tam: 0.12, grav: 7, caja: true }); }
  const anillos = [];
  function anillo(x, y, color = '#7fe0ff') { const m = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.06, 6, 28), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 })); m.position.set(x, y, 0.2); m.rotation.x = Math.PI / 2; m.userData.t = 0; scene.add(m); anillos.push(m); }

  /* Líneas de velocidad al caer rápido */
  const lineas = new THREE.Group(); scene.add(lineas);
  for (let k = 0; k < 18; k++) { const l = new THREE.Mesh(G.caja, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0 })); l.scale.set(0.03, 1.4, 0.03); l.userData = { x: (Math.random() - 0.5) * 14, y: (Math.random() - 0.5) * 10, z: Math.random() * 3 }; lineas.add(l); }

  /* Textos flotantes en HTML que siguen un punto 3D */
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
    estrellas.material.opacity += ((et >= 5 ? (et - 4) * 0.3 : 0) - estrellas.material.opacity) * Math.min(1, dt);
    fondo.position.y = cam.y * 0.8; fondo.children.forEach(i => { i.position.y += Math.sin(t / 1500 + i.userData.f) * 0.004; });
    halos.forEach(h => { if (h.parent && h.parent.visible !== false) h.scale.setScalar(h.userData.tam * (1 + Math.sin(t / 260 + h.userData.f) * 0.15 * h.userData.latido)); });
    islasEtapa.children.forEach(i => { i.visible = Math.abs(i.position.y - cam.y) < 45 && Math.abs(i.position.x - cam.x) < 70; i.position.y = i.userData.y + Math.sin(t / 1800 + i.userData.f) * 0.3; });
    anim.forEach(a => { if (a.tipo === 'gira') a.o.rotation.z += dt * a.v; else if (a.tipo === 'humo') { const k = (t / 2500 + a.f) % 1; a.o.position.y = a.base + k * 1.8; a.o.scale.setScalar(0.25 + k * 0.4); }
      else if (a.tipo === 'parpadea') a.o.visible = Math.sin(t / 300) > 0; else if (a.tipo === 'llama') a.o.scale.y = 0.6 + Math.sin(t / 50) * 0.15; });
    nubes.forEach(n => { n.position.x += n.userData.v * dt; if (n.position.x > cam.x + 30) n.position.x -= 60; if (n.position.x < cam.x - 30) n.position.x += 60; if (n.position.y < cam.y - 25) n.position.y += 50; if (n.position.y > cam.y + 25) n.position.y -= 50; });

    /* Plataformas */
    (e.plats || []).forEach((p, i) => { const m = mallas[i]; if (!m) return;
      const py = (p.yAhora ?? p.y) - (p.caidaY || 0); m.visible = !p.oculta && Math.abs(py - cam.y) < 22;
      if (!m.visible) return;
      m.position.set(p.xAhora ?? p.x, py, 0);
      m.rotation.z = p.temblor ? Math.sin(t / 22) * 0.05 : (p.cae ? p.caidaY * 0.08 : 0);
      if (p.tipo === 'fragil') { const rojo = p.temblor || p.cae ? 0.35 + Math.abs(Math.sin(t / 70)) * 0.5 : 0;
        if (m.userData.rojo !== rojo) { m.userData.rojo = rojo; m.traverse(o => { if (o.isMesh && o.material !== TINTA && o.material.emissive) { o.material.emissive.set('#ff2a1a'); o.material.emissiveIntensity = rojo; } }); } }
      m.position.y += Math.sin(t / 900 + i) * 0.04;   /* flotan un poquito */
      if (m.userData.bandera) m.userData.bandera.rotation.y = Math.sin(t / 250 + i) * 0.35;
      if (m.userData.muelle) m.userData.muelle.scale.y = 0.6 * (1 - (p.rebote || 0) * 0.6);
      if (m.userData.farol) m.userData.farol.rotation.z = Math.sin(t / 700 + i) * 0.2;
    });

    /* Objetos que caen */
    const vivos = new Set();
    (e.caidas || []).forEach(o => { vivos.add(o.id); let g = mallasCaida.get(o.id); if (!g) { g = mallaCaida(o.tipo); mallasCaida.set(o.id, g); }
      g.position.set(o.x, o.y, 0.1); g.userData.cuerpo.rotation.z = o.aviso > 0 ? 0 : t / 180;
      g.userData.rayo.visible = false; g.userData.rayo.position.y = -13; g.userData.cuerpo.visible = o.aviso <= 0; matAviso.opacity = 0.18 + Math.abs(Math.sin(t / 90)) * 0.25; });
    mallasCaida.forEach((g, id) => { if (!vivos.has(id)) { grupoCaidas.remove(g); mallasCaida.delete(id); } });

    /* Escalador: estirar y aplastar, carrera, brazos, mirada */
    yo.position.set(s.x, s.y, 0.15);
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
    ojos.forEach(o => { o.scale.y = cerrado || feliz ? 0.18 : 1; });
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
      if (!m) { m = new THREE.Group(); m.add(pieza(G.octa, matOrbe, [0, 0, 0], [0.2, 0.3, 0.2], 0.04)); const h = halo('#ffd84a', 1.2, 1); m.add(h); scene.add(m); orbes.set(o, m); }
      m.visible = !o.tomado && Math.abs(o.y - cam.y) < 22; if (!m.visible) return;
      m.position.set(o.x, o.y + Math.sin(t / 300 + o.x) * 0.12, 0.1); m.children[0].rotation.y = t / 300; });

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
    ponerOtros(e.otros, t);
    renderer.render(scene, camera);
  }
  return { personaje: personajeVisual, accesorio, poder, zoom: () => { zoom = (zoom + 1) % 3; localStorage.setItem('cc_zoom', zoom); return ['CERCA', 'NORMAL', 'LEJOS'][zoom]; }, colores: (ch, ca) => { mChaqueta.color.set(ch); mCasco.color.set(ca); }, cara: (tipo, seg = 1.5) => { caraTipo = tipo; caraT = seg; }, construir, render, chispear, polvo, confeti, anillo, texto, aPantalla, sacudir: f => { sacudida = Math.max(sacudida, f); }, quitarTextos: () => capa.remove() };
}
