// Vorberechnetes Licht, Gravuren, Wasser, Flammen, Staub
import * as THREE from 'three';
import { STROKES } from '../content/glyphs.js';

// ---------------------------------------------------------------- Vorberechnetes Licht
const INDIRECT = /* glsl */`
#if defined( RE_IndirectDiffuse )
  vec3 lm = vec3(0.);
  #ifdef LM_TEX
    { vec3 t = texture2D(lmA, vLm).rgb; lm += t * t * uLm.x; }
    #if LM_N > 1
      { vec3 t = texture2D(lmB, vLm).rgb; lm += t * t * uLm.y; }
    #endif
    #if LM_N > 2
      { vec3 t = texture2D(lmC, vLm).rgb; lm += t * t * uLm.z; }
    #endif
  #else
    lm += vA * vA * uLm.x;
    #if LM_N > 1
      lm += vB * vB * uLm.y;
    #endif
    #if LM_N > 2
      lm += vC * vC * uLm.z;
    #endif
  #endif
  lm *= 8. * PI;
  #ifdef USE_NORMALMAP_TANGENTSPACE
    float cav = clamp(dot(normal, nonPerturbedNormal), 0., 1.); lm *= mix(.55, 1.12, cav * cav);
  #endif
  irradiance += lm;
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
  radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ) * clamp(dot(lm, vec3(.33)) * uSpec, .04, 1.);
#endif`;
export function bakedMaterial(src, { maps, n, uniforms, spec }) {
  const m = src.clone(); m.envMapIntensity = 1;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uLm: uniforms, uSpec: { value: spec } }, maps ? { lmA: { value: maps[0] }, lmB: { value: maps[1] ?? null }, lmC: { value: maps[2] ?? null } } : {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${maps ? 'attribute vec2 uv1; varying vec2 vLm;' : `attribute vec3 _lma; varying vec3 vA;${n > 1 ? 'attribute vec3 _lmb; varying vec3 vB;' : ''}${n > 2 ? 'attribute vec3 _lmc; varying vec3 vC;' : ''}`}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${maps ? 'vLm = uv1;' : `vA = _lma;${n > 1 ? 'vB = _lmb;' : ''}${n > 2 ? 'vC = _lmc;' : ''}`}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n#define LM_N ${n}\nuniform vec3 uLm; uniform float uSpec;${maps ? '\n#define LM_TEX\nuniform sampler2D lmA, lmB, lmC; varying vec2 vLm;' : '\nvarying vec3 vA; ' + (n > 1 ? 'varying vec3 vB;' : '') + (n > 2 ? 'varying vec3 vC;' : '')}`)
      .replace('#include <lights_fragment_maps>', INDIRECT);
  };
  m.customProgramCacheKey = () => `lm${maps ? 't' : 'v'}${n}`;
  return m;
}

// Für Dinge, in denen selbst eine Lampe steckt: Helligkeit weich begrenzen
export function softClamp(root, max) {
  root.traverse(o => { if (!o.isMesh || o.material.isShaderMaterial) return; o.material = o.material.clone(); o.material.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight = outgoingLight / (1. + outgoingLight / float(${max}));\n#include <opaque_fragment>`); }; o.material.customProgramCacheKey = () => 'sc' + max; });
}
// ---------------------------------------------------------------- Zeichnen
export function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
export function strokeGlyph(ctx, id, x, y, size, width = 7) { ctx.save(); ctx.translate(x, y); ctx.scale(size / 100, size / 100); ctx.lineWidth = width; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke(new Path2D(STROKES[id])); ctx.restore(); }
// draw(ctx) zeichnet mit der aktuellen Farbe; hier entsteht daraus eine Gravur mit Licht- und Schattenkante.
export function engraved(w, h, draw, { dark = 'rgba(10,8,6,.88)', light = 'rgba(255,240,210,.32)', depth = 2 } = {}) {
  const c = canvas(w, h), x = c.getContext('2d');
  const pass = (color, dx, dy) => { x.save(); x.translate(dx, dy); x.fillStyle = x.strokeStyle = color; draw(x); x.restore(); };
  if (light) pass(light, depth, depth); pass(dark, 0, 0); return texture(c);
}
export function texture(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
export function wrapText(x, text, cx, y, max, line) { for (const par of text.split('\n')) { let row = ''; for (const w of par.split(' ')) { if (x.measureText(row + w).width > max && row) { x.fillText(row.trim(), cx, y); y += line; row = ''; } row += w + ' '; } x.fillText(row.trim(), cx, y); y += line; } return y; }
export function decalMaterial(map, { emissive = 0, opacity = 1, rough = .85, metal = 0 } = {}) {
  const m = new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, roughness: rough, metalness: metal, opacity });
  if (emissive) { m.emissive = new THREE.Color(emissive); m.emissiveMap = map; m.emissiveIntensity = 1; } return m;
}
const planes = new Map();
export function decal(parent, w, h, map, opts = {}) {
  const key = w + 'x' + h; if (!planes.has(key)) planes.set(key, new THREE.PlaneGeometry(w, h));
  const m = new THREE.Mesh(planes.get(key), decalMaterial(map, opts)); m.position.set(opts.x ?? 0, opts.y ?? 0, opts.z ?? .002); m.renderOrder = 2; m.receiveShadow = true; parent.add(m); return m;
}
const glyphTex = new Map();
export function glyphTexture(id, opts = {}) { const k = id + JSON.stringify(opts); if (!glyphTex.has(k)) glyphTex.set(k, engraved(256, 256, x => strokeGlyph(x, id, 22, 22, 212, opts.width ?? 7), opts)); return glyphTex.get(k); }
export function textTexture(w, h, text, { size = 44, font = 'Cormorant', weight = 600, style = '', line = 1.15, ...o } = {}) { return engraved(w, h, x => { x.font = `${style} ${weight} ${size}px ${font}, serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; const rows = text.split('\n').length; wrapText(x, text, w / 2, h / 2 - (rows - 1) * size * line / 2, w * .94, size * line); }, o); }

// ---------------------------------------------------------------- Wasser, Feuer, Luft
let rippleTex;
function ripples() {
  if (rippleTex) return rippleTex;
  const n = 256, c = canvas(n, n), x = c.getContext('2d'), d = x.createImageData(n, n), T = 2 * Math.PI / n;
  const H = (i, j) => { let s = 0; for (const [a, b, p, w] of [[1, 2, 0, 1], [3, -1, 1.3, .7], [-2, 4, 2.1, .5], [5, 3, .4, .35], [-4, -6, 3.3, .25], [7, -5, 5, .18]]) s += Math.sin((a * i + b * j) * T + p) * w; return s; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const dx = H(i + 1, j) - H(i - 1, j), dy = H(i, j + 1) - H(i, j - 1), k = (j * n + i) * 4, l = 1 / Math.hypot(dx * 3, dy * 3, 1); d.data.set([(-dx * 3 * l * .5 + .5) * 255, (-dy * 3 * l * .5 + .5) * 255, (l * .5 + .5) * 255, 255], k); }
  x.putImageData(d, 0, 0); rippleTex = new THREE.CanvasTexture(c); rippleTex.wrapS = rippleTex.wrapT = THREE.RepeatWrapping; return rippleTex;
}
export function water(core, geometry, { color = 0x0b2a2a, opacity = .86, repeat = 1, speed = .02, bump = .35, emissive = 0, rough = .07 } = {}) {
  const map = ripples().clone(); map.needsUpdate = true; map.repeat.setScalar(repeat);
  const m = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, transparent: true, opacity, normalMap: map, normalScale: new THREE.Vector2(bump, bump), envMapIntensity: 1.6, emissive, depthWrite: false }));
  core.onFrame.push(dt => { map.offset.x += dt * speed; map.offset.y += dt * speed * .6; }); m.userData.normal = map; return m;
}
export function flame(core, size = .1, color = 0xffa040, { base = 0x4070ff, power = 5 } = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size * 2.2).translate(0, size * .75, 0), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: { value: Math.random() * 50 }, c: { value: new THREE.Color(color) }, b: { value: new THREE.Color(base) }, p: { value: power } },
    vertexShader: 'varying vec2 v; void main(){ v = uv; vec3 s = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), 1.); vec4 w = modelMatrix * vec4(0., 0., 0., 1.); vec3 d = cameraPosition - w.xyz; d.y = 0.; d = normalize(d + vec3(1e-5)); vec3 r = vec3(d.z, 0., -d.x); w.xyz += r * position.x * s.x + vec3(0., 1., 0.) * position.y * s.y; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float t, p; uniform vec3 c, b; varying vec2 v; float h(vec2 x){ return fract(sin(dot(x, vec2(127.1, 311.7))) * 43758.5); } float n(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
      void main(){ vec2 q = v; float w = (n(vec2(q.x * 3., q.y * 3. - t * 2.6)) - .5) * .34 * q.y + sin(t * 3.) * .04 * q.y; float x = (q.x - .5 + w) * 2.; float r = mix(.42, .02, pow(q.y, 1.25)) * smoothstep(0., .13, q.y); float a = smoothstep(r + .22, r - .12, abs(x)) * smoothstep(1., .55, q.y); float core = smoothstep(r * .8 + .05, 0., abs(x)) * smoothstep(.75, .1, q.y); vec3 k = mix(c, vec3(1., .92, .7), core * .75); k = mix(b * .8, k, smoothstep(.02, .22, q.y)); gl_FragColor = vec4(k * a * p, a); }`,
  }));
  core.onFrame.push(dt => { m.material.uniforms.t.value += dt; }); m.renderOrder = 5; m.frustumCulled = false; return m;
}
let glowTex;
export function glow(size, color, opacity = .5) {
  if (!glowTex) { const c = canvas(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.38)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); glowTex = new THREE.CanvasTexture(c); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(size); s.renderOrder = 4; s.raycast = () => {}; return s;
}
export function dust(core, box, count, { color = 0xbfd4e0, size = 9, speed = .05, rise = 0, opacity = .5 } = {}) {
  const n = Math.round(count * core.q.particles), p = new Float32Array(n * 3), s = new Float32Array(n); const [a, b] = box;
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) p[i * 3 + k] = a[k] + Math.random() * (b[k] - a[k]); s[i] = Math.random(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, c: { value: new THREE.Color(color) }, z: { value: size }, o: { value: opacity }, lo: { value: new THREE.Vector3(...a) }, hi: { value: new THREE.Vector3(...b) }, v: { value: speed }, r: { value: rise } },
    vertexShader: 'attribute float s; uniform float t, z, v, r; uniform vec3 lo, hi; varying float a; void main(){ vec3 p = position; p += vec3(sin(t * v * 3. + s * 40.), cos(t * v * 2. + s * 70.), sin(t * v * 2.5 + s * 90.)) * .35; p.y = lo.y + mod(p.y - lo.y + t * r * (.5 + s), hi.y - lo.y); vec4 e = modelViewMatrix * vec4(p, 1.); a = (.35 + .65 * sin(t * (.4 + s) + s * 30.)) * smoothstep(.25, 1.2, -e.z); gl_PointSize = z * (.4 + s) / max(.5, -e.z); gl_Position = projectionMatrix * e; }',
    fragmentShader: 'uniform vec3 c; uniform float o; varying float a; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(c, smoothstep(.5, 0., d) * max(a, 0.) * o); }' });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.raycast = () => {}; core.onFrame.push(dt => { m.uniforms.t.value += dt; }); return pts;
}
export function shaft(core, r0, r1, h, color, opacity = .12) { // Lichtkegel, Spitze oben
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 40, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(color) }, o: { value: opacity }, t: { value: 0 } },
    vertexShader: 'varying vec2 v; varying vec3 n, e, w; void main(){ v = uv; vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; n = normalize(mat3(modelMatrix) * normal); e = normalize(cameraPosition - p.xyz); gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: 'uniform vec3 c; uniform float o, t; varying vec2 v; varying vec3 n, e, w; void main(){ float f = pow(abs(dot(n, e)), 2.4); float q = .72 + .28 * sin(w.x * 5. + w.y * 1.4 + t * .3) * sin(w.z * 6. - t * .23); gl_FragColor = vec4(c, f * o * q * smoothstep(0., .22, v.y) * smoothstep(1., .8, v.y)); }' }));
  core.onFrame.push(dt => { m.material.uniforms.t.value += dt; }); m.raycast = () => {}; m.renderOrder = 3; return m;
}
export function steam(core, { size = .3, color = 0xffffff, opacity = .25, height = .8, count = 10 } = {}) {
  const g = new THREE.Group(), list = []; for (let i = 0; i < count; i++) { const s = glow(size, color, 0); s.material.blending = THREE.NormalBlending; g.add(s); list.push({ s, p: i / count, a: Math.random() * 6 }); }
  g.userData.amount = 1; g.userData.color = c => list.forEach(l => l.s.material.color.set(c));
  core.onFrame.push(dt => { for (const l of list) { l.p = (l.p + dt * .22) % 1; l.s.position.set(Math.sin(l.a + l.p * 4) * .08 * l.p, l.p * height, Math.cos(l.a * 2 + l.p * 3) * .08 * l.p); l.s.scale.setScalar(size * (.4 + l.p * 1.4)); l.s.material.opacity = opacity * Math.sin(l.p * Math.PI) * g.userData.amount; } }); return g;
}
// Nachthimmel mit Sternen, Mond, Wolken und Bergen
export function sky(core, { top = 0x060c1e, low = 0x1d2f52, moon = [.45, .62, .5], stars = 1, cloud = .3, cloudColor = 0x33456a, hills = 0x05080f, speed = .01, power = 1 } = {}) {
  const u = { t: { value: 0 }, a: { value: new THREE.Color(top) }, b: { value: new THREE.Color(low) }, m: { value: new THREE.Vector3(...moon).normalize() }, s: { value: stars }, c: { value: cloud }, k: { value: new THREE.Color(cloudColor) }, h: { value: new THREE.Color(hills) }, f: { value: 0 }, p: { value: power }, v: { value: speed } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(60, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: u, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float t, s, c, f, p, v; uniform vec3 a, b, m, k, h; varying vec3 d;
      float H(vec3 x){ return fract(sin(dot(x, vec3(12.9898, 78.233, 37.719))) * 43758.5453); } float N(vec3 x){ vec3 i = floor(x), g = fract(x); g = g * g * (3. - 2. * g); return mix(mix(mix(H(i), H(i + vec3(1,0,0)), g.x), mix(H(i + vec3(0,1,0)), H(i + vec3(1,1,0)), g.x), g.y), mix(mix(H(i + vec3(0,0,1)), H(i + vec3(1,0,1)), g.x), mix(H(i + vec3(0,1,1)), H(i + 1.), g.x), g.y), g.z); }
      float F(vec3 x){ return N(x) * .5 + N(x * 2.1) * .27 + N(x * 4.3) * .15 + N(x * 8.7) * .08; }
      void main(){ vec3 n = normalize(d); float y = n.y; vec3 col = mix(b, a, smoothstep(-.02, .55, y));
        vec3 q = n * 95., i = floor(q); float r = H(i); vec3 o = fract(q) - .5 - (vec3(H(i + 3.), H(i + 5.), H(i + 9.)) - .5) * .6; float st = step(.965, r) * smoothstep(.20, .0, length(o)) * (.4 + 1.8 * fract(r * 91.)) * (.75 + .25 * sin(t * 2. + r * 300.));
        float cl = smoothstep(.62 - c * .42, .92 - c * .30, F(vec3(n.x, n.y * 1.6, n.z) * 3.2 + vec3(t * v, 0., t * v * .6))); float g = max(dot(n, m), 0.);
        col += vec3(.9, .95, 1.1) * st * s * (1. - cl) * smoothstep(.02, .3, y); col += vec3(1.5, 1.6, 1.8) * smoothstep(.99925, .99945, g) * (1. - cl * .8); col += vec3(.25, .33, .5) * (pow(g, 90.) * .7 + pow(g, 9.) * .22);
        col = mix(col, k * (.55 + .9 * pow(g, 5.) + f * 5.), cl * min(1., c * 1.7)); col += vec3(.7, .75, 1.) * f * .35;
        float az = atan(n.z, n.x), hill = .05 + .055 * N(vec3(az * 3., 1., 4.)) + .03 * N(vec3(az * 11., 2., 7.)); col = mix(col, h, smoothstep(hill + .004, hill - .004, y)); gl_FragColor = vec4(col * p, 1.); }` }));
  core.onFrame.push(dt => { u.t.value += dt; }); m.userData.keep = true; m.renderOrder = -10; m.frustumCulled = false; m.raycast = () => {}; return m;
}
