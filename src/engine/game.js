// Verbindet Spiellogik, Räume, Oberfläche und Speicherstand
import { createWorld, newState } from '../puzzles/world.js';
import { stepsFor } from '../puzzles/solver.js';
import { PUZZLES, ROOMS, ITEMS } from '../puzzles/data.js';
import { createCore } from './core.js';
import { createPlayer } from './player.js';
import { createAudio } from './audio.js';
import { createUI } from './ui.js';
import { createItemView } from './itemview.js';
import { loadRoom, loadItems } from './room.js';
import { readStore, writeStore, createActiveClock } from './save.js';
import { decorateItems } from './items.js';

const SAVE = 'arcanum2-save', OPT = 'arcanum2-options', SK = 'arcanum2-sketches';
const AVAILABLE = { p1: s => !s.open[1], p2: s => s.solved.p1 || s.p1.seen.length > 1, p3: s => s.solved.p2, p4: s => s.solved.p3, p5: s => s.solved.p7, p6: s => s.solved.p5, p7: () => 1, p8: s => s.solved.p6, p9: () => 1, p10: () => 1, p11: s => s.solved.p9 && s.solved.p10, p12: s => s.solved.p11, p13: s => s.open.cabinet, p14: () => 1, p15: () => 1, p16: s => s.open.cabinet, p17: () => 1, p18: s => s.solved.p17, p19: s => s.solved.p18, p20: s => s.solved.p19 };
const WAIT = [90e3, 180e3, 300e3];

export function createGame(canvas, roomDefs) {
  const weak = matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency ?? 8) <= 4;
  const g = { rooms: {}, room: null, selected: null, notes: '', sketches: readStore(SK, []), hints: {}, options: { volume: .8, music: .6, bright: 1, sens: 1, quality: weak ? 'mid' : 'high', lock: false, bob: true, ...readStore(OPT, {}) }, active: false };
  g.core = createCore(canvas, g.options.quality); g.audio = createAudio(); g.player = createPlayer(g.core, g, canvas); g.ui = createUI(g); g.clock = createActiveClock(0);
  const { core, player, ui, audio } = g; let saveT = 0, loading = null;
  core.onFrame.push((dt, t) => { if (!g.room) return; player.update(dt); player.fill(g.room.fill, dt); for (const f of g.room.rc.onFrame) f(dt, t); });
  audio.onThunder = () => g.room?.thunder?.();

  g.saved = () => readStore(SAVE, null);
  // Bricht dem Browser die Grafik weg (Speicher voll, Treiber neu gestartet), bleibt sonst nur ein schwarzes Bild
  canvas.addEventListener('webglcontextlost', () => { g.save(); if (g.room) g.ui.show('lost', '<h2>Die Grafik ist ausgefallen</h2><p>Dein Browser hat die 3D-Grafik beendet, meist weil der Grafikspeicher voll ist. Dein Spielstand ist gesichert. Hilft Neuladen nicht, schließe andere Programme oder stelle im Menü eine niedrigere Grafik ein.</p><button class="btn primary" style="margin-top:.8em" autofocus>Neu laden</button>').querySelector('.btn').addEventListener('click', () => location.reload()); });
  g.save = () => { if (!g.world || g.noSave) return; writeStore(SAVE, { world: g.world.state, pos: [player.x, player.y, player.yaw, player.pitch, player.z], time: g.clock.elapsed(), hints: g.hints, notes: g.notes }); };
  g.saveSoon = () => { clearTimeout(saveT); saveT = setTimeout(g.save, 300); };
  g.saveSketches = () => { while (!writeStore(SK, g.sketches) && g.sketches.length) g.sketches.shift(); };
  addEventListener('pagehide', g.save); setInterval(() => { if (g.active) g.save(); }, 15000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { g.clock.pause(); audio.suspend(); g.save(); } else { audio.resume(); if (g.active) g.clock.resume(); } });

  g.start = async (fresh, seed) => {
    const s = fresh ? null : g.saved(); if (fresh) { g.sketches = []; g.saveSketches(); }
    g.world = createWorld(s?.world ?? newState(seed)); g.hints = s?.hints ?? {}; g.notes = s?.notes ?? ''; g.clock = createActiveClock(s?.time ?? 0); audio.start(); audio.setVolume(g.options.volume); audio.setMusic(g.options.music);
    ui.loading(true); g.items ??= decorateItems(await loadItems()); g.itemView ??= createItemView(g.items); await g.enterRoom(g.world.state.room, s?.pos); { const t = document.querySelector('#title'); t.style.transition = 'none'; t.classList.add('off'); } document.querySelector('#hud').hidden = false; g.setActive(true); if (g.world.state.ending) g.world.state.ending = null; refresh();
  };
  g.enterRoom = async (n, pos) => {
    g.setActive(false); ui.loading(true, g.rooms[n] ? 1 : 0); const old = g.room?.def.id;
    if (!g.rooms[n]) { const keep = Object.keys(g.rooms).map(Number); if (keep.length >= 3 || core.quality === 'low') { const far = keep.filter(k => k !== old).sort((a, b) => Math.abs(b - n) - Math.abs(a - n))[0] ?? null; if (far) { g.rooms[far].dispose(); delete g.rooms[far]; } } await new Promise(r => setTimeout(r, 420)); g.rooms[n] = await loadRoom(core, roomDefs[n], g, f => ui.loading(true, f)); } else await new Promise(r => setTimeout(r, 420));
    core.clearTimers(); g.room = g.rooms[n]; core.setScene(g.room.scene); core.setQuality(core.quality); core.instant = true; g.room.sync(g.world.state); core.instant = false; g.room.shadows(); const d = g.room.def, gr = d.grade ?? {};
    core.grade.uTint.value.set(...(gr.tint ?? [1, 1, 1])); core.grade.uLift.value.set(...(gr.lift ?? [0, 0, 0])); core.grade.uSat.value = gr.sat ?? 1; expose();
    const sp = pos && g.player.enabled !== null ? pos : d.spawn[old ?? n - 1] ?? Object.values(d.spawn)[0]; player.place(sp); if (player.free(player.x, player.y) === null) player.place(Object.values(d.spawn)[0]);
    ui.focus(false); audio.room(n); core.frame(.016); core.frame(.016); ui.loading(false); ui.roomTitle(n); g.setActive(true); g.save();
    const next = roomDefs[n + 1]; if (next && !g.rooms[n + 1] && !navigator.connection?.saveData) core.after(15, () => { fetch(`assets/rooms/${next.file}.glb`, { priority: 'low' }).then(r => r.arrayBuffer()).catch(() => {}); });
  };
  const expose = () => { core.grade.uExposure.value = (g.room?.def.exposure ?? 1) * g.options.bright; };
  g.setActive = on => { g.active = on && !ui.open && !!g.room; player.enabled = g.active; if (g.active) g.clock.resume(); else { g.clock.pause(); ui.label(null); } core.grade.uDim.value = ui.open && ui.open !== 'menu' ? 1 : 0; };
  g.setOption = (k, v) => { g.options[k] = v; writeStore(OPT, g.options); apply(k); };
  function apply(k) { const o = g.options; if (k === 'volume') audio.setVolume(o.volume); if (k === 'music') audio.setMusic(o.music); if (k === 'sens') player.sens = o.sens; if (k === 'lock') { player.lock = o.lock; if (!o.lock) document.exitPointerLock?.(); } if (k === 'bob') player.bobbing = o.bob; if (k === 'bright') expose(); if (k === 'quality') { core.setQuality(o.quality); g.room?.shadows(); } }
  ['sens', 'lock', 'bob'].forEach(apply); document.addEventListener('pointerlockchange', () => document.body.classList.toggle('locked', !!document.pointerLockElement)); document.body.classList.toggle('touch', player.touch);

  // --- Spielen
  const refresh = () => { const s = g.world.state; if (g.selected && !s.items.includes(g.selected)) g.selected = null; ui.inventory(s.items, g.selected); };
  g.act = (name, data) => {
    const before = g.world.state.items.length, evs = g.world.act(name, data); const got = []; let msg = null, solved = null, note = '', swap = null;
    for (const e of evs) {
      if (e.type === 'item') { if (e.was) { if (g.selected === e.was) swap = e.item; continue; } audio.play('item'); got.push(ITEMS[e.item]); } else if (e.type === 'deny') { audio.play('deny'); msg = e.text; g.denied = true; } else if (e.type === 'solved') { solved = e.puzzle; } else if (e.type === 'doc') { ui.doc(e.doc); } else if (e.type === 'room') { audio.play('door'); g.enterRoom(e.room).catch(err => { console.error(err); document.querySelector('#loading p').textContent = 'Der nächste Raum lässt sich nicht laden. Lade die Seite neu, dein Stand ist gespeichert.'; }); } else if (e.type === 'ending') { finish(e.ending); } else if (e.type === 'note') { note = e.text; } else { audio.play(e.type); if (e.text) msg = e.text; }
      g.room.on?.(e);
    }
    if (got.length) msg = got.length > 1 ? `${['', '', 'Zwei', 'Drei', 'Vier', 'Fünf'][got.length]} Gegenstände eingesteckt.` : `${msg && evs.some(e => e.type === 'work') ? msg + ' ' : ''}${got[0]} eingesteckt.`;
    if (note) msg = msg ? `${msg} ${note}` : note;
    if (solved) { const n = solved; setTimeout(() => { audio.play('solved'); ui.solved(PUZZLES[n].name); }, 650); delete g.hints[n]?.since; }
    if (msg) ui.toast(msg); if (swap) g.selected = swap; g.room.sync(g.world.state); g.room.shadows(); [.25, .6, 1.2, 2].forEach(t => core.after(t, () => g.room.shadows())); refresh(); g.save(); return evs;
  };
  g.select = id => { g.selected = g.selected === id ? null : id; if (g.selected) ui.toast(`${ITEMS[id]} in der Hand. Klicke auf die Stelle, an der du den Gegenstand benutzen willst.`, 2600); refresh(); };
  g.pickItem = id => { if (!g.active) return; if (g.selected === id) { g.selected = null; refresh(); ui.item(id); } else g.select(id); };
  g.itemIcon = id => g.itemView.icon(id);
  g.use = ({ hot, point }) => {
    const id = g.selected; if (id && hot.item) { g.denied = false; if (hot.item(id, point) !== false) { if (g.selected === id && !g.denied) g.selected = null; refresh(); return; } if (!hot.focus) return; } else if (g.selected && !hot.focus && (!hot.use || hot.idle)) { ui.toast('Damit passiert hier nichts.'); return; }
    if (hot.focus) { player.enter(hot.focus); if (hot.use) hot.use(point); return; } hot.use?.(point);
  };
  g.onFocus = name => { ui.focus(!!name); if (name) g.seen?.(name); };
  g.focusKey = code => g.room.key?.(player.focus, code);
  g.onHover = (h, dragging) => { document.body.style.cursor = dragging ? 'grabbing' : h ? (h.hot.drag ? 'grab' : 'pointer') : ''; const l = h?.hot.label; ui.label(h ? (typeof l === 'function' ? l(h.point) : l) : null, g.mouse); };
  addEventListener('pointermove', e => { g.mouse = { x: e.clientX, y: e.clientY }; }, { passive: true });
  function finish(ending) { audio.play('ending'); g.room.finale?.(ending); player.enabled = false; core.after(ending === 'open' ? 6 : 5, () => ui.ending(ending, { time: g.clock.elapsed(), hints: Object.values(g.hints).reduce((n, h) => n + (h.level ?? 0), 0), solutions: Object.values(g.hints).filter(h => h.level === 3).length })); }
  g.undoEnding = () => { g.world.state.ending = null; core.instant = true; g.room.sync(g.world.state); core.instant = false; g.setActive(true); g.save(); player.enter('ring'); core.after(.9, () => { if (g.active) ui.choice(); }); };

  // --- Skizzen
  g.sketch = () => { if (!g.room) return; core.frame(0); const w = 760, h = Math.round(w * innerHeight / innerWidth), c = document.createElement('canvas'); c.width = w; c.height = Math.min(h, 900); const x = c.getContext('2d'); x.filter = 'grayscale(.85) contrast(1.12) brightness(1.5) sepia(.35)'; x.drawImage(canvas, 0, 0, w, h); g.sketches.push({ img: c.toDataURL('image/jpeg', .72), room: ROOMS[g.world.state.room] }); if (g.sketches.length > 12) g.sketches.shift(); g.saveSketches(); audio.play('paper'); ui.toast('Skizze im Notizbuch.', 1800); };

  // --- Hinweise
  g.availableHints = () => { const s = g.world.state, max = Math.max(s.room, s.far ?? 1); return Object.keys(PUZZLES).filter(p => !s.solved[p] && PUZZLES[p].room <= max && AVAILABLE[p](s)).map(id => ({ id, level: g.hints[id]?.level ?? 0 })); };
  g.hintWait = id => { const h = g.hints[id] ??= { level: 0, since: g.clock.elapsed() }; return g.fastHints ? 0 : Math.max(0, (h.since ?? 0) + WAIT[h.level] - g.clock.elapsed() - (g.wall ? performance.now() - g.wall : 0)); };
  g.takeHint = id => { const h = g.hints[id]; h.level++; h.since = g.clock.elapsed(); g.save(); };
  g.hintText = (id, h) => (typeof h === 'function' ? h(g.world.state) : h).replace(/\{steps:(p\d+)\}/, (_, p) => stepsFor(p, g.world.state));
  setInterval(() => { if (g.active) for (const { id } of g.availableHints()) g.hints[id] ??= { level: 0, since: g.clock.elapsed() }; }, 2000);

  // --- Tasten und Knöpfe
  const buttons = { book: () => ui.notebook(), sketch: () => g.sketch(), hint: () => ui.hints(), menu: () => ui.menu() };
  document.querySelectorAll('[data-b]').forEach(b => { b.onclick = () => { b.blur(); if (g.active) buttons[b.dataset.b](); }; }); document.querySelector('#back').onclick = e => { e.target.blur(); player.leave(); };
  addEventListener('keydown', e => {
    if (e.code === 'Escape') { if (ui.open) { if (ui.closable) ui.close(); } else if (player.focus) player.leave(); else if (g.active) ui.menu(); e.preventDefault(); return; }
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; const k = { KeyN: 'book', KeyF: 'sketch', KeyH: 'hint' }[e.code]; if (!k || e.ctrlKey || e.metaKey) return; if (ui.open === { book: 'notebook', hint: 'hints' }[k]) ui.close(); else if (g.active) buttons[k]();
  });
  if (player.touch) { const st = document.querySelector('#stick'), knob = st.firstElementChild; st.hidden = false; let id = null; const mv = e => { if (e.pointerId !== id) return; const r = st.getBoundingClientRect(), R = r.width * .36; let x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; const l = Math.max(1, Math.hypot(x, y) / R); x /= l; y /= l; knob.style.transform = `translate(${x}px, ${y}px)`; player.stick.x = x / R; player.stick.y = -y / R; }; st.onpointerdown = e => { id = e.pointerId; st.setPointerCapture(id); mv(e); }; st.onpointermove = mv; st.onpointerup = st.onpointercancel = () => { id = null; player.stick.x = player.stick.y = 0; knob.style.transform = ''; }; }
  return g;
}
