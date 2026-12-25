/* Paisaje según la altura: abajo la ciudad, a mitad de torre un mar de nubes que se atraviesa y arriba luna, aurora y
   estrellas fugaces. Va siempre detrás de la torre: no choca, no tapa plataformas y no cambia ninguna regla. */
import * as THREE from 'three';

const sub = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mez = (a, b, t) => a + (b - a) * t;
export function crearPaisaje({ scene, camera, abajo, velo = { value: 0 } }) {
  let s = 4051; const az = (a = 0, b = 1) => { s = s * 16807 % 2147483647; return a + (b - a) * (s - 1) / 2147483646; };
  const calma = matchMedia('(prefers-reduced-motion: reduce)').matches, g = new THREE.Group(); scene.add(g); g.visible = false;
  const u = { t: { value: 0 }, abajo: { value: abajo }, luz: { value: 0 }, velo }, plano = new THREE.PlaneGeometry(1, 1);
  const lote = (n, k, f, mat) => { const q = new THREE.InstancedBufferGeometry(); q.index = plano.index; q.setAttribute('position', plano.attributes.position); q.setAttribute('uv', plano.attributes.uv); for (const c in f) { const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set(f[c](i), i * 4); q.setAttribute(c, new THREE.InstancedBufferAttribute(a, 4)); } q.instanceCount = n; const m = new THREE.Mesh(q, mat); m.frustumCulled = false; m.renderOrder = k; g.add(m); return m; };

  /* Ciudad: tres filas de edificios con ventanas que se van encendiendo */
  const NE = 78, ciudad = lote(NE, -8, { a: i => { const f = i % 3; return [-78 + (i / NE) * 156 + az(-1.5, 1.5), az(6, 14) + f * 5 + (i % 11 === 0 ? 8 : 0), -44 - f * 9, az(3.4, 6.4) + f]; }, c: i => [i % 3, az(0, 99), az(), i % 5 === 0 ? 1 : 0] }, new THREE.ShaderMaterial({ uniforms: u,
    vertexShader: 'attribute vec4 a,c;varying vec2 m;varying vec4 k;varying float al;void main(){float alto=a.y+50.;m=vec2((position.x+.5)*a.w,(position.y+.5)*alto-50.);al=a.y;k=c;gl_Position=projectionMatrix*modelViewMatrix*vec4(a.x+position.x*a.w,a.y-(.5-position.y)*alto,a.z,1.);}',
    fragmentShader: `varying vec2 m;varying vec4 k;varying float al;uniform vec3 abajo;uniform float luz,velo;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2))+k.y)*43758.5);}
      void main(){vec3 b=mix(vec3(.30,.42,.66),vec3(.52,.44,.68),k.z);b=mix(b,vec3(.86,.55,.48),k.w*.6);vec2 q=m/vec2(.95,1.25),f=fract(q);float v=step(.24,f.x)*step(f.x,.76)*step(.26,f.y)*step(f.y,.78)*step(m.y,al-.6);float on=step(.72-max(luz,velo)*.35,h(floor(q)));
      vec3 c=mix(b,mix(b*1.22,vec3(1.,.9,.58),on),v);c=mix(c,abajo,.42+k.x*.15+.25*smoothstep(4.,-12.,m.y));vec3 no=mix(vec3(.10,.09,.23)+b*.10,vec3(.98,.78,.40)*.72,v*on)+vec3(.03)*k.x;c=mix(c,no,velo);gl_FragColor=vec4(c,1.);}` }));
  /* Mar de nubes */
  const nubes = lote(20, -3, { a: i => [-60 + (i * 47 % 120), az(-3, 3), -13 - (i % 5) * 7, az(24, 40)], c: i => [az(0, 50), az(0.3, 0.8), az(0.85, 1), 0] }, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u,
    vertexShader: 'attribute vec4 a,c;varying vec2 q;varying vec4 k;uniform float t;void main(){q=uv*2.-1.;k=c;float x=mod(a.x+t*c.y+60.,120.)-60.;gl_Position=projectionMatrix*modelViewMatrix*vec4(x+position.x*a.w,a.y+position.y*a.w*.34,a.z,1.);}',
    fragmentShader: `varying vec2 q;varying vec4 k;uniform vec3 abajo;uniform float velo;float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(0.,1.,57.,58.)+i.x+i.y*57.)*4375.5);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
      void main(){vec2 p=q*vec2(3.4,1.5)+k.x;float r=n(p)*.6+n(p*2.3)*.4,a=smoothstep(.12,.62,(1.-length(q*vec2(1.,1.05)))*1.1+(r-.5)*.75)*k.z;if(a<.01)discard;vec3 c=mix(mix(abajo,vec3(.8,.82,.95),.45),vec3(1.),smoothstep(-.6,.7,q.y+r*.4));c=mix(c,c*vec3(.42,.40,.62),velo);gl_FragColor=vec4(c,a*.92);}` }));
  /* Luna y aurora */
  const plana = (w, h, z, frag, extra) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...u, k: { value: 0 } }, vertexShader: 'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 q;uniform float t,k;' + frag, ...extra })); m.position.z = z; m.renderOrder = -7; m.frustumCulled = false; g.add(m); return m; };
  const luna = plana(34, 34, -95, 'float cr(vec2 c,float r){return smoothstep(r,r*.7,length(q*2.8-c));}void main(){float d=length(q)*2.8,m=smoothstep(1.,.96,d);vec3 c=vec3(1.,.96,.84)-(cr(vec2(-.3,.3),.24)+cr(vec2(.32,-.12),.3)+cr(vec2(-.2,-.45),.17))*vec3(.13,.13,.1);float h=pow(max(0.,1.-length(q)),2.2)*.5;gl_FragColor=vec4(mix(vec3(.85,.88,1.),c,m),max(m,h)*k);}');
  const aurora = plana(190, 52, -104, 'void main(){float x=q.x*5.,y=q.y*.5+.5,o=sin(x+t*.16)*.12+sin(x*2.3-t*.11)*.07,b=y-.32-o,c=smoothstep(0.,.05,b)*exp(-b*3.6)*(.55+.45*sin(x*9.+sin(t*.3+x)*2.));gl_FragColor=vec4(mix(vec3(.25,1.,.72),vec3(.66,.36,1.),smoothstep(0.,.5,b)),c*k*.62*smoothstep(1.,.7,abs(q.x)));}', { blending: THREE.AdditiveBlending });
  const fugaz = plana(15, 0.28, -88, 'void main(){float x=q.x*.5+.5;gl_FragColor=vec4(vec3(1.,.97,.88),x*x*(1.-abs(q.y))*k);}', { blending: THREE.AdditiveBlending }); let espera = 3;

  function mover(dt, { cam, alto, portada, equipo = 1 }) {
    g.visible = !portada && equipo > 0; if (!g.visible) return; const h = Math.max(0, Math.min(1, alto)), ancho = Math.tan(camera.fov * Math.PI / 360) * camera.aspect;
    u.t.value += calma ? dt * 0.3 : dt; u.luz.value = sub(0.1, 0.4, h); g.position.set(cam.x, cam.y, 0);
    ciudad.visible = h < 0.5; ciudad.position.set(-(cam.x * 0.12) % 8, mez(-23, -66, sub(0, 0.5, h)), 0);
    nubes.visible = h > 0.2; nubes.position.y = h < 0.6 ? mez(30, -11, sub(0.2, 0.6, h)) : mez(-11, -14, sub(0.6, 1, h)); nubes.geometry.instanceCount = equipo < 1 ? 10 : 20;
    const kl = sub(0.55, 0.72, h), ka = sub(0.74, 0.9, h); luna.visible = kl > 0; luna.material.uniforms.k.value = kl; luna.position.x = Math.min(24, ancho * 62); luna.position.y = mez(2, 19, sub(0.55, 1, h));
    aurora.visible = ka > 0; aurora.material.uniforms.k.value = ka; aurora.position.y = 22;
    if (kl > 0.5 && !calma) { espera -= dt; const w = espera / -0.8; if (espera < 0 && w < 1) { fugaz.visible = true; fugaz.material.uniforms.k.value = Math.sin(w * Math.PI) * 0.9; const q = fugaz.userData; fugaz.position.x = q.x - w * 34; fugaz.position.y = q.y - w * 13; } else { fugaz.visible = false; if (w >= 1) espera = az(4, 10); if (espera > 0) fugaz.userData = { x: az(-4, 30), y: az(16, 32) }; } fugaz.rotation.z = Math.PI + 0.365; } else fugaz.visible = false;
  }
  return { mover };
}
