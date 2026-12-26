/* La noche que trae La Recesión durante la partida: lluvia, relámpagos lejanos, círculo de aviso y rayo.
   Una sola malla para la lluvia. En equipos lentos cae menos; con «reducir movimiento» no hay relámpagos. Solo dibuja. */
import * as THREE from 'three';

export function crearNoche({ ef = () => false, scene, camera, fx }) {
  const N = 240, sem = new Float32Array(N * 12), pos = new Float32Array(N * 12), idx = [];
  for (let k = 0; k < N; k++) { const a = Math.random(), b = Math.random(), c = Math.random(); for (let q = 0; q < 4; q++) { sem.set([a, b, c], (k * 4 + q) * 3); pos.set([q % 2 ? 0.5 : -0.5, q < 2 ? 0.5 : -0.5, 0], (k * 4 + q) * 3); } idx.push(k * 4, k * 4 + 2, k * 4 + 1, k * 4 + 1, k * 4 + 2, k * 4 + 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('sem', new THREE.BufferAttribute(sem, 3)); geo.setIndex(idx);
  const u = { t: { value: 0 }, k: { value: 0 }, caja: { value: new THREE.Vector2(30, 24) } };
  const lluvia = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u,
    vertexShader: 'attribute vec3 sem; uniform float t; uniform vec2 caja; varying float a; void main(){ float v = 17. + sem.z * 9.; float y = fract(sem.y - t * v / caja.y) - .5; vec3 p = vec3((fract(sem.x + y * -.12) - .5) * caja.x, y * caja.y, -5. + sem.z * 8.); p.x += position.x * .035 + position.y * .1; p.y += position.y * (.55 + sem.z * .5); a = position.y + .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }',
    fragmentShader: 'uniform float k; varying float a; void main(){ gl_FragColor = vec4(.72, .82, 1., (.15 + .4 * (1. - a)) * k); }' }));
  lluvia.frustumCulled = false; lluvia.renderOrder = 7; lluvia.visible = false; scene.add(lluvia);

  /* Aviso del rayo: círculo que se cierra en el piso y columna tenue */
  const uA = { k: { value: 0 } }, mezcla = { transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: uA };
  const aro = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...mezcla, depthTest: false, vertexShader: 'varying vec2 q; void main(){ q = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 q; uniform float k; void main(){ float d = length(q), borde = smoothstep(.78, .86, d) * smoothstep(1., .95, d), r = 1. - k * .85, cierra = smoothstep(r - .1, r, d) * smoothstep(r + .06, r, d); gl_FragColor = vec4(mix(vec3(1., .86, .2), vec3(1., .3, .2), k), max(max(borde, cierra), step(d, .98) * (.14 + .3 * k))); }' }));
  const col = new THREE.Mesh(new THREE.PlaneGeometry(2, 16), new THREE.ShaderMaterial({ ...mezcla, vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 q; uniform float k; void main(){ float x = abs(q.x - .5) * 2.; gl_FragColor = vec4(1., .9, .45, (1. - x) * (1. - q.y * .6) * (.12 + .3 * k)); }' }));
  aro.rotation.x = -Math.PI / 2 + 0.3; aro.renderOrder = 8; const marca = new THREE.Group(); col.position.set(0, 8, -0.3); marca.add(aro, col); marca.visible = false; scene.add(marca);

  /* Rayo: cinta quebrada de tres anchos */
  const rayo = new THREE.Group(); rayo.visible = false; scene.add(rayo); let rayoT = 0;
  const P = [[0.9, 15], [0.1, 12], [1.0, 10.4], [-0.5, 7.2], [0.55, 5.8], [-0.35, 2.7], [0.3, 1.9], [0, 0]];
  [['#8f6bff', 0.42, 0.45], ['#ffe14a', 0.2, 1], ['#ffffff', 0.08, 1]].forEach(([c, w, o], z) => { const v = [], ix = []; P.forEach(([x, y], k) => { const g = w * (k === P.length - 1 ? 0.25 : 1); v.push(x - g, y, z * 0.02, x + g, y, z * 0.02); if (k) { const b = k * 2; ix.push(b - 2, b - 1, b, b - 1, b + 1, b); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false })); m.userData.o = o; m.renderOrder = 9; rayo.add(m); });

  let velo = 0, luz = 0, espera = 3;
  /* noche 0…1 · aviso = {tipo, x, y, resta}. Devuelve { velo, luz } para teñir el cielo */
  function mover(dt, { noche = 0, aviso = null, trueno }) {
    velo += (noche - velo) * Math.min(1, dt * 0.9); if (velo < 0.004 && !noche) velo = 0;
    lluvia.visible = velo > 0.02 && fx.potencia > 0;
    if (lluvia.visible) { u.t.value += fx.calma ? dt * 0.6 : dt; u.k.value = velo; geo.setDrawRange(0, 6 * Math.round(N * Math.max(0.3, fx.potencia))); const alto = 2 * Math.tan(camera.fov * Math.PI / 360) * (camera.position.z + 5); u.caja.value.set(alto * camera.aspect * 1.15, alto * 1.15); lluvia.position.set(camera.position.x, camera.position.y, 0); }
    if (velo > 0.5) { espera -= dt; if (espera < 0) { espera = 6 + Math.random() * 6; if (!fx.calma) luz = Math.max(luz, 0.55); trueno?.(false); } }
    luz = Math.max(0, luz - dt * 1.9);
    marca.visible = !!(aviso && aviso.tipo === 'rayo'); if (marca.visible) { uA.k.value = 1 - aviso.resta; marca.position.set(aviso.x, aviso.y + 0.04, 0.2); }
    if (rayoT > 0) { rayoT -= dt; rayo.visible = rayoT > 0; rayo.children.forEach(m => { m.material.opacity = m.userData.o * Math.min(1, rayoT / 0.22); }); }
    return { velo, luz };
  }
  function caer(x, y) { rayo.position.set(x, y, 0.5); rayo.scale.x = Math.random() < 0.5 ? 1 : -1; rayo.visible = true; rayoT = 0.42; if (!fx.calma) luz = 0.75; if (ef('rayo', x, y + 0.25, 0.7, 0.75)) return; fx.estallido(x, y + 0.15, 0.6, '#ffe14a', 26, 1, { color2: '#b58cff', tam: 0.3, vida: 0.5 }); fx.onda(x, y + 0.08, 0.3, '#ffe14a', { radio: 1.9 }); }
  return { mover, caer };
}
