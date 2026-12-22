import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../src/puzzles/data.js';
import { createWorld, newState } from '../src/puzzles/world.js';
import { solve, bfs, pourMoves, gearMoves, shelfMoves, pinMoves } from '../src/puzzles/solver.js';

const perms = a => a.length ? a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p])) : [[]];
const run = (w, ending) => { let n = 0; for (const [name, data] of solve(w, ending)) { const ev = w.act(name, data); const bad = ev.find(e => e.type === 'deny' || (e.type === 'wrong' && name !== 'feed' && name !== 'well')); assert.ok(!bad, `${name} ${JSON.stringify(data)}: ${bad?.text}`); assert.ok(++n < 2000); } return n; };

test('kompletter Durchlauf erreicht beide Enden und löst alle 20 Rätsel', () => {
  for (const ending of ['open', 'close']) for (let seed = 1; seed < 40; seed++) {
    const w = createWorld(newState(seed)); run(w, ending);
    assert.equal(w.state.ending, ending); assert.equal(Object.keys(w.state.solved).length, 20); assert.deepEqual(Object.keys(D.PUZZLES).filter(p => !w.state.solved[p]), []);
  }
});

test('Drei Tiere: lösbar, mindestens zehn Züge', () => assert.ok(bfs(D.BASINS.start, pourMoves, s => s.join() === D.BASINS.goal.join()).length >= 10));

test('Gruft: genau eine Zuordnung passt zu allen Spuren', () => {
  const people = ['Aldric', 'Lioba', 'Merten', 'Ursin', 'Tilda'], found = [];
  for (const place of perms(people)) for (const order of perms(people)) {
    const pos = p => place.indexOf(p), dead = p => order.indexOf(p);
    if (pos('Aldric') !== 2 || dead('Aldric') !== 0) continue;                               // Chronik + Nische 3
    if (Math.abs(pos('Merten') - pos('Lioba')) !== 4) continue;                              // so weit auseinander wie möglich
    if (dead('Tilda') !== 4 || dead('Lioba') > dead('Merten')) continue;                     // Tilda zuletzt, Lioba vor Merten
    for (const emb of perms(['stern', 'auge', 'hand', 'schlange'])) {
      const others = people.slice(1), of = e => e === 'turm' ? 'Aldric' : others[emb.indexOf(e)], has = p => emb[others.indexOf(p)];
      if (['hand', 'stern'].includes(has('Tilda'))) continue;
      if (pos(of('schlange')) - pos(of('auge')) !== 1) continue;                             // viertes Relief
      if (dead(of('stern')) !== 1) continue;                                                 // Stern folgte dem Turm
      if (!(dead(of('auge')) < dead(of('hand')) && dead(of('hand')) < dead(of('schlange')))) continue;
      if (has('Ursin') === 'stern') continue;
      found.push(place.map(p => p === 'Aldric' ? 'turm' : has(p)).join() + '|' + order.map(p => p[0]).join(''));
    }
  }
  assert.deepEqual(found, [`${D.TOMBS.join()}|${D.NAME}`]);
  assert.deepEqual(D.MASTERS.map(m => m.name[0]).join(''), D.NAME); assert.deepEqual(D.MASTERS.map(m => m.emblem), D.EMBLEMS);
});

test('Räderschloss: aus der Startlage lösbar, nicht trivial', () => assert.ok(bfs(D.GEARS_START, gearMoves, s => s.join() === '0,1,2,3,4').length >= 6));

test('Metallkreis: genau eine Reihenfolge führt zu Gold', () => {
  const ok = perms([0, 1, 2, 3, 4]).filter(p => { let x = 0; const seen = [0]; for (const i of p) { x = (((D.ARTS[i].f(x)) % 7) + 7) % 7; if (x === 5 || seen.includes(x)) return false; seen.push(x); } return x === 3; });
  assert.equal(ok.length, 1);
});

test('Modell: lösbar in mindestens 18 Zügen', () => assert.ok(bfs(createWorld(newState(1)).state.p10, shelfMoves, s => s[0] === 4).length >= 18));

test('Teich: Ziel erreichbar, eindeutig und nicht spiegelsymmetrisch', () => {
  const hits = []; for (let p = 0; p < 512; p++) { const s = Array(9).fill(0); for (let i = 0; i < 9; i++) if (p >> i & 1) D.POND_NEIGHBOURS[i].forEach(k => { s[k] ^= 1; }); if (s.join() === D.POND_GOAL.join()) hits.push(p); }
  assert.equal(hits.length, 1); assert.ok(hits[0].toString(2).replaceAll('0', '').length >= 4, `nur ${hits[0].toString(2)}`); assert.notDeepEqual(D.SKY, D.POND_GOAL);
});

test('Reliquiar: ein Weg, beide Seiten nötig', () => {
  const path = bfs([0], pinMoves, ([c]) => c === 35); assert.ok(path.length >= 20); assert.equal(D.MAZE.open.size, 35);
  const sides = D.mazeWalls().map(w => w.side); assert.ok(sides.filter(x => x === 'front').length >= 8 && sides.filter(x => x === 'back').length >= 8);
});

test('Merkmale, Schrift und Fehlendes sind eindeutig', () => {
  assert.equal(new Set(D.PLANTS.map(p => `${p.petals}${p.opposite}${p.thorns}`)).size, 8);
  assert.deepEqual([...D.LEXICON_ORDER].sort(), [...D.GLYPHS].sort()); assert.deepEqual([...D.WELL_ORDER].sort(), [...D.GLYPHS].sort());
  D.PAST.forEach((p, i) => assert.ok(p.includes(D.MISSING[i])));
});

test('keine Sackgassen: nach beliebigem Herumprobieren bleibt das Spiel lösbar', () => {
  let seed = 7; const r = n => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >> 8) % n; };
  for (let round = 0; round < 250; round++) {
    const w = createWorld(newState(round)), script = solve(w), names = w.actionNames.filter(n => n !== 'choose');
    const lead = r(260); for (let i = 0; i < lead; i++) { const step = script.next(); if (step.done || step.value[0] === 'choose') break; w.act(...step.value); }
    for (let i = 0; i < 300; i++) {
      const items = w.state.items, pick = a => a[r(a.length)] ?? null;
      w.act(names[r(names.length)], { id: 'x', room: 1 + r(5), to: pick(['carry', 0, 1, 2, 3, 4]), from: r(3), slot: r(4), emblem: pick([null, ...D.EMBLEMS]), i: r(3), dir: r(2) ? 1 : -1, jar: r(6), level: r(4), oil: r(6), a: pick(items), b: pick(items), gate: 1 + r(4), w: pick(D.GLYPHS), glyph: pick(D.GLYPHS), dx: r(3) - 1, dy: 0 });
    }
    const again = createWorld(JSON.parse(JSON.stringify(w.state))); let n = 0;
    for (const [name, data] of solve(again)) { again.act(name, data); assert.ok(++n < 3000, `hängt in Runde ${round} bei ${name}`); }
    assert.equal(again.state.ending, 'open', `Runde ${round}`);
  }
});
