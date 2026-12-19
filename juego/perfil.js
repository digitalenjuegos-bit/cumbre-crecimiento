/* Perfil del escalador: metros acumulados entre ADAs y accesorio elegido.
   Se guarda en juegos/cumbre-crecimiento/perfiles/<estudiante> (Firebase) y una copia en el equipo.
   Los metros salen de la altura alcanzada, nunca de la nota. Los accesorios son solo de adorno:
   no ayudan a escalar, así que no cambian la nota ni el ranking. */
import { JUEGO, FIREBASE_DB_URL, FIREBASE_ROOT, LS } from '../base/config.js';
import { studentKey, fbKey } from '../base/store.js';

export const ACCESORIOS = [
  { id: null,      nombre: 'Sin accesorio',     metros: 0 },
  { id: 'gafas',   nombre: 'Gafas de sol',      metros: 60 },
  { id: 'bufanda', nombre: 'Bufanda roja',      metros: 150 },
  { id: 'copa',    nombre: 'Sombrero de copa',  metros: 300 },
  { id: 'capa',    nombre: 'Capa morada',       metros: 500 },
  { id: 'corona',  nombre: 'Corona dorada',     metros: 800 }
];
export const libres = m => ACCESORIOS.filter(a => m >= a.metros);
export const siguiente = m => ACCESORIOS.find(a => a.metros > m) || null;

const ruta = k => FIREBASE_DB_URL.replace(/\/+$/, '') + '/' + FIREBASE_ROOT + '/juegos/' + fbKey(JUEGO.id) + '/perfiles/' + k + '.json';
const local = k => LS + 'perfil_' + k;
const vacio = () => ({ metros: 0, accesorio: null, partidas: 0 });
const clave = est => studentKey({ course: est.curso, student_lastname: est.apellido, student_name: est.nombre });

export async function cargar(est, prueba) {
  const k = clave(est);
  let p = null;
  try { p = JSON.parse(localStorage.getItem(local(k)) || 'null'); } catch (e) {}
  if (!prueba) {
    try { const r = await fetch(ruta(k), { cache: 'no-store', signal: AbortSignal.timeout ? AbortSignal.timeout(3000) : undefined });
      if (r.ok) { const s = await r.json(); if (s && (!p || (s.metros || 0) >= (p.metros || 0))) p = s; } } catch (e) {}
  }
  return Object.assign(vacio(), p || {});
}

export async function guardar(est, perfil, prueba) {
  const k = clave(est);
  const acc = ACCESORIOS.find(a => a.id === perfil.accesorio && (perfil.metros || 0) >= a.metros);
  const limpio = { metros: Math.max(0, Math.round(perfil.metros || 0)), accesorio: acc ? acc.id : null, partidas: perfil.partidas || 0, actualizado: new Date().toISOString() };
  try { localStorage.setItem(local(k), JSON.stringify(limpio)); } catch (e) {}
  if (prueba) return true;
  try { const r = await fetch(ruta(k), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(limpio) }); return r.ok; }
  catch (e) { return false; }
}
