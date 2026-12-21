/* ═══════════════════════════════════════════════════════════════
   Cumbre del Crecimiento — retratos 3D de la galería de personajes.
   Un solo motor 3D (fuera de pantalla) dibuja a cada personaje, con el
   mismo modelo y estilo del juego, y copia la imagen a su lienzo de la
   tarjeta. Solo corre con la galería abierta, a unos 30 cuadros por segundo.
   ═══════════════════════════════════════════════════════════════ */
import * as THREE from 'three';
import { crearEscalador } from './escalador.js';

export function crearRetratos(PERSONAJES) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); } catch (e) { return null; }
  const TAM = 160;
  renderer.setPixelRatio(1); renderer.setSize(TAM, TAM, false); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 30);
  /* Cámara de la tarjeta; a Saltarín, por las orejas y el salto, se le encuadra desde más lejos y más arriba */
  const encuadrar = rasgo => { const alto = rasgo === 'orejas'; camera.position.set(0, alto ? 1.02 : 0.86, alto ? 4.5 : 3.75); camera.lookAt(0, alto ? 0.96 : 0.74, 0); };
  scene.add(new THREE.HemisphereLight('#ffffff', '#8f86b8', 1.2));
  const sol = new THREE.DirectionalLight('#fff4dc', 1.8); sol.position.set(-3, 5, 6); scene.add(sol);

  /* El mismo escalador del juego (escalador.js), con el rasgo de cada personaje */
  function modelo(def) {
    const e = crearEscalador(); e.poner(def); e.boca.visible = false; e.sonrisa.scale.setScalar(0.9);
    const sombra = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.18, depthWrite: false }));
    sombra.rotation.x = -Math.PI / 2; sombra.position.y = -0.02;
    const raiz = new THREE.Group(); raiz.add(e.yo, sombra); raiz.visible = false; scene.add(raiz);
    return { raiz, yo: e.yo, cuerpo: e.cuerpo, cabeza: e.cabeza, mirar: e.mirar, piernas: e.piernas, brazos: e.brazos, sombra, rasgo: def.rasgo || 'base', fase: Math.random() * 6, parpadeo: 1 + Math.random() * 3 };
  }

  /* Movimiento propio de cada personaje (en reposo y al elegirlo) */
  function animar(p, t, dt, feliz) {
    const { yo, cuerpo, cabeza, brazos, piernas } = p, f = t + p.fase;
    let y = 0, rz = 0, ry = Math.sin(f * 0.6) * 0.35, sx = 1, sy = 1, brazo = Math.sin(f * 2) * 0.15, pierna = 0;
    if (feliz) { const s = Math.abs(Math.sin(t * 7)); y = s * 0.35; sx = 1 + (1 - s) * 0.08; sy = 1 - (1 - s) * 0.08; brazo = -2.4 + Math.sin(t * 14) * 0.4; ry = Math.sin(t * 3) * 0.5; }
    else switch (p.rasgo) {
      case 'orejas': case 'resortes': { const s = Math.max(0, Math.sin(f * 4.5)); y = s * 0.38; sy = s > 0.05 ? 1.06 : 0.9; sx = 2 - sy; pierna = s * 0.6; brazo = -s * 1.4; break; }
      case 'rayo': pierna = Math.sin(f * 14) * 0.9; brazo = -Math.sin(f * 14) * 0.9; rz = -0.12; y = Math.abs(Math.sin(f * 14)) * 0.05; ry = 0.9; break;
      case 'aletas': case 'goggles': y = 0.18 + Math.sin(f * 1.6) * 0.12; rz = Math.sin(f * 1.6) * 0.2; brazo = -1.3 + Math.sin(f * 3) * 0.3; break;
      case 'antena': { const s = 1 + Math.max(0, Math.sin(f * 4)) * 0.07; sx = sy = s; break; }
      case 'armadura': y = 0; ry = Math.sin(f * 0.4) * 0.2; brazo = 0.05; if ((f % 4) < 0.3) { sy = 0.94; sx = 1.05; } break;
      case 'cola': ry = (f % 5) < 1 ? (f % 5) * Math.PI * 2 : 0; y = Math.abs(Math.sin(f * 2)) * 0.06; break;
      case 'chanchito': rz = Math.sin(f * 3) * 0.16; pierna = Math.sin(f * 3) * 0.3; break;
      default: y = Math.abs(Math.sin(f * 2.2)) * 0.08; brazo = Math.sin(f * 2.2) * 0.4; pierna = -Math.sin(f * 2.2) * 0.3;
    }
    yo.position.y = y; yo.rotation.y = ry; cuerpo.rotation.z = rz; cuerpo.scale.set(sx, sy, sx);
    brazos.forEach((b, i) => { b.rotation.x = i ? brazo : (feliz ? brazo : -brazo * 0.6); b.rotation.z = (i ? -1 : 1) * (feliz ? 0.4 : 0.15); });
    piernas.forEach((l, i) => { l.rotation.x = i ? pierna : -pierna; });
    p.sombra.scale.setScalar(1 - Math.min(y, 0.5) * 0.8);
    p.parpadeo -= dt; const cerrado = p.parpadeo < 0.12; if (p.parpadeo < 0) p.parpadeo = 2 + Math.random() * 3;
    p.mirar(cerrado ? 'cerrado' : null);
    cabeza.rotation.x = feliz ? -0.15 : 0;
  }

  const modelos = new Map(PERSONAJES.map(d => [d.id, modelo(d)]));
  const lienzos = new Map();
  let activo = false, t0 = 0, ult = 0, elegido = null, encima = null;
  function cuadro(ahora) {
    if (!activo) return; requestAnimationFrame(cuadro);
    if (ahora - ult < 33) return;
    const dt = Math.min(0.1, (ahora - (ult || ahora)) / 1000); ult = ahora; const t = (ahora - t0) / 1000;
    lienzos.forEach((cv, id) => {
      if (!cv.isConnected || !cv.offsetParent) return;
      const p = modelos.get(id); p.raiz.visible = true;
      animar(p, t, dt, id === elegido || id === encima);
      encuadrar(p.rasgo); renderer.render(scene, camera); p.raiz.visible = false;
      const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(renderer.domElement, 0, 0, cv.width, cv.height);
    });
  }
  return {
    lienzo(id) {
      const cv = document.createElement('canvas'); cv.width = cv.height = TAM; cv.className = 'cc-pj3d'; cv.setAttribute('aria-hidden', 'true');
      lienzos.set(id, cv); return cv;
    },
    elegir(id) { elegido = id; },
    encima(id) { encima = id; },
    iniciar() { if (activo) return; activo = true; t0 = t0 || performance.now(); ult = 0; requestAnimationFrame(cuadro); },
    detener() { activo = false; }
  };
}
