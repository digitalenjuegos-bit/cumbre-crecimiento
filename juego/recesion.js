/* La Recesión: la niebla con cara que persigue al escalador. Personaje propio, armado con las mismas formas de
   caricatura del juego. Sale en la portada, asoma en la partida cuando la niebla está cerca y actúa en la apertura de la sala.
   Origen en la base del cuerpo; mide unos 4 m de ancho y 3,4 m de alto con escala 1. */
import * as THREE from 'three';
import { G, pieza, toon, lote, modelo3d } from './modelos3d.js';

/* Se modela en Blender (modelos/recesion.py → modelos/recesion.glb). Si el archivo no carga, queda la figura simple de abajo. */
export function crearRecesion() {
  const g = new THREE.Group(); let fig = null;
  lote('recesion').then(ok => { fig = ok ? figura() : simple(); g.add(fig.g); });
  return { g, animar: (...a) => fig && fig.animar(...a), boca: v => fig && fig.boca ? fig.boca(v) : v.set(0, 1.1, 1.5).applyMatrix4(g.matrixWorld) };
}

const NADA = { carga: 0, sopla: 0, rayo: 0, lanza: 0, lado: 0 };
function figura() {
  /* Humo: la superficie ondula despacio; el contorno sigue la misma onda */
  const uT = { value: 0 }, onda = 'float hF = clamp(1.25 - position.z * 0.75, 0.12, 1.0); float hO = (sin(position.y * 2.6 - hT * 2.1 + position.x * 1.9) * 0.05 + sin(position.x * 4.3 + hT * 1.5 + position.z * 3.0) * 0.022) * hF;';
  const humo = toon('#ffffff', { vertexColors: true, emissive: '#2a1748', emissiveIntensity: 0.3 }), previo = humo.onBeforeCompile;
  const conOnda = (s, grosor) => { s.uniforms.hT = uT; s.vertexShader = 'uniform float hT;\n' + s.vertexShader.replace('#include <begin_vertex>', onda + ' vec3 transformed = position + normal * (hO + ' + grosor.toFixed(3) + ');'); };
  humo.onBeforeCompile = s => { previo(s); conOnda(s, 0); }; humo.customProgramCacheKey = () => 'humo';
  const tinta = new THREE.MeshBasicMaterial({ color: '#1d1433', side: THREE.BackSide }); tinta.userData.tinta = true; tinta.onBeforeCompile = s => conOnda(s, 0.055); tinta.customProgramCacheKey = () => 'humoTinta';
  const quieto = toon('#ffffff', { vertexColors: true, emissive: '#2a1748', emissiveIntensity: 0.3 });
  const de = (n, borde = 0.045) => modelo3d(n, { mats: { fijo: quieto }, borde }), deHumo = n => { const m = modelo3d(n, { mats: { fijo: humo, liso: humo }, borde: 0.05 }); m.children.forEach(o => { if (o.material.userData.tinta) o.material = tinta; }); return m; };
  const g = new THREE.Group(), torso = new THREE.Group(), cara = new THREE.Group(); g.add(torso);
  const cuerpo = deHumo('recCuerpo'), copete = deHumo('recCopete'); copete.position.set(0, 3.12, -0.35); torso.add(cuerpo, copete, cara);
  const volutas = [0, 1, 2, 3, 4].map(k => { const v = deHumo('recVoluta'); v.userData.k = k; g.add(v); return v; });
  const ojos = [-1, 1].map(l => { const o = new THREE.Group(), globo = de('recOjo', 0), pupila = de('recPupila', 0), ceja = de('recCeja', 0.035); pupila.position.z = 0.15; ceja.position.set(0, 0.42, 0.16); ceja.scale.x = l; o.add(globo, pupila, ceja); o.position.set(l * 0.58, 1.86, 1.3); o.rotation.y = l * 0.22; cara.add(o); return { o, globo, pupila, ceja, l }; });
  const boca = de('recBoca', 0.02), soplo = de('recSoplo', 0.035), flecha = de('recFlecha', 0); boca.position.set(0, 1.08, 1.47); soplo.position.set(0, 1.12, 1.46); flecha.position.set(0, 2.66, 0.86); flecha.rotation.x = -0.5; cara.add(boca, soplo, flecha);
  const mejillas = [-1, 1].map(l => { const m = de('recMejilla', 0.035); m.position.set(l * 0.78, 1.14, 1.0); m.rotation.y = l * 0.35; cara.add(m); return m; });
  const manos = [-1, 1].map(l => { const m = new THREE.Group(), abierta = de('recMano'), dedo = de('recDedo'); m.add(abierta, dedo); m.scale.set(-l, 1, 1); torso.add(m); return { m, abierta, dedo, l }; });
  /* Chispa que crece en la punta del dedo antes del rayo */
  const chispa = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { T: uT, k: { value: 0 } }, vertexShader: 'varying vec2 q; void main(){ q = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 q; uniform float T, k; void main(){ float d = length(q), a = atan(q.y, q.x), p = .5 + .28 * sin(a * 5. + floor(T * 14.) * 2.4) + .14 * sin(a * 9. - floor(T * 14.) * 1.7); float n = smoothstep(.3, .12, d), r = smoothstep(p, p - .22, d); gl_FragColor = vec4(mix(vec3(1., .85, .25), vec3(1.), n), max(n, r * .85) * min(1., k * 3.)); }' })); chispa.renderOrder = 8; chispa.position.set(-0.15, 1.42, 0.1); manos[1].dedo.add(chispa);
  const s = { ...NADA }; let antes = 0; const va = (k, v, r, dt) => { s[k] += (v - s[k]) * Math.min(1, dt * r); };
  /* t en ms · mx,my = hacia dónde mira (−1…1) · furia 0…1 · gesto = { carga, sopla, rayo, lanza (0…1), lado (−1…1), izq = lanza con la otra mano } */
  function animar(t, mx = 0, my = 0, furia = 0, gesto = NADA) {
    const dt = Math.min(0.1, Math.max(0, (t - antes) / 1000)); antes = t; uT.value = (t / 1000) % 628.3; const q = { ...NADA, ...gesto };
    va('carga', q.carga, 9, dt); va('sopla', q.sopla, 12, dt); va('rayo', q.rayo ? 0.35 + q.rayo * 0.65 : 0, 8, dt); va('lanza', q.lanza, 22, dt); va('lado', q.lado, 6, dt);
    const { carga, sopla, rayo, lanza, lado } = s, aire = Math.sin(t / 620), infla = carga * 0.2 - sopla * 0.06, sop = Math.max(carga, sopla), tiem = carga > 0.6 || rayo > 0.7 ? Math.sin(t / 24) * 0.02 : 0;
    /* Respira; al cargar se infla y echa el cuerpo atrás, al soplar se vuelca hacia el escalador */
    torso.scale.set(1 + aire * 0.018 + infla, 1 - aire * 0.022 + infla * 0.55, 1 + infla * 0.8); torso.rotation.set(-carga * 0.12 - sopla * 0.26 + lanza * 0.14, lado * 0.6 * sop + mx * 0.08, (carga * 0.09 - sopla * 0.16) * lado); torso.position.x = tiem;
    copete.rotation.set(sopla * 0.35 - carga * 0.2, 0, Math.sin(t / 700 - 0.8) * 0.1 - mx * 0.06 + (carga - sopla * 1.6) * lado * 0.28); copete.scale.y = 1 + Math.sin(t / 430) * 0.05 + rayo * 0.16;
    volutas.forEach(v => { const k = v.userData.k, a = t / 2600 + k * 1.257; v.position.set(Math.cos(a) * 2.45, 0.25 + Math.sin(t / 800 + k * 2) * 0.16, Math.sin(a) * 1.1 + 0.2); v.scale.setScalar(0.8 + Math.sin(t / 640 + k) * 0.1); v.rotation.z = Math.sin(t / 900 + k) * 0.25; });
    cara.position.y = Math.sin(t / 700) * 0.04; cara.rotation.y = mx * 0.12;
    const pes = t % 4300 < 130 ? 0.1 : 1 - carga * 0.35 + rayo * 0.12 + lanza * 0.1;
    ojos.forEach(({ globo, pupila, ceja, l }) => { globo.scale.set(1, pes, 1); pupila.visible = pes > 0.3; pupila.position.x = mx * 0.15 - l * 0.02; pupila.position.y = my * 0.13 * pes; pupila.scale.set(1 - rayo * 0.3, pes, 1);
      ceja.position.y = 0.42 - furia * 0.05 + carga * 0.12 - rayo * 0.06 - (1 - Math.min(1, pes)) * 0.08; ceja.rotation.z = l * (0.12 + furia * 0.1 + rayo * 0.16 - sopla * 0.22) + (rayo > 0.1 && l < 0 ? 0.12 * rayo : 0); });
    /* Boca: furia ↔ labios en O; la risa al lanzar el rayo la abre del todo */
    boca.visible = sop < 0.45; soplo.visible = !boca.visible; boca.scale.set(1 - sop * 0.5 + lanza * 0.1, 0.68 + furia * 0.3 + rayo * 0.12 + lanza * 0.5 + Math.sin(t / 260) * 0.05 + (lanza > 0.2 ? Math.sin(t / 45) * 0.08 : 0), 1);
    soplo.scale.set(0.62 + sopla * 0.55 + tiem, 0.62 + sopla * 0.55 - tiem, 1 + sopla * 0.5);
    mejillas.forEach((m, k) => { const e = 0.5 + Math.min(1, carga * 1.1) * 0.62 + sopla * (0.12 + Math.sin(t / 60 + k) * 0.03); m.scale.setScalar(e); m.visible = sop > 0.04; });
    manos.forEach(({ m, abierta, dedo, l }, k) => { const j = k === (q.izq ? 0 : 1) ? 1 : 0; if (j && chispa.parent !== dedo) dedo.add(chispa); const alza = rayo * j, baja = lanza * j; abierta.visible = !(j && (rayo > 0.12 || lanza > 0.12)); dedo.visible = !abierta.visible;
      m.position.set(l * (2.08 - furia * 0.1 + sop * 0.35) + mx * furia * 0.3, 1.5 + furia * 0.55 + Math.sin(t / 430 + k * 2) * 0.13 + alza * (1.15 + 0.25 * rayo) - sop * 0.95 - baja * 1.5, 0.75 - sop * 0.45 + baja * 0.9);
      m.rotation.set(baja * 0.9 - sop * 0.3, 0, -l * (0.22 + Math.sin(t / 380 + k) * 0.14 - sop * 0.5) + alza * 0.12); });
    chispa.material.uniforms.k.value = rayo * (1 - lanza); chispa.scale.setScalar(0.35 + rayo * 1.05); chispa.visible = rayo > 0.05;
  }
  return { g, animar, boca: v => soplo.getWorldPosition(v) };
}

/* Figura de respaldo, armada con formas simples */
function simple() {
  const g = new THREE.Group(), cara = new THREE.Group(), bolas = [];
  const mats = ['#8a74b8', '#75609f', '#a08bcb', '#5f4c88'].map(c => toon(c, { emissive: '#2a1748', emissiveIntensity: 0.35 }));
  const bola = (x, y, z, r, k, f = 1) => { const b = pieza(G.esfera, mats[k], [x, y, z], [r, r * 0.92, r * f], 0.07); b.userData = { x, y, r, f: bolas.length * 1.3 }; bolas.push(b); g.add(b); return b; };
  /* Cuerpo de humo: ancho abajo, con copete revuelto */
  bola(0, 1.5, 0, 1.45, 0); bola(-1.25, 1.0, -0.2, 1.0, 1); bola(1.25, 1.0, -0.2, 1.0, 1); bola(-0.75, 2.45, -0.3, 0.8, 2); bola(0.7, 2.5, -0.3, 0.85, 2);
  bola(0.05, 2.95, -0.35, 0.65, 0); bola(-2.0, 0.45, 0, 0.75, 3); bola(2.0, 0.45, 0, 0.75, 3); bola(-0.8, 0.35, 0.45, 0.85, 3); bola(0.8, 0.35, 0.45, 0.85, 3);
  /* Manos que se estiran hacia el escalador */
  const manos = [-1, 1].map(l => { const m = new THREE.Group(); m.add(pieza(G.esfera, mats[2], [0, 0, 0], [0.42, 0.42, 0.42], 0.07)); for (let k = 0; k < 3; k++) m.add(pieza(G.esferaB, mats[2], [(k - 1) * 0.3, 0.4 - Math.abs(k - 1) * 0.08, 0.05], [0.16, 0.24, 0.16], 0.06)); m.position.set(l * 2.0, 1.75, 0.7); g.add(m); return m; });
  /* Cara: ojos encendidos, cejas de enojo y boca con dientes */
  const luz = new THREE.MeshBasicMaterial({ color: '#ffe66b' }), negro = new THREE.MeshBasicMaterial({ color: '#1c1030' }), blanco = new THREE.MeshBasicMaterial({ color: '#fff6e8' }), rojo = new THREE.MeshBasicMaterial({ color: '#ff3b4e' });
  const ojos = [-1, 1].map(l => { const o = new THREE.Group(); o.add(pieza(G.esfera, luz, [0, 0, 0], [0.36, 0.42, 0.14], 0.06)); const p = new THREE.Mesh(G.esferaB, negro); p.scale.set(0.12, 0.2, 0.06); p.position.z = 0.14; o.add(p); o.userData.p = p;
    const ceja = pieza(G.caja, mats[3], [0, 0.36, 0.12], [0.86, 0.26, 0.2], 0.05); ceja.rotation.z = l * 0.42; o.add(ceja); o.position.set(l * 0.56, 1.85, 1.3); cara.add(o); return o; });
  const boca = new THREE.Group(), hueco = pieza(G.esfera, negro, [0, 0, 0], [0.72, 0.34, 0.1], 0.05); boca.add(hueco);
  for (let k = 0; k < 5; k++) { const d = new THREE.Mesh(G.cono, blanco), x = (k - 2) * 0.24; d.scale.set(0.1, 0.22, 0.05); d.position.set(x, 0.2 - x * x * 0.18, 0.1); d.rotation.x = Math.PI; boca.add(d); }
  boca.position.set(0, 1.02, 1.42); cara.add(boca);
  /* En la frente, una línea de gráfico que cae */
  const pts = [[-0.42, 0.24], [-0.18, 0.02], [0.02, 0.13], [0.36, -0.22]], flecha = new THREE.Group();
  for (let k = 0; k < 3; k++) { const [a, b] = [pts[k], pts[k + 1]], t = new THREE.Mesh(G.caja, rojo); t.scale.set(Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.05, 0.085, 0.05); t.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0); t.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]); flecha.add(t); }
  const punta = new THREE.Mesh(G.cono, rojo); punta.scale.set(0.13, 0.24, 0.05); punta.position.set(0.42, -0.28, 0); punta.rotation.z = -2.36; flecha.add(punta); flecha.position.set(0, 2.78, 0.62); flecha.rotation.x = -0.35; cara.add(flecha); g.add(cara);
  /* t en ms; mx,my = hacia dónde mira (−1…1); furia 0…1 abre la boca y estira las manos */
  function animar(t, mx = 0, my = 0, furia = 0) {
    bolas.forEach(b => { const u = b.userData, s = 1 + Math.sin(t / 620 + u.f) * 0.045; b.scale.set(u.r * s, u.r * 0.92 * s, b.scale.z); b.position.x = u.x + Math.sin(t / 900 + u.f * 2) * 0.06; b.position.y = u.y + Math.cos(t / 780 + u.f) * 0.05; });
    ojos.forEach(o => { o.userData.p.position.x = mx * 0.17; o.userData.p.position.y = my * 0.16; const c = t % 4300 < 130 ? 0.12 : 1; o.children[0].scale.y = 0.42 * c; o.userData.p.visible = c === 1; });
    boca.scale.set(1, 0.7 + furia * 0.75 + Math.sin(t / 260) * 0.08, 1); cara.position.y = Math.sin(t / 700) * 0.05; cara.rotation.y = mx * 0.18;
    manos.forEach((m, k) => { const l = k ? 1 : -1; m.position.y = 1.55 + furia * 0.75 + Math.sin(t / 430 + k * 2) * 0.16; m.position.x = l * (2.05 - furia * 0.15) + mx * furia * 0.5; m.rotation.z = -l * (0.25 + Math.sin(t / 380 + k) * 0.18); });
  }
  return { g, animar };
}
