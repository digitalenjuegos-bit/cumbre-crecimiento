/* La Recesión: la niebla con cara que persigue al escalador. Personaje propio, armado con las mismas formas de
   caricatura del juego. Sale en la portada, asoma en la partida cuando la niebla está cerca y actúa en la apertura de la sala.
   Origen en la base del cuerpo; mide unos 4 m de ancho y 3,4 m de alto con escala 1. */
import * as THREE from 'three';
import { G, pieza, toon } from './modelos3d.js';

export function crearRecesion() {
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
