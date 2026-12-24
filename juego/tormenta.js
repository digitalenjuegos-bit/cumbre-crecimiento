/* La noche de tormenta de la portada. Nubarrones, rayos y lluvia se modelaron y animaron en Blender
   (modelos/tormenta.py → modelos/tormenta.glb, bucle de 8 s); aquí solo se colocan y se reproducen.
   Si el archivo no carga, la portada queda sin tormenta y todo lo demás sigue igual. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toon, tinta } from './modelos3d.js';

const ALTO = 7;   /* cada cuánto se repite el dibujo de la lluvia */
export function crearTormenta(alCaerRayo) {
  const g = new THREE.Group(), calma = matchMedia('(prefers-reduced-motion: reduce)').matches; g.visible = false;
  let mez = null, rayos = [], lluvias = [], luz = 0;
  new GLTFLoader().load(new URL('./modelos/tormenta.glb', import.meta.url).href, gl => {
    const nube = toon('#ffffff', { vertexColors: true, emissive: '#b9a6ff', emissiveIntensity: 0 }), rayo = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), gota = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.6, depthWrite: false });
    [...gl.scene.children].forEach(o => { o.frustumCulled = false;
      if (o.name.startsWith('nube')) { o.material = nube; const b = new THREE.Mesh(o.geometry, tinta(0.045)); b.frustumCulled = false; b.morphTargetInfluences = o.morphTargetInfluences; o.add(b); }
      else if (o.name.startsWith('rayo')) { o.material = rayo; o.userData.on = false; rayos.push(o); }
      else { o.material = gota; o.renderOrder = 7; lluvias.push(o); } });
    g.add(gl.scene); g.userData.nube = nube; mez = new THREE.AnimationMixer(gl.scene); gl.animations.forEach(a => mez.clipAction(a).play());
  }, undefined, () => {});
  return { g,
    /* Devuelve cuánto alumbra el relámpago ahora mismo (0 a 1) */
    animar(dt, delante) {
      if (!mez) return 0; g.visible = true; mez.update(dt); let f = 0;
      rayos.forEach(r => { const on = r.scale.y > 0.05; r.visible = on && !calma; if (on) f = Math.max(f, Math.min(1, r.scale.x)); if (on && !r.userData.on) alCaerRayo?.(); r.userData.on = on; });
      lluvias.forEach((l, k) => { const n = Math.floor(-l.position.y / ALTO); const d = (n - 2) * ALTO; l.position.y += d; l.position.x += 0.16 * d; l.position.z = k ? delante : 0.8; });
      luz += ((calma ? 0 : f) - luz) * Math.min(1, dt * (f > luz ? 40 : 7)); g.userData.nube.emissiveIntensity = luz * 0.55; return luz; },
    quitar() { g.removeFromParent(); g.traverse(o => o.geometry?.dispose()); mez = null; } };
}
