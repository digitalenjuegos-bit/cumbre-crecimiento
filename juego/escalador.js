/* ══════════════════════════════════════════════════════════════════════════
   Cumbre del Crecimiento — el escalador: esqueleto de grupos que se animan, rasgos de cada
   personaje, accesorios y superpoderes. Lo usan la escena y los retratos de la galería.
   Se arma con formas simples y, al llegar personaje.glb (hecho en Blender), cada grupo
   cambia sus formas por el modelo definitivo sin tocar la animación.
   ══════════════════════════════════════════════════════════════════════════ */
import * as THREE from 'three';
import { M, G, pieza, toon, modelo3d, lote, hay } from './modelos3d.js';

export function crearEscalador() {
  const yo = new THREE.Group(), cuerpo = new THREE.Group(); yo.add(cuerpo);
  const mChaqueta = toon('#ff8a3d'), mCasco = toon('#2f7de1');
  const R = 0.42, cabeza = new THREE.Group(); cabeza.position.y = 0.55; cuerpo.add(cabeza);
  cabeza.add(pieza(G.esfera, mChaqueta, [0, 0, 0], [R, R * 0.96, R], 0.05));                 /* cuerpo redondo */
  cabeza.add(pieza(G.esfera, M('#fff1d6'), [0, -0.2, 0.15], [0.26, 0.19, 0.26], 0));          /* barriga clara */
  cabeza.add(pieza(G.esfera, mCasco, [0, 0.3, -0.06], [0.37, 0.19, 0.37], 0.04));               /* gorra */
  cabeza.add(pieza(G.caja, mCasco, [0, 0.3, 0.27], [0.34, 0.045, 0.2], 0.03));                  /* visera */
  const linterna = pieza(G.cil, M('#fff59a', { emissive: '#ffe55a', emissiveIntensity: 1 }), [0, 0.42, 0.2], [0.06, 0.05, 0.06], 0.02); linterna.rotation.x = Math.PI / 2.4; cabeza.add(linterna);
  /* Ojos grandes: blanco, pupila y brillo; el grupo se aplasta para parpadear */
  const ojos = [-1, 1].map(s => { const o = new THREE.Group(); o.position.set(s * 0.15, 0.08, 0.34); cabeza.add(o);
    o.add(pieza(G.esfera, M('#ffffff'), [0, 0, 0], [0.15, 0.18, 0.1], 0.03));
    o.add(pieza(G.esfera, M('#23243a'), [s * -0.015, -0.015, 0.075], [0.07, 0.09, 0.035], 0));
    o.add(pieza(G.esferaB, M('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.6 }), [0.025, 0.04, 0.105], [0.025, 0.025, 0.012], 0)); return o; });
  [-1, 1].forEach(s => cabeza.add(pieza(G.esferaB, M('#ff8aa8'), [s * 0.26, -0.07, 0.31], [0.055, 0.035, 0.02], 0)));   /* mejillas */
  const sonrisa = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.018, 6, 18, Math.PI), M('#23243a')); sonrisa.position.set(0, -0.11, 0.41); sonrisa.rotation.z = Math.PI; cabeza.add(sonrisa);
  const boca = new THREE.Mesh(G.esferaB, M('#7a2a3a')); boca.scale.set(0.045, 0.05, 0.02); boca.position.set(0, -0.12, 0.41); cabeza.add(boca);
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
  const poner = def => {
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
  /* Ojos: abiertos, cerrados (parpadeo) o felices. Sin el modelo, se aplastan como antes */
  const cerrados = {}; ['cerrado', 'feliz'].forEach(k => { cerrados[k] = new THREE.Group(); cerrados[k].visible = false; cabeza.add(cerrados[k]); });
  const mirar = tipo => { const m = tipo && cerrados[tipo].children.length; ojos.forEach(o => { o.visible = !m; o.scale.y = tipo ? 0.18 : 1; }); Object.entries(cerrados).forEach(([k, g]) => { g.visible = k === tipo; }); };
  const accesorio = id => { Object.entries(acc).forEach(([k, g]) => { g.visible = k === id; }); };
  accesorio(null);
  /* Superpoderes: alas e imán */
  const alas = [-1, 1].map(sx => { const g = new THREE.Group(); g.position.set(sx * 0.3, 0.75, -0.3); g.add(pieza(G.esfera, M('#ffffff', { emissive: '#cfe8ff', emissiveIntensity: 0.5 }), [sx * 0.32, 0.12, 0], [0.38, 0.16, 0.05], 0.03)); g.visible = false; yo.add(g); return g; });
  const iman = new THREE.Group(); iman.add(pieza(new THREE.TorusGeometry(0.16, 0.06, 8, 18, Math.PI), M('#e8434f'), [0, 0, 0], [1, 1, 1], 0.03)); iman.children[0].rotation.z = Math.PI;
  [-1, 1].forEach(sx => iman.add(pieza(G.caja, M('#d9dce6'), [sx * 0.16, 0.05, 0], [0.12, 0.1, 0.12], 0.02))); iman.position.set(0, 1.45, 0); iman.visible = false; yo.add(iman);

  /* Cambia las formas simples por los modelos de Blender. Cada material se tiñe igual que antes */
  const vestir = (grupo, nombre, borde = 0.018, girar = 0) => { if (!hay(nombre)) return; grupo.clear(); const m = modelo3d(nombre, { mats: { cuerpo: mChaqueta, gorra: mCasco }, borde }); m.rotation.z = girar; grupo.add(m); };
  const listo = lote('personaje').then(ok => { if (!ok) return false;
    [mChaqueta, mCasco].forEach(m => { m.vertexColors = true; m.needsUpdate = true; });
    const moviles = new Set([...ojos, sonrisa, boca, ...Object.values(rasgos), ...Object.values(acc), ...Object.values(cerrados)]);   /* siguen colgados de la cabeza */
    cabeza.children.filter(h => !moviles.has(h)).forEach(h => { if (!h.userData.fijo) cabeza.remove(h); }); cabeza.add(modelo3d('cabeza', { mats: { cuerpo: mChaqueta, gorra: mCasco }, borde: 0.02 }));
    ojos.forEach((o, i) => vestir(o, 'ojo' + i, 0.012)); vestir(sonrisa, 'sonrisa', 0, Math.PI); if (sonrisa.geometry) sonrisa.geometry = new THREE.BufferGeometry();
    piernas.forEach((p, i) => { const r = resortes[i]; vestir(p, 'pierna' + i); p.add(r); vestir(r, 'resorte' + i, 0); }); brazos.forEach((b, i) => vestir(b, 'brazo' + i));
    Object.entries(rasgos).forEach(([k, g]) => vestir(g, k)); Object.entries(acc).forEach(([k, g]) => vestir(g, k));
    Object.entries(cerrados).forEach(([k, g]) => vestir(g, k, 0)); alas.forEach((a, i) => vestir(a, 'ala' + i)); vestir(iman, 'iman'); return true; });
  return { yo, cuerpo, cabeza, ojos, sonrisa, boca, piernas, brazos, alas, iman, mChaqueta, mCasco, mirar, poner, accesorio, listo };
}
