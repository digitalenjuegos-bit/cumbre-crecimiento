/* La cima se distingue de las demás nubes: monumento de Blender detrás de la nube final, haz de luz que se ve desde
   abajo y fuegos artificiales al llegar. Solo dibuja: no es plataforma ni cambia reglas, puntos o nota. */
import * as THREE from 'three';
import { modelo3d, hay, toon, MAT } from './modelos3d.js';

export function crearCima({ scene, fx, halo }) {
  const g = new THREE.Group(), figura = new THREE.Group(), uK = { value: 0 }; g.visible = false; scene.add(g); g.add(figura);
  const haz = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: uK },
    vertexShader: 'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 q;uniform float k;void main(){float x=abs(q.x-.5)*2.,a=pow(max(0.,1.-x),2.2)*smoothstep(0.,.12,q.y)*pow(1.-q.y,1.4);gl_FragColor=vec4(vec3(1.,.84,.45)*a*k,1.);}' }));
  haz.scale.set(6, 34, 1); haz.position.set(0, 16, -1.6); g.add(haz);
  const luz = halo('#ffd86a', 4.2, 0.6); luz.position.set(0, 4.35, 0.2); g.add(luz);
  let estrella = null, queda = 0, espera = 0; const COL = ['#ff5d73', '#ffd23f', '#4fd1a5', '#5fb8ff', '#b58cff'];
  function poner(p) {
    g.visible = !!p; if (!p) return; g.position.set(p.x, p.y, -2.7); figura.clear(); estrella = null; if (!hay('monumento')) return;
    if (hay('nube')) { const n = modelo3d('nube', { borde: 0.04, mats: { tinte: MAT.nube } }); n.position.y = -0.05; figura.add(n); }
    figura.add(modelo3d('monumento', { borde: 0.028 })); estrella = modelo3d('estrellaCima', { borde: 0 }); estrella.position.set(0, 4.35, 0); figura.add(estrella);
  }
  function mover(dt, t, y) {
    if (!g.visible) return; const lejos = Math.abs(y - g.position.y); figura.visible = luz.visible = lejos < 24; haz.visible = lejos < 48; if (!haz.visible) return;
    uK.value = 0.42 + Math.sin(t / 700) * 0.07; if (estrella) { estrella.rotation.y = Math.sin(t / 900) * 0.7; estrella.position.y = 4.35 + Math.sin(t / 600) * 0.08; }
    if (queda > 0) { queda -= dt; espera -= dt; if (espera <= 0) { espera = 0.34; const k = Math.floor(fx.azar() * 5); fx.estallido(g.position.x + (fx.azar() - 0.5) * 17, g.position.y + 4 + fx.azar() * 5, -7, COL[k], 46, 1.9, { color2: COL[(k + 1) % 5], tam: 0.85, vida: 1.4, grav: 2.5 }); } }
  }
  return { poner, mover, fiesta: () => { if (!fx.calma) { queda = 3.4; espera = 0; } } };
}
