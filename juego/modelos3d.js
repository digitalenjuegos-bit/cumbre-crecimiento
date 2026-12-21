/* ══════════════════════════════════════════════════════════════════════════
   Cumbre del Crecimiento — taller de modelos compartido por la escena y los retratos.
   Los modelos se hacen en Blender (carpeta modelos/) y llegan en tres GLB. Cada malla se
   llama «<grupo>__<material>__n» y se cuelga del grupo del mismo nombre: la animación no
   cambia. Si un archivo no carga, quedan las figuras simples armadas en código.
   ══════════════════════════════════════════════════════════════════════════ */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/* Sombreado de caricatura: bandas de luz con bordes suaves */
const tonos = [122, 130, 176, 206, 214, 244, 255, 255];
export const rampa = new THREE.DataTexture(new Uint8Array(tonos.flatMap(v => [v, v, v, 255])), tonos.length, 1, THREE.RGBAFormat);
rampa.minFilter = rampa.magFilter = THREE.LinearFilter; rampa.needsUpdate = true;
/* Luz de borde (separa la figura del cielo) y, en las frágiles, colores apagados */
const toque = (m, frag = false) => { m.onBeforeCompile = s => {
  s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float rB = 1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0); outgoingLight += diffuseColor.rgb * vec3(0.75, 0.85, 1.0) * smoothstep(0.55, 0.95, rB) * clamp(normal.y * 0.7 + 0.45, 0.0, 1.0) * 0.45;\n#include <opaque_fragment>');
  if (frag) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))), diffuseColor.rgb, 0.42) * vec3(0.86, 0.82, 0.84);'); };
  m.customProgramCacheKey = () => 'toque' + frag; return m; };
export const toon = (color = '#ffffff', extra = {}) => toque(new THREE.MeshToonMaterial({ color, gradientMap: rampa, ...extra }));
export const toonFragil = () => toque(new THREE.MeshToonMaterial({ gradientMap: rampa, vertexColors: true, emissive: '#ff2a1a', emissiveIntensity: 0 }), true);
export const MAT = { fijo: toon('#ffffff', { vertexColors: true }), luz: new THREE.MeshBasicMaterial({ vertexColors: true }) };
MAT.nube = toon('#ffffff', { vertexColors: true, emissive: '#dcebff', emissiveIntensity: 0.1 });
MAT.liso = MAT.tinte = MAT.cuerpo = MAT.gorra = MAT.fijo;

/* Contorno: la misma malla vista por dentro y empujada por su normal; el grosor sale igual en toda la figura */
const contorno = g => { const m = new THREE.MeshBasicMaterial({ color: '#23243a', side: THREE.BackSide });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * ' + g.toFixed(4) + ';'); };
  m.customProgramCacheKey = () => 'tinta' + g; m.userData.tinta = true; return m; };
const tintas = new Map(); export const tinta = g => { if (!tintas.has(g)) tintas.set(g, contorno(g)); return tintas.get(g); };

/* Carga de cada archivo, una sola vez para todos */
const lotes = new Map(), piezas = new Map();
export function lote(nombre) {
  if (!lotes.has(nombre)) lotes.set(nombre, new Promise(listo => new GLTFLoader().load(new URL('./modelos/' + nombre + '.glb', import.meta.url).href, gltf => { try {
    const sueltas = {}, nuevas = [];
    /* El archivo viene comprimido (normales en 8 bits, color RGBA): se pasa a tres números por vértice */
    const plano = at => { const v = new Float32Array(at.count * 3); for (let i = 0; i < at.count; i++) { v[i * 3] = at.getX(i); v[i * 3 + 1] = at.getY(i); v[i * 3 + 2] = at.getZ(i); } return new THREE.BufferAttribute(v, 3); };
    gltf.scene.traverse(o => { if (!o.isMesh) return; const [g, mat] = o.name.split('__'), geo = o.geometry;
      for (const k of ['normal', 'color']) geo.setAttribute(k, plano(geo.attributes[k]));
      ((sueltas[g] ||= {})[mat] ||= []).push(geo); });
    for (const g in sueltas) nuevas.push([g, Object.entries(sueltas[g]).map(([mat, l]) => { const geo = l.length > 1 ? mergeGeometries(l) : l[0]; if (!geo) throw new Error('modelo ' + g); return { mat, geo }; })]);
    nuevas.forEach(([g, l]) => piezas.set(g, l));   /* todo el archivo o nada */
    listo(true); } catch (e) { console.warn('Modelos «' + nombre + '» no disponibles:', e.message); listo(false); } }, undefined, () => listo(false))));
  return lotes.get(nombre);
}
export const hay = grupo => piezas.has(grupo);
/* Mallas de un grupo listas para colgar. mats cambia un material por otro ({cuerpo: …}); borde = grosor del contorno (0 = sin él) */
export function modelo3d(grupo, { mats = {}, borde = 0.02 } = {}) {
  const g = new THREE.Group();
  for (const { mat, geo } of piezas.get(grupo) || []) {
    g.add(new THREE.Mesh(geo, mats[mat] || MAT[mat] || MAT.fijo));
    if (borde && mat !== 'liso' && mat !== 'luz') g.add(new THREE.Mesh(geo, tinta(borde)));
  }
  return g;
}

/* ── Formas simples de respaldo (y para lo que sigue armado en código) ── */
const cacheM = new Map();
export const M = (c, extra = {}) => { const k = c + JSON.stringify(extra); if (!cacheM.has(k)) cacheM.set(k, toon(c, extra)); return cacheM.get(k); };
export const TINTA = new THREE.MeshBasicMaterial({ color: '#23243a', side: THREE.BackSide }); TINTA.userData.tinta = true;
export const G = { caja: new THREE.BoxGeometry(1, 1, 1), esfera: new THREE.SphereGeometry(1, 20, 14), esferaB: new THREE.SphereGeometry(1, 10, 8),
  cil: new THREE.CylinderGeometry(1, 1, 1, 18), cono: new THREE.ConeGeometry(1, 1, 18), octa: new THREE.OctahedronGeometry(1, 0),
  capsula: new THREE.CapsuleGeometry(1, 1, 6, 14), toro: new THREE.TorusGeometry(1, 0.12, 8, 32), rueda: new THREE.CylinderGeometry(1, 1, 0.2, 16) };
/* Pieza con contorno: la misma forma un poco más grande, negra y vista por dentro */
export function pieza(geo, mat, [x = 0, y = 0, z = 0] = [], [sx = 1, sy = sx, sz = sx] = [], borde = 0.06) {
  const g = new THREE.Group(), m = new THREE.Mesh(geo, mat); g.add(m);
  if (borde) { const o = new THREE.Mesh(geo, TINTA); o.scale.set(1 + borde / sx, 1 + borde / sy, 1 + borde / sz); g.add(o); }
  g.position.set(x, y, z); g.scale.set(sx, sy, sz); return g;
}
