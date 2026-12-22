// Bewegung, Umsehen, Nahansicht, Zeiger
import * as THREE from 'three';
const EYE = 1.62, R = .27;
export function createPlayer(core, game, canvas) {
  const cam = core.camera, touch = matchMedia('(pointer: coarse)').matches, keys = new Set(), stick = { x: 0, y: 0 }, ptr = new THREE.Vector2(9, 9), ray = new THREE.Raycaster();
  const P = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, focus: null, enabled: false, sens: 1, lock: false, touch, hover: null, goal: null, bobbing: true };
  let bob = 0, stepAcc = 0, from = null, blend = 1, speed = .75, shot = null, press = null, hoverT = 0; const eye = new THREE.Vector3(), tv = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), look = new THREE.Matrix4(), e = new THREE.Euler(0, 0, 0, 'YXZ');

  P.place = ([x, y, yaw = 0, pitch = 0, z = null]) => { P.x = x; P.y = y; P.yaw = yaw; P.pitch = pitch; P.goal = null; P.focus = null; shot = null; blend = 1; from = null; P.z = heightAt(x, y, z) ?? heightAt(x, y, null) ?? 0; core.fov = 66; core.applyFov(); };
  const within = (a, x, y) => a.c ? Math.hypot(x - a.c[0], y - a.c[1]) < a.c[2] : x >= a.r[0] && x <= a.r[2] && y >= a.r[1] && y <= a.r[3]; const areas = () => game.room?.def.walk.filter(a => !a.if || a.if(game.world.state)) ?? [];
  function heightAt(x, y, z) { let best = null; for (const a of areas()) { if (!within(a, x, y)) continue; const h = typeof a.z === 'function' ? a.z(x, y) : a.z ?? 0; if (z !== null && Math.abs(h - z) > .45) continue; if (best === null || Math.abs(h - (z ?? 0)) < Math.abs(best - (z ?? 0))) best = h; } return best; }
  function free(x, y, z = P.z, pad = R) { const h = heightAt(x, y, z); if (h === null) return null; for (const o of game.room.def.solid) { if (o.if && !o.if(game.world.state) || (o.z ?? 0) > h + 1.2 || (o.z ?? 0) < h - 1.2) continue; if (o.c ? Math.hypot(x - o.c[0], y - o.c[1]) < o.c[2] + pad : x > o.r[0] - pad && x < o.r[2] + pad && y > o.r[1] - pad && y < o.r[3] + pad) return null; } return h; }
  P.free = free;

  // --- Wegsuche: von den Füßen aus alle begehbaren Felder fluten, das günstigste nehmen, den Weg glattziehen
  const CELL = .17, DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];
  function flood() {
    const key = (i, j, h) => (i + 300) * 1e4 + (j + 300) * 10 + Math.round(h * 2), start = { i: 0, j: 0, x: P.x, y: P.y, z: P.z, c: 0, from: null }, seen = new Map([[key(0, 0, P.z), start]]), buckets = [[start]], out = [];
    for (let c = 0; c < buckets.length; c++) for (const n of buckets[c] ?? []) {
      if (n.c !== c || n.done) continue; n.done = true; out.push(n); const open = [];
      DIRS.forEach(([a, b], k) => { if (k > 3 && !(open[k - 4] && open[(k - 3) % 4])) return; const i = n.i + a, j = n.j + b, x = P.x + i * CELL, y = P.y + j * CELL, h = free(x, y, n.z); if (h === null) return; open[k] = true; const q = key(i, j, h), d = c + (k > 3 ? 14 : 10) + (free(x, y, n.z, R + .05) === null ? 25 : 0); let m = seen.get(q); // knapp an Möbeln vorbei nur, wenn es sein muss
        if (m && m.c <= d) return; if (!m) seen.set(q, m = { i, j, x, y, z: h }); m.c = d; m.from = n; (buckets[d] ??= []).push(m); });
    }
    return out;
  }
  const clear = (a, b) => { const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(d / .07); let z = a.z; for (let k = 1; k <= n; k++) { z = free(a.x + (b.x - a.x) * k / n, a.y + (b.y - a.y) * k / n, z, R + .015); if (z === null) return null; } return z; };
  function trace(n) { const all = []; for (; n; n = n.from) all.unshift(n); const out = []; for (let i = 0; i < all.length - 1;) { let j = all.length - 1; while (j > i + 1 && !(Math.abs((clear(all[i], all[j]) ?? 99) - all[j].z) < .2)) j = Math.max(i + 1, j - Math.max(1, (j - i) / 6 | 0)); out.push(all[j]); i = j; } return out; }
  const least = (list, f) => { let b = null, v = Infinity; for (const n of list) { const q = f(n); if (q < v) { v = q; b = n; } } return b; };
  const ramp = n => areas().some(a => typeof a.z === 'function' && within(a, n.x, n.y) && Math.abs(a.z(n.x, n.y) - n.z) < .1), flat = (n, x, y) => Math.hypot(n.x - x, n.y - y);
  // Zum Punkt gehen, oder so nah heran, wie es geht
  function walkTo(x, y, z) {
    const all = flood(); let n = least(all, n => Math.hypot(n.x - x, n.y - y) + (n.z > z + .12 ? 3 : Math.abs(z - n.z) * .3) + n.c * 2e-4); // ein Klick an die Wand meint den Boden darunter, nicht die Galerie darüber
    if (!n || Math.hypot(n.x - x, n.y - y) > 2.2 || Math.abs(n.z - z) > 2.1) return false;
    const step = n.z < z - .25 || ramp(n) ? least(all.filter(m => flat(m, x, y) < .6 && Math.abs(m.z - z) < 1.1 && ramp(m)), m => flat(m, x, y)) : null; let exact = false;
    if (step) { n = step; const up = Math.sign(Math.round((n.z - P.z) * 3)); n = least(all.filter(m => up && (m.z - n.z) * up > 0 && Math.abs(m.z - n.z) < .75 && flat(m, n.x, n.y) < 1.3 && !ramp(m)), m => m.c) ?? n; } // Geländer oder Stufe meint die Treppe, und kurz vor dem Ende geht es ganz hinauf oder hinunter
    else if (z - n.z > .35) { const h = n.z; n = least(all.filter(m => Math.abs(m.z - h) < .2 && flat(m, x, y) < 2.6), m => Math.abs(flat(m, x, y) - .95) + m.c * 2e-4) ?? n; } // vor einer Wand mit etwas Abstand stehen bleiben
    else exact = true;
    const pts = trace(n), end = exact ? clear(n, { x, y }) : null; if (end !== null && Math.abs(end - n.z) < .2) pts.push({ x, y, z: end }); if (!pts.length) return false; P.goal = { pts, t: 0, to: [x, y, z] }; return true;
  }
  // Zu etwas Entferntem gehen und es dann benutzen
  function walkUse(hit) {
    const { point: p, hot } = hit, x = p.x, y = -p.z, far = n => Math.hypot(n.x - x, n.y - y, n.z + EYE - p.y), all = flood(); let near = all.filter(n => far(n) < 2.1 && Math.abs(n.z + EYE - p.y) < 1.95).sort((a, b) => a.c - b.c);
    if (!near.length) { const n = least(all, far); if (!n || far(n) > 3.3) return false; near = [n]; }
    let best = near[0]; if (!hot.through) for (let k = 0; k < near.length; k += Math.max(1, near.length / 12 | 0)) { const n = near[k]; eye.set(n.x, n.z + EYE, -n.y); ray.set(eye, tv.subVectors(p, eye).normalize()); ray.near = 0; ray.far = eye.distanceTo(p) - .15; hits.length = 0; ray.intersectObjects(game.room.statics, false, hits); if (!hits.length) { best = n; break; } }
    P.goal = { pts: trace(best), t: 0, hit, turn: true }; return true;
  }
  function step(dx, dy) { let h = free(P.x + dx, P.y + dy); if (h !== null) { P.x += dx; P.y += dy; P.z = h; return true; } h = free(P.x + dx, P.y); if (h !== null && Math.abs(dx) > 1e-5) { P.x += dx; P.z = h; return true; } h = free(P.x, P.y + dy); if (h !== null && Math.abs(dy) > 1e-5) { P.y += dy; P.z = h; return true; } return false; }

  const cut = (s = .75) => { from = { p: cam.position.clone(), q: cam.quaternion.clone(), f: core.fov }; blend = 0; speed = s; };
  P.enter = name => { if (P.focus === name) return; cut(); shot = null; P.focus = name; P.goal = null; keys.clear(); if (document.pointerLockElement) document.exitPointerLock(); game.onFocus(name); };
  P.leave = () => { if (!P.focus) return; const up = game.room.def.parent?.(P.focus); if (up) return P.enter(up); cut(); shot = null; const t = game.room.$('tgt_' + P.focus).getWorldPosition(tv), dx = t.x - P.x, dy = -t.z - P.y, d = Math.hypot(dx, dy); if (d > .3) { P.yaw = Math.atan2(-dx, dy); P.pitch = THREE.MathUtils.clamp(Math.atan2(t.y - P.z - EYE, d), -.55, .4); } P.focus = null; game.onFocus(null); };
  // Kurzer Blick auf etwas, das sich gerade verändert hat. Ein Klick bricht ihn ab.
  P.glance = (p, t, { hold = 2.2, fov = 56, blend: b = 1, done } = {}) => { cut(b); P.goal = null; keys.clear(); shot = { p, t, q: new THREE.Quaternion().setFromRotationMatrix(look.lookAt(p, t, THREE.Object3D.DEFAULT_UP)), left: hold, fov, done }; };
  const endShot = () => { const d = shot.done; shot = null; cut(.8); d?.(); };
  // Worauf die Kamera gerade gerichtet ist: Schwenk oder Nahansicht
  P.aim = out => shot ? out.copy(shot.t) : P.focus ? game.room.$('tgt_' + P.focus).getWorldPosition(out) : null;

  // --- Treffer unter dem Zeiger
  const hits = [];
  const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  const solidHit = i => { const m = i.object.material; return !(m.transparent && !m.depthWrite) && shown(i.object); };
  // Was sieht man an dieser Stelle wirklich? Liefert Punkt, Abstand und ob es freier Boden ist.
  function sight(reach) {
    const room = game.room; ray.far = reach; hits.length = 0; ray.intersectObjects(room.statics, false, hits); const st = hits.find(solidHit); hits.length = 0; ray.intersectObjects(room.movers(), false, hits); const dy = hits.find(solidHit), v = !st || dy && dy.distance < st.distance ? dy : st; if (!v) return null;
    const p = v.point, h = free(p.x, -p.z, p.y, .02); return { point: p.clone(), distance: v.distance, wall: st?.distance ?? Infinity, floor: h !== null && Math.abs(h - p.y) < .05 };
  }
  const box = new THREE.Box3(), size = new THREE.Vector3();
  const zoneScore = (h, o, v) => { const b = o.geometry.boundingBox ?? (o.geometry.computeBoundingBox(), o.geometry.boundingBox); box.copy(b).expandByScalar(.04); if (!v || !box.containsPoint(o.worldToLocal(tv.copy(v.point)))) return null; b.getSize(size); return Math.cbrt(size.x * size.y * size.z); };
  P.pick = (pt = ptr, reach = P.focus ? 8 : 3.4) => {
    const room = game.room; if (!room || shot) return null; ray.setFromCamera(pt, cam); ray.near = 0; ray.far = reach; const list = [];
    for (const h of room.hots) { if (P.focus ? h.at !== P.focus && !(h.any && h.any.includes(P.focus)) : !!h.at) continue; if (!h.enabled()) continue; hits.length = 0; ray.intersectObject(h.obj, true, hits); const t = hits.find(i => i.object.userData.hot === h && !i.object.isSprite); if (t) list.push({ hot: h, distance: t.distance, point: t.point.clone(), object: t.object }); }
    if (!list.length) return null; const v = sight(reach + 2); let best = null;
    for (const c of list) { // erst das sichtbare Ding selbst, dann die kleinste Zone um den sichtbaren Punkt, dann die nächste Zone davor
      const h = c.hot, prio = h.prio ?? 0; if (!h.through && v && c.distance > v.wall + .12) continue; let s;
      if (shown(c.object)) s = (!v || c.distance <= v.distance + .12 ? -20 : 60) + c.distance - prio; else { if (!P.focus && v?.floor && !h.floor && !h.through) continue; const k = zoneScore(h, c.object, v); s = k === null ? 100 + c.distance - prio : k - prio; }
      if (!best || s < best.s) best = { ...c, s };
    }
    return best;
  };
  // Klick ins Leere: hingehen. Liegt weiter hinten etwas Benutzbares, hingehen und benutzen.
  function walkClick() {
    const far = P.pick(ptr, 14); if (far && walkUse(far)) return; ray.setFromCamera(ptr, cam); ray.near = 0; const v = sight(16); if (v && walkTo(v.point.x, -v.point.z, v.point.y)) return;
    const d = ray.ray.direction, o = ray.ray.origin; if (d.y > -.05) return; const t = (P.z - o.y) / d.y; if (t < 9) walkTo(o.x + d.x * t, -(o.z + d.z * t), P.z);
  }

  const toPtr = ev => { const r = canvas.getBoundingClientRect(); return ptr.set((ev.clientX - r.left) / r.width * 2 - 1, 1 - (ev.clientY - r.top) / r.height * 2); };
  canvas.addEventListener('pointerdown', ev => {
    if (!P.enabled || press) return; toPtr(ev); if (shot) { if (blend >= 1) endShot(); return; } if (P.focus && blend < .85) return; if (ev.button === 2) { P.leave(); return; } if (ev.button) return;
    if (P.lock && !touch && !P.focus && !document.pointerLockElement) { canvas.requestPointerLock?.()?.catch?.(() => {}); }
    try { canvas.setPointerCapture(ev.pointerId); } catch {}
    press = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, lx: ev.clientX, ly: ev.clientY, moved: false, hit: P.focus ? P.pick() : null }; press.hit?.hot.drag?.start?.(press.hit);
  });
  canvas.addEventListener('pointermove', ev => {
    if (!P.enabled) return;
    if (document.pointerLockElement === canvas) { turn(ev.movementX, ev.movementY, .0021); ptr.set(0, 0); return; }
    if (ev.pointerType !== 'touch' || press) toPtr(ev); if (press?.id !== ev.pointerId) return;
    const dx = ev.clientX - press.lx, dy = ev.clientY - press.ly; if (!press.moved && Math.hypot(ev.clientX - press.x, ev.clientY - press.y) < (ev.pointerType === 'touch' ? 9 : 4)) return;
    press.moved = true; press.lx = ev.clientX; press.ly = ev.clientY;
    if (P.focus) press.hit?.hot.drag?.move?.({ dx, dy, hit: press.hit, tx: ev.clientX - press.x, ty: ev.clientY - press.y, ptr, ray: () => { ray.setFromCamera(ptr, cam); return ray.ray; } }); else { if (P.goal) P.goal.turn = false; turn(dx, dy, touch ? .0052 : .0036); }
  });
  const up = ev => {
    if (press?.id !== ev.pointerId) return; const p = press; press = null; if (!P.enabled) return; if (ev.pointerType !== 'touch') toPtr(ev);
    if (p.moved) { p.hit?.hot.drag?.end?.(); return; } if (ev.type !== 'pointerup') return;
    const h = P.pick(); if (h) game.use(h); else if (!P.focus && !shot && document.pointerLockElement !== canvas) walkClick();
    if (ev.pointerType === 'touch') { ptr.set(9, 9); }
  };
  canvas.addEventListener('touchend', ev => { if (ev.cancelable) ev.preventDefault(); }, { passive: false }); // sonst trifft derselbe Tipp das gerade geöffnete Fenster
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('contextmenu', ev => ev.preventDefault()); canvas.addEventListener('pointerleave', () => { if (!press) ptr.set(9, 9); });
  function turn(dx, dy, k) { P.yaw -= dx * k * P.sens; P.pitch = THREE.MathUtils.clamp(P.pitch - dy * k * P.sens, -1.35, 1.35); }
  addEventListener('keydown', ev => { if (/INPUT|TEXTAREA|SELECT/.test(ev.target.tagName)) return; if (P.enabled) { if (shot) { if (blend >= 1) endShot(); return; } keys.add(ev.code); if (P.focus && /^Key[WASD]$|^Arrow/.test(ev.code) && game.focusKey?.(ev.code)) return; if (P.focus && /^KeyS$|^ArrowDown$/.test(ev.code)) P.leave(); if (ev.code === 'KeyE' || ev.code === 'Enter') { const h = P.pick(ptr.x > 5 ? ptr.clone().set(0, 0) : ptr); if (h) game.use(h); else if (!P.focus) { if (ptr.x > 5) ptr.set(0, 0); walkClick(); } } } });
  addEventListener('keyup', ev => keys.delete(ev.code)); addEventListener('blur', () => keys.clear());
  P.stick = stick;

  P.update = dt => {
    if (shot && blend >= 1 && (shot.left -= dt) <= 0) endShot();
    if (P.enabled && !P.focus && !shot && blend >= 1) {
      let f = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) + stick.y, s = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0) + stick.x; if (keys.has('ArrowLeft')) P.yaw += dt * 1.9; if (keys.has('ArrowRight')) P.yaw -= dt * 1.9;
      let vx = 0, vy = 0; const l = Math.hypot(f, s);
      if (l > .05) { P.goal = null; f /= Math.max(1, l); s /= Math.max(1, l); vx = -Math.sin(P.yaw) * f + Math.cos(P.yaw) * s; vy = Math.cos(P.yaw) * f + Math.sin(P.yaw) * s; }
      let v = (keys.has('ShiftLeft') ? 3.6 : 2.3) * dt; const G = P.goal;
      if (G) {
        G.t += dt; while (G.pts.length && Math.hypot(G.pts[0].x - P.x, G.pts[0].y - P.y) < (G.pts.length > 1 ? .10 : .03)) G.pts.shift(); if (G.t > 20) P.goal = null;
        else if (!G.pts.length) { P.goal = null; if (G.hit && G.hit.hot.enabled()) return game.use(G.hit); }
        else { const dx = G.pts[0].x - P.x, dy = G.pts[0].y - P.y, d = Math.hypot(dx, dy); v = Math.min(d, 2.9 * dt); vx = dx / d; vy = dy / d; }
        if (P.goal && G.turn) { const p = G.hit.point, dx = p.x - P.x, dy = -p.z - P.y, q = Math.min(1, dt * 3.2); P.yaw += Math.atan2(Math.sin(Math.atan2(-dx, dy) - P.yaw), Math.cos(Math.atan2(-dx, dy) - P.yaw)) * q; P.pitch += (THREE.MathUtils.clamp(Math.atan2(p.y - P.z - EYE, Math.hypot(dx, dy)), -.6, .5) - P.pitch) * q; }
      }
      if (vx || vy) { if (!step(vx * v, vy * v)) { const g = P.goal; P.goal = null; const n = (g?.again ?? 0) + 1; if (g && n < 6 && (g.hit ? walkUse(g.hit) : walkTo(...g.to))) Object.assign(P.goal, { again: n, t: g.t, turn: g.turn }); } else { bob += dt * 7.5; stepAcc += v; if (stepAcc > .85) { stepAcc = 0; game.audio.step(game.room.def.floor); } } }
    }
    const pose = (p, q) => { if (shot) { p.copy(shot.p); q.copy(shot.q); return shot.fov; } if (P.focus) { const a = game.room.$('cam_' + P.focus), t = game.room.$('tgt_' + P.focus); a.getWorldPosition(p); const tp = t.getWorldPosition(new THREE.Vector3()); look.lookAt(p, tp, THREE.Object3D.DEFAULT_UP); q.setFromRotationMatrix(look); e.set(0, 0, 0); if (Math.abs(ptr.x) <= 1) { e.y = -ptr.x * .035; e.x = ptr.y * .025; } q.multiply(q2.setFromEuler(e)); return game.room.def.fov?.[P.focus] ?? 48; } p.set(P.x, P.z + EYE + (P.bobbing ? Math.sin(bob) * .018 : 0), -P.y); q.setFromEuler(e.set(P.pitch, P.yaw, 0)); return 66; };
    const side = P.focus && !shot && game.world.state.items.length ? (touch ? -34 : 48) : 0; if (Math.abs(side - core.shift) > .5) { core.shift += (side - core.shift) * Math.min(1, dt * 7); if (Math.abs(side - core.shift) <= .5) core.shift = side; core.applyFov(); }
    const fov = pose(eye, q1);
    if (blend < 1) { blend = Math.min(1, blend + dt / speed); const k = blend * blend * (3 - 2 * blend); cam.position.lerpVectors(from.p, eye, k); cam.quaternion.slerpQuaternions(from.q, q1, k); core.fov = from.f + (fov - from.f) * k; core.applyFov(); } else { cam.position.lerp(eye, P.focus ? 1 : Math.min(1, dt * 25)); cam.quaternion.slerp(q1, P.focus ? Math.min(1, dt * 7) : 1); if (core.fov !== fov) { core.fov = fov; core.applyFov(); } }
    if ((hoverT -= dt) <= 0) { hoverT = .09; const h = P.enabled && blend >= 1 && !shot && !(press?.moved) && !(touch && ptr.x > 5 && P.focus) ? P.pick(touch && !P.focus ? new THREE.Vector2(0, 0) : ptr) : null; if (h?.hot !== P.hover?.hot || h) { P.hover = h; } if (!h) P.hover = null; game.onHover(P.hover, press?.moved); }
  };
  // Leises Aufhelllicht in der Nahansicht
  P.fill = (l, dt) => { const df = game.room.def.fill ?? .55, k = (typeof df === 'object' ? df[P.focus] ?? df.rest : df) * (P.focus && !shot ? 1 : 0); let I = 0; if (P.focus && !shot) { const d = game.room.$('tgt_' + P.focus).getWorldPosition(fv).distanceTo(cam.position); I = k * d * d; l.position.set(-.5, .55, .2).multiplyScalar(d * .6).applyQuaternion(cam.quaternion).add(cam.position); } l.intensity += (I - l.intensity) * Math.min(1, dt * 3.5); }; const fv = new THREE.Vector3();
  P.settled = () => blend >= 1 && !shot;
  // Prüfwerkzeug: Bildschirmposition eines Punktes
  P.project = v => { const p = v.clone().project(cam), r = canvas.getBoundingClientRect(); return { x: r.left + (p.x + 1) / 2 * r.width, y: r.top + (1 - p.y) / 2 * r.height, front: p.z < 1 }; };
  return P;
}
