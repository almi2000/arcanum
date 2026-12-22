// Löst das Spiel aus jedem beliebigen Zustand heraus. Liefert nacheinander Weltaktionen. SPOILER.
import * as D from './data.js';
import { shelfRange } from './world.js';
const mod = (x, n) => ((x % n) + n) % n;

export function bfs(start, moves, done, limit = 500000) {
  const key = s => s.join(), seen = new Map([[key(start), null]]), q = [start];
  for (let i = 0; i < q.length && seen.size < limit; i++) {
    const s = q[i];
    if (done(s)) { const path = []; for (let k = key(s); seen.get(k); k = seen.get(k).from) path.unshift(seen.get(k).move); return path; }
    for (const [move, n] of moves(s)) if (!seen.has(key(n))) { seen.set(key(n), { from: key(s), move }); q.push(n); }
  }
  return null;
}
export const pourMoves = s => [0, 1, 2].flatMap(f => [0, 1, 2].flatMap(t => { const n = f === t ? 0 : Math.min(s[f], D.BASINS.cap[t] - s[t]); if (!n) return []; const r = [...s]; r[f] -= n; r[t] += n; return [[{ from: f, to: t }, r]]; }));
export const gearMoves = s => [0, 1, 2, 3, 4].flatMap(i => [1, -1].map(dir => { const r = [...s]; r[i] = mod(r[i] + dir, 5); for (const j of [mod(i + 1, 5), mod(i - 1, 5)]) r[j] = mod(r[j] - dir, 5); return [{ i, dir }, r]; }));
export const shelfMoves = s => s.flatMap((_, i) => { const [a, b] = shelfRange(s, i), o = []; for (let to = a; to <= b; to++) if (to !== s[i]) { const r = [...s]; r[i] = to; o.push([{ i, to }, r]); } return o; });
export const pinMoves = ([c]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].flatMap(([dx, dy]) => { const x = c % 6 + dx, y = (c / 6 | 0) + dy, n = y * 6 + x; return x < 0 || y < 0 || x > 5 || y > 5 || !D.MAZE.open.has(`${Math.min(c, n)}-${Math.max(c, n)}`) ? [] : [[{ dx, dy }, [n]]]; });
// Alle Züge sind umkehrbar: einmal von den Zielstellungen aus rechnen, danach nur noch bergab laufen.
let shelfDist;
function shelfPath(s) {
  if (!shelfDist) {
    const reach = [D.SHELVES.map(([x, y, , h]) => h ? x : y)], known = new Set([reach[0].join()]);
    for (let i = 0; i < reach.length; i++) for (const [, n] of shelfMoves(reach[i])) if (!known.has(n.join())) { known.add(n.join()); reach.push(n); }
    const q = reach.filter(x => x[0] === 4); shelfDist = new Map(q.map(x => [x.join(), 0]));
    for (let i = 0; i < q.length; i++) for (const [, n] of shelfMoves(q[i])) if (!shelfDist.has(n.join())) { shelfDist.set(n.join(), shelfDist.get(q[i].join()) + 1); q.push(n); }
  }
  const path = []; while (s[0] !== 4) { const [m, n] = shelfMoves(s).find(([, x]) => shelfDist.get(x.join()) < shelfDist.get(s.join())); path.push(m); s = n; } return path;
}
const same = (a, b) => a.every((x, i) => x === b[i]);

export function* solve(w, ending = 'open') {
  const s = w.state, seen = p => s.solved[p];
  function* goto(room) { while (s.room !== room) yield ['go', { room: s.room + Math.sign(room - s.room) }]; }
  if (!seen('p1') || !seen('p4')) {
    yield* goto(1);
    for (const h of [0, 1, 2, 3]) if (!s.p1.seen.includes(h)) { if (s.p1.at !== 'carry') yield ['lantern', { to: 'carry' }]; yield ['lantern', { to: h }]; }
    if (!seen('p2')) for (const m of bfs(s.p2, pourMoves, x => same(x, D.BASINS.goal))) yield ['pour', m];
    if (!s.open.seals) yield ['takeSeals'];
    if (!seen('p3')) { for (let i = 0; i < 5; i++) if (s.p3[i] && s.p3[i] !== D.TOMBS[i]) yield ['tomb', { slot: i, emblem: null }]; for (let i = 0; i < 5; i++) if (!s.p3[i]) yield ['tomb', { slot: i, emblem: D.TOMBS[i] }]; }
    if (!seen('p4')) for (const m of bfs(s.p4, gearMoves, x => same(x, [0, 1, 2, 3, 4]))) yield ['gear', m];
  }
  if (!s.open[2]) {
    yield* goto(2);
    if (!seen('p7')) for (const oils of masterminds(s)) { for (let i = 0; i < 4; i++) yield ['oil', { slot: i, oil: oils[i] }]; yield ['feed']; }
    if (!seen('p5')) {
      if (!s.p5.glass) yield ['glass'];
      for (let j = 0; j < 6; j++) while (D.SALTS[s.p5.tags[j] - 1] !== D.JARS[j]) yield ['tag', { jar: j }];
    }
    if (!seen('p6')) { yield ['flush']; for (const [salt, fire] of D.WORK) { if (s.p6.fire !== fire) yield ['fire', { level: fire }]; yield ['addSalt', { jar: D.JARS.indexOf(salt) }]; } }
    if (!s.open.silver) yield ['takeSilver'];
    if (w.has('silberplatte')) yield ['combine', { a: 'silberplatte', b: 'scheidewasser' }];
    if (!seen('p8')) { if (s.p8.used.length) yield ['resetArts']; for (const i of [0, 3, 4, 1, 2]) yield ['art', { i }]; }
    yield ['unlock', { gate: 2 }];
  }
  if (!s.open[3]) {
    if (!seen('p11')) {
      yield* goto(3);
      if (!seen('p10')) for (const m of shelfPath(s.p10)) yield ['shelf', m];
      for (let i = 0; i < 12; i++) if (s.p9[i] !== D.LEXICON_ORDER[i]) yield ['word', { i, w: D.LEXICON_ORDER[i] }];
      for (const i of [1, 2]) if (!s.open[`glas${i}`]) yield ['takeGlass', { i }];
      for (const i of [0, 1, 2]) { if (!s.p11.placed[i]) yield ['placeGlass', { i }]; if (s.p11.pose[i][1]) yield ['flipGlass', { i }]; while (s.p11.pose[i][0] && !seen('p11')) yield ['turnGlass', { i }]; }
    }
    if (!seen('p12')) { yield* goto(1); while (s.p12.length) yield ['well', { glyph: 'feuer' }]; for (const glyph of D.WELL_GOAL) yield ['well', { glyph }]; }
    yield* goto(3); yield ['unlock', { gate: 3 }];
  }
  if (!s.open[4]) {
    if (!w.has('traumwasser')) {
      yield* goto(4);
      const until = function* (n) { while (s.p14.season !== n) yield ['season']; };
      if (!s.open.can) { yield* until(0); yield ['takeCan']; }
      while (!s.open.cabinet && !w.has('gartenschluessel')) {
        const { bed, season, watered } = s.p14;
        if (bed === 'reif') yield ['harvest'];
        else if ((bed === 'gesät' && !watered) || (bed === 'ranke' && watered < 2)) { if (!w.has('kanne_voll')) yield ['fillCan']; yield ['water']; }
        else if (bed === 'leer' && w.has('samen') && season === 1) yield ['sow'];
        else if (!w.has('samen') && season === 3) yield ['takeSeeds'];
        else yield ['season'];
      }
      if (!s.open.cabinet) yield ['cabinet'];
      yield* until(2);
      if (!seen('p15')) for (const m of bfs(s.p15, x => x.map((_, i) => { const r = [...x]; D.POND_NEIGHBOURS[i].forEach(k => { r[k] ^= 1; }); return [{ i }, r]; }), x => same(x, D.POND_GOAL))) yield ['lily', m];
      const want = D.RECIPE.map(n => D.PLANTS.findIndex(p => p.name === n));
      if (s.items.some(x => x.startsWith('blume') && !want.includes(+x.slice(5)))) yield ['compost'];
      for (const i of want) if (!w.has(`blume${i}`)) yield ['cut', { i }];
      yield* goto(2);
      if (s.p6.fire) yield ['fire', { level: 0 }]; if (!s.p16.shutter) yield ['shutter'];
      yield ['brew'];
    }
    yield* goto(4); yield ['thorns'];
  }
  yield* goto(5);
  if (!seen('p17')) for (const m of bfs([s.p17.pin], pinMoves, ([c]) => c === 35)) yield ['pin', m];
  if (!s.p18.lens) yield ['lens'];
  for (let i = 0; i < 4; i++) while (D.RELICS[s.p18.dials[i]] !== D.MISSING[i]) yield ['relic', { i }];
  for (let i = 0; i < 4; i++) if (s.p19[i] !== D.SEAL[i].gap) yield ['seal', { i, glyph: D.SEAL[i].gap }];
  for (let i = 0; i < 5; i++) while (String.fromCharCode(65 + s.p20.letters[i]) !== D.NAME[i] && !seen('p20')) { const d = mod(D.NAME.charCodeAt(i) - 65 - s.p20.letters[i], 26); yield ['letter', { i, dir: d <= 13 ? 1 : -1 }]; }
  yield ['choose', { ending }];
}
// Rät nur mit dem, was das Spiel zurückmeldet.
function* masterminds(s) {
  const all = []; for (let n = 0; n < 1296; n++) { const g = [n % 6, (n / 6 | 0) % 6, (n / 36 | 0) % 6, n / 216 | 0]; if (new Set(g).size === 4) all.push(g); }
  const score = (g, t) => { const gold = g.filter((x, i) => x === t[i]).length; return [gold, g.filter(x => t.includes(x)).length - gold]; };
  while (!s.solved.p7) yield all.find(t => s.p7.tries.every(({ g, gold, pale }) => { const r = score(g, t); return r[0] === gold && r[1] === pale; }));
}

// Klartext für den letzten Hinweis, gerechnet ab der jetzigen Lage
export function stepsFor(p, s) {
  const run = (list, f) => { const out = []; for (const m of list ?? []) { const t = f(m); const last = out.at(-1); if (last && last.t === t) last.n++; else out.push({ t, n: 1 }); } return out.map(({ t, n }) => n > 1 ? `${n}× ${t}` : t).join(', ') || 'schon fertig'; };
  if (p === 'p2') return run(bfs(s.p2, pourMoves, x => same(x, D.BASINS.goal)), m => `${D.BASINS.names[m.from]} in ${D.BASINS.names[m.to]}`);
  if (p === 'p4') { const n = Array(5).fill(0); for (const m of bfs(s.p4, gearMoves, x => same(x, [0, 1, 2, 3, 4]))) n[m.i] += m.dir; return n.map((k, i) => k && `Rad ${i + 1}: ${Math.abs(k)}× ${k > 0 ? 'links' : 'rechts'}`).filter(Boolean).join(', '); }
  if (p === 'p10') { let cur = s.p10; return shelfPath(s.p10).map(({ i, to }) => { const d = to - cur[i], h = D.SHELVES[i][3]; cur = [...cur]; cur[i] = to; return `${'ABCDEFGHIJ'[i]} ${Math.abs(d)} ${h ? (d > 0 ? 'rechts' : 'links') : d > 0 ? 'runter' : 'hoch'}`; }).join(', '); }
  if (p === 'p15') return run(bfs(s.p15, x => x.map((_, i) => { const r = [...x]; D.POND_NEIGHBOURS[i].forEach(k => { r[k] ^= 1; }); return [{ i }, r]; }), x => same(x, D.POND_GOAL)), m => `Rose ${m.i + 1}`);
  if (p === 'p17') return run(bfs([s.p17.pin], pinMoves, ([c]) => c === 35), m => m.dx > 0 ? 'rechts' : m.dx < 0 ? 'links' : m.dy > 0 ? 'runter' : 'hoch');
  return '';
}
