// Lädt einen Raum und stellt den Raum-Skripten Werkzeuge bereit
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { bakedMaterial } from './materials.js';
import * as M from './materials.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), tex = new THREE.TextureLoader();
export const b2t = (x, y, z) => new THREE.Vector3(x, z, -y); // Blender -> Three
const load = (url, onProgress) => new Promise((ok, fail) => loader.load(url, ok, e => onProgress?.(e.loaded / (e.total || 2e7)), fail));

export async function loadItems() { const g = await load('assets/rooms/items.glb'); const map = {}; for (const o of [...g.scene.children]) map[o.name] = o; return map; }

export async function loadRoom(core, def, game, onProgress) {
  const [gltf, ...maps] = await Promise.all([load(`assets/rooms/${def.file}.glb`, onProgress), ...def.groups.map(g => tex.loadAsync(`assets/rooms/${def.file}_${g}.webp`))]);
  const scene = new THREE.Scene(), root = gltf.scene, nodes = {}; scene.add(root);
  const rc = Object.create(core); rc.onFrame = [];
  maps.forEach(t => { t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; });
  const lm = { value: new THREE.Vector3(1, 1, 1) }, cache = new Map(), statics = [];
  root.traverse(o => {
    nodes[o.name] ??= o; if (!o.isMesh) return;
    const st = /^st_(tex|vtx)/.exec(o.name) ?? /^st_(tex|vtx)/.exec(o.parent?.name ?? '');
    for (const t of [o.material.map, o.material.normalMap, o.material.roughnessMap]) if (t) t.anisotropy = core.q.aniso;
    if (st) {
      const k = st[1] + o.material.uuid; if (!cache.has(k)) cache.set(k, bakedMaterial(o.material, { maps: st[1] === 'tex' ? maps : null, n: maps.length, uniforms: lm, spec: def.spec ?? 6 }));
      o.material = cache.get(k); o.castShadow = o.receiveShadow = true; statics.push(o); o.matrixAutoUpdate = false;
    } else { o.castShadow = o.receiveShadow = !o.material.transparent; if (o.material.transparent) { o.material.depthWrite = false; o.renderOrder = 1; } }
  });
  root.updateMatrixWorld(true);

  const hots = [], room = {
    def, scene, rc, nodes, statics, hots, lm: lm.value, game, core, THREE, M,
    $: n => { const o = nodes[n]; if (!o) throw Error(`${def.file}: Objekt ${n} fehlt`); return o; },
    pos: n => room.$(n).getWorldPosition(new THREE.Vector3()),
    // Anklickbares Objekt. o: { label, at (Station), focus (Station öffnen), use, drag, enabled, reach }
    hot(target, o) { const obj = typeof target === 'string' ? room.$(target) : target; const e = { obj, enabled: () => true, ...o }; hots.push(e); obj.traverse(c => { c.userData.hot = e; }); return e; },
    zone(x, y, z, w, d, h, o, rot = 0) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d)); m.position.copy(b2t(x, y, z)); m.rotation.y = rot; m.visible = false; m.userData.zone = true; scene.add(m); return room.hot(m, o); },
    zoneAt(name, w, h, d, o) { const p = room.$(name), m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d)); m.visible = false; m.userData.zone = true; p.add(m); m.position.z = o.z ?? 0; m.position.y = o.y ?? 0; return room.hot(m, o); },
    light(kind, x, y, z, color, intensity, { distance = 0, shadow = false, target, angle = .5, penumbra = .6, near = .05, radius = 2 } = {}) {
      const l = kind === 'spot' ? new THREE.SpotLight(color, intensity, distance, angle, penumbra, 2) : new THREE.PointLight(color, intensity, distance, 2); l.position.copy(b2t(x, y, z)); scene.add(l);
      if (kind === 'spot') { l.target.position.copy(b2t(...target)); scene.add(l.target); }
      if (shadow) { l.userData.casts = true; l.castShadow = core.q.shadows > 0 && !(core.q.spotOnly && !l.isSpotLight); l.shadow.mapSize.setScalar(core.q.shadows || 512); l.shadow.camera.near = near; l.shadow.bias = -.002; l.shadow.normalBias = .02; l.shadow.radius = radius; l.shadow.autoUpdate = false; l.shadow.needsUpdate = true; } return l;
    },
    shadows() { scene.traverse(l => { if (l.isLight && l.userData.casts) l.shadow.needsUpdate = true; }); },
    anim: core.anim, tween: core.tween, colorTo: core.colorTo, after: core.after, water: (g, o) => M.water(rc, g, o), sky: o => { const s = M.sky(rc, o); scene.add(s); return s; }, flame: (s, c, o) => M.flame(rc, s, c, o), glow: M.glow, group: (...n) => n.map(x => room.$(x)), steam: o => M.steam(rc, o), shaft: (...a) => M.shaft(rc, ...a),
    dust(a, b, n, o) { const p = b2t(...a), q = b2t(...b); const d = M.dust(rc, [[Math.min(p.x, q.x), Math.min(p.y, q.y), Math.min(p.z, q.z)], [Math.max(p.x, q.x), Math.max(p.y, q.y), Math.max(p.z, q.z)]], n, o); scene.add(d); return d; },
    candles({ size = .019, power = 1.9, halo = .16, dim = .17 } = {}) { const l = []; for (const [n, o] of Object.entries(nodes)) if (/^flame_\d/.test(n)) { const f = M.flame(rc, size, 0xffa850, { power }), g = M.glow(halo, 0xff9038, dim); g.position.y = size; o.add(f, g); l.push(f, g); } return l; },
    text(n, w, h, t, size, o = {}) { return room.decal(n, w, h, M.textTexture(Math.round(w * (o.res ?? 1600)), Math.round(h * (o.res ?? 1600)), t, { size, ...(o.gold ? { light: null, dark: 'rgba(255,214,140,.92)' } : { light: 'rgba(255,226,170,.35)', dark: 'rgba(14,9,5,.92)' }), ...o }), { z: o.z ?? .002, emissive: o.glow }); },
    board(n, w, h, px, o) { const c = M.canvas(px, Math.round(px * h / w)), tx = M.texture(c), d = room.decal(n, w, h, tx, o); return { mesh: d, draw(fn) { const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); fn(x, c.width, c.height); tx.needsUpdate = true; } }; },
    picture(n, w, h, px, svg, after) { const b = room.board(n, w, h, px), im = new Image(); im.onload = () => b.draw((x, W, H) => after(x, W, H, im)); im.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg.replaceAll('currentColor', '#24140a').replace('<svg ', '<svg width="900" height="620" ')); return b; },
    beam(from, to, r0, r1, color, opacity) { const a = b2t(...from), b = b2t(...to), m = M.shaft(rc, r0, r1, a.distanceTo(b), color, opacity); m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), a.clone().sub(b).normalize()); scene.add(m); return m; },
    decal: (n, w, h, map, o) => M.decal(typeof n === 'string' ? room.$(n) : n, w, h, map, o), frame: f => rc.onFrame.push(f),
    // Alles Sichtbare, was nicht fest verbaut ist
    movers: () => room.moverList ??= (() => { const l = []; scene.traverse(o => { if (o.isMesh && !o.userData.zone && !statics.includes(o) && o.geometry && !o.isInstancedMesh) l.push(o); }); return l; })(),
    glance: (from, to, o) => { if (!core.instant) game.player.glance(b2t(...from), b2t(...to), o); },
    // Etwas, das man nur ansehen kann
    remark(x, y, z, w, d, h, label, text, o = {}) { return room.zone(x, y, z, w, d, h, { label, use: () => game.ui.toast(typeof text === 'function' ? text() : text), idle: true, ...o }); },
    act: (n, d) => game.act(n, d), state: () => game.world.state,
    item(id, parent, { scale = 1, rot = [0, 0, 0], pos = [0, 0, 0] } = {}) { const o = game.items[id].clone(); o.position.set(...pos); o.rotation.set(...rot); o.scale.setScalar(scale); (parent ?? scene).add(o); o.traverse(c => { if (c.isMesh) c.castShadow = c.receiveShadow = true; }); return o; },
  };
  room.fill = new THREE.PointLight(0xffd2a0, 0, 0, 2); room.fill.userData.noProbe = true; scene.add(room.fill);
  room.mesh = n => { let m = null; room.$(n).traverse(o => { m ??= o.isMesh ? o : null; }); return m; };
  room.sync = def.setup(room) ?? (() => {});
  // Umgebungsspiegelung aus dem Raum selbst
  const rt = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cube = new THREE.CubeCamera(.1, 60, rt); cube.position.copy(b2t(...def.probe)); scene.add(cube);
  room.probe = () => { const hide = []; scene.traverse(o => { if ((o.isPoints || o.isSprite || (o.material?.isShaderMaterial && !o.userData.keep) || o.userData.noProbe) && o.visible) { o.visible = false; hide.push(o); } }); scene.environment = null; cube.update(core.renderer, scene); const pm = new THREE.PMREMGenerator(core.renderer), env = pm.fromCubemap(rt.texture); room.env?.dispose(); room.env = env; scene.environment = env.texture; scene.environmentIntensity = def.env ?? 1; pm.dispose(); hide.forEach(o => { o.visible = true; }); };
  core.instant = true; room.sync(game.world.state); core.instant = false;
  room.shadows(); room.probe(); core.renderer.shadowMap.needsUpdate = true;
  room.dispose = () => { scene.traverse(o => { if (o.isLight) o.dispose?.(); o.geometry?.dispose(); [].concat(o.material ?? []).forEach(m => { for (const v of Object.values(m)) if (v?.isTexture && !v.userData.shared) v.dispose(); m.dispose(); }); }); maps.forEach(t => t.dispose()); room.env?.dispose(); rt.dispose(); };
  return room;
}
