// Renderer, Nachbearbeitung, Animationen
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

export const QUALITY = {
  low: { dpr: 1, shadows: 512, spotOnly: true, msaa: 0, bloom: false, particles: .35, aniso: 2 },
  mid: { dpr: 1.35, shadows: 512, msaa: 2, bloom: true, particles: .7, aniso: 4 },
  high: { dpr: 2, shadows: 1024, msaa: 4, bloom: true, particles: 1, aniso: 8 },
};

const Final = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uExposure: { value: 1 }, uFade: { value: 1 }, uTint: { value: new THREE.Color(1, 1, 1) }, uLift: { value: new THREE.Color(0, 0, 0) }, uSat: { value: 1 }, uDim: { value: 0 }, uAspect: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uTime, uExposure, uFade, uSat, uDim, uAspect; uniform vec3 uTint, uLift; varying vec2 vUv;
    vec3 fit(vec3 v){ vec3 a = v * (v + .0245786) - .000090537; vec3 b = v * (.983729 * v + .4329510) + .238081; return a / b; }
    vec3 aces(vec3 c){ const mat3 i = mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777); const mat3 o = mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); return clamp(o * fit(i * c / .6), 0., 1.); }
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec2 d = vUv - .5; float r = dot(d, d);
      vec3 c = vec3(texture2D(tDiffuse, vUv + d * r * .006).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - d * r * .006).b);
      c = c * uExposure * uTint + uLift;
      c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, uSat);
      c = aces(max(c, 0.));
      c *= mix(1., smoothstep(.62, .12, r * mix(1., 1.2, uAspect)), .55);
      c *= 1. - uDim * .72;
      c = mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c));
      c += (h(gl_FragCoord.xy + fract(uTime) * 61.) - .5) * .022;
      gl_FragColor = vec4(c * uFade, 1.);
    }`,
};

export function createCore(canvas, quality) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.NoToneMapping; renderer.info.autoReset = false;
  const camera = new THREE.PerspectiveCamera(66, 1, .03, 120);
  const core = { renderer, camera, scene: new THREE.Scene(), quality, q: QUALITY[quality], time: 0, onFrame: [], fps: 60, grade: Final.uniforms };
  const final = new ShaderPass(Final); core.grade = final.uniforms;
  let composer, renderPass, bloom;

  core.setQuality = name => {
    core.quality = name; core.q = QUALITY[name]; renderer.shadowMap.enabled = core.q.shadows > 0;
    composer?.dispose(); bloom?.dispose(); bloom = null;
    composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: core.q.msaa }));
    renderPass = new RenderPass(core.scene, camera); composer.addPass(renderPass);
    if (core.q.bloom) { bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .34, .65, 1.0); composer.addPass(bloom); }
    composer.addPass(final); core.resize();
    core.scene.traverse(o => { if (o.isLight && o.shadow && o.userData.casts) { o.castShadow = core.q.shadows > 0 && !(core.q.spotOnly && !o.isSpotLight); o.shadow.mapSize.setScalar(core.q.shadows || 512); o.shadow.map?.dispose(); o.shadow.map = null; o.shadow.needsUpdate = true; } if (o.isMesh) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); });
  };
  core.resize = () => {
    const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, core.q.dpr);
    renderer.setPixelRatio(d); renderer.setSize(w, h, false); composer.setPixelRatio(d); composer.setSize(w, h); camera.aspect = w / h; core.applyFov(); final.uniforms.uAspect.value = Math.min(1, w / h);
  };
  core.fov = 66; core.shift = 0; // Bild um so viele Pixel nach rechts, damit das Inventar in der Nahansicht nichts verdeckt
  core.applyFov = () => { const a = camera.aspect; camera.fov = a < 1.25 ? Math.min(100, 2 * Math.atan(Math.tan(core.fov * Math.PI / 360) * Math.min(1.9, 1.25 / a)) * 180 / Math.PI) : core.fov; if (Math.abs(core.shift) > .5) camera.setViewOffset(innerWidth, innerHeight, -core.shift, 0, innerWidth, innerHeight); else camera.clearViewOffset(); camera.updateProjectionMatrix(); };
  core.setScene = scene => { core.scene = scene; renderPass.scene = scene; };

  // --- Übergänge: anim(schlüssel, ziel, setter) merkt sich den aktuellen Wert und gleitet dorthin
  const running = new Map(), values = new WeakMap(); core.instant = false;
  core.anim = (owner, key, target, set, dur = .6, ease = t => t * t * (3 - 2 * t), done) => {
    let store = values.get(owner); if (!store) values.set(owner, store = {});
    const id = owner.uuid + key;
    if (store[key] === undefined || core.instant || dur <= 0) { store[key] = target; running.delete(id); set(target); done?.(); return; }
    const cur = running.get(id); if (cur ? cur.to === target : store[key] === target) return;
    running.set(id, { store, key, from: store[key], to: target, t: 0, dur, ease, set, done });
  };
  // Einmaliger Ablauf 0..1, ersetzt einen laufenden mit gleichem Schlüssel
  core.tween = (owner, key, dur, set, done) => { if (core.instant) { set(1); done?.(); return; } running.set(owner.uuid + key, { store: {}, key, from: 0, to: 1, t: 0, dur, ease: t => t * t * (3 - 2 * t), set, done }); };
  core.colorTo = (mat, hex, dur = 1) => { const a = mat.color.clone(), b = new THREE.Color(hex); if (!a.equals(b)) core.tween(mat, 'color', dur, k => mat.color.lerpColors(a, b, k)); };
  core.busy = () => running.size > 0;
  const timers = new Set();
  core.after = (s, fn) => { const t = { s, fn }; timers.add(t); return () => timers.delete(t); };
  core.clearTimers = () => { timers.clear(); running.clear(); };

  core.frame = dt => {
    core.time += dt;
    for (const [id, a] of running) { a.t = Math.min(1, a.t + dt / a.dur); const v = a.from + (a.to - a.from) * a.ease(a.t); a.store[a.key] = v; a.set(v); if (a.t >= 1) { if (running.get(id) === a) running.delete(id); a.done?.(); } }
    for (const t of timers) if ((t.s -= dt) <= 0) { timers.delete(t); t.fn(); }
    for (const f of core.onFrame) f(dt, core.time);
    final.uniforms.uTime.value = core.time; renderer.info.reset(); composer.render(dt);
  };
  let last = 0, acc = 0, n = 0; core.running = true;
  renderer.setAnimationLoop(now => { const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now; if (!core.running) return; acc += raw; if (++n >= 30) { core.fps = n / acc; acc = n = 0; } core.frame(dt); });
  addEventListener('resize', () => core.resize());
  core.setQuality(quality);
  return core;
}
export const backOut = t => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
export const bounce = t => t < .75 ? (t / .75) ** 2 : 1 - .06 * Math.sin((t - .75) / .25 * Math.PI);
