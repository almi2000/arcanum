// Gesamter Spielzustand ohne Grafik. act() verändert den Zustand und liefert Ereignisse für die Darstellung.
import * as D from './data.js';

const mod = (x, n) => ((x % n) + n) % n;
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

export function newState(seed = Math.floor(Math.random() * 1e9)) {
  const pool = [0, 1, 2, 3, 4, 5], secret = [];
  for (let s = seed; secret.length < 4;) { s = (s * 1103515245 + 12345) & 0x7fffffff; secret.push(pool.splice((s >> 8) % pool.length, 1)[0]); }
  return {
    v: 1, seed, room: 1, far: 1, items: [], docs: [], solved: {}, open: {}, ending: null,
    p1: { at: 'floor', seen: [] }, p2: [...D.BASINS.start], p3: [null, null, null, null, null], p4: [...D.GEARS_START],
    p5: { tags: [0, 0, 0, 0, 0, 0], wire: null, glass: false, tested: {} }, p6: { stage: 0, fire: 0, mud: false, added: [] },
    p7: { secret, slots: [null, null, null, null], tries: [] }, p8: { path: [0], used: [] },
    p9: Array(12).fill(null), p10: D.SHELVES.map(([x, y, , h]) => h ? x : y), p11: { placed: [false, false, false], pose: D.PLATES_START.map(p => [...p]) }, p12: [],
    p14: { season: 2, bed: 'leer', watered: 0 }, p15: Array(9).fill(0), p16: { shutter: false, flowers: [] },
    p17: { pin: 0, side: 'front' }, p18: { lens: false, dials: [0, 0, 0, 0] }, p19: [null, null, null, null], p20: { letters: [0, 0, 0, 0, 0], choice: null },
  };
}

export function createWorld(saved) {
  const s = saved ?? newState();
  const has = i => s.items.includes(i);
  let ev;
  const say = (type, data = {}) => ev.push({ type, ...data });
  const give = i => { if (!has(i)) { s.items.push(i); say('item', { item: i }); } };
  const swap = (a, b) => { s.items[s.items.indexOf(a)] = b; say('item', { item: b, was: a }); };
  const drop = i => { s.items = s.items.filter(x => x !== i); };
  // Was danach niemand mehr braucht, verschwindet aus dem Inventar
  const SPENT = { p5: ['kobaltglas'], p8: ['silber_blank'], p14: ['kanne_leer', 'kanne_voll', 'samen'], p13: ['schere'] };
  const solve = p => { if (!s.solved[p]) { s.solved[p] = true; (SPENT[p] ?? []).forEach(drop); if (p === 'p5') s.p5.glass = true; say('solved', { puzzle: p }); } };
  const deny = text => { say('deny', { text }); };
  const doc = id => { if (!s.docs.includes(id)) s.docs.push(id); say('doc', { doc: id }); };

  const actions = {
    read: ({ id }) => doc(id),
    go({ room }) {
      const lo = Math.min(room, s.room), hi = Math.max(room, s.room); if (lo === hi || lo < 1 || hi > 5) return;
      for (let gate = lo; gate < hi; gate++) if (!s.open[gate]) return deny('Die Tür ist verschlossen.');
      s.room = room; s.far = Math.max(s.far ?? 1, room); say('room', { room });
    },
    // --- Raum 1
    lantern({ to }) { // 'carry' oder Haken 0..3
      if (to !== 'carry' && ![0, 1, 2, 3].includes(to)) return;
      if (to !== 'carry' && s.p1.at !== 'carry') return deny('Du hast kein Licht in der Hand.');
      s.p1.at = to; say('lantern', { to });
      if (to !== 'carry' && !s.p1.seen.includes(to)) s.p1.seen.push(to);
      if (s.p1.seen.length === 4) solve('p1');
    },
    pour({ from, to }) {
      if (s.solved.p2 || from === to || !(to in s.p2) || !(from in s.p2)) return;
      const n = Math.min(s.p2[from], D.BASINS.cap[to] - s.p2[to]);
      if (!n) return deny(s.p2[from] ? 'Das Becken ist schon voll.' : 'Das Becken ist leer.');
      s.p2[from] -= n; s.p2[to] += n; say('water', { from, to, n });
      if (same(s.p2, D.BASINS.goal)) { solve('p2'); }
    },
    resetBasins() { if (!s.solved.p2) { s.p2 = [...D.BASINS.start]; say('water', {}); } },
    takeSeals() { if (!s.solved.p2 || s.open.seals) return; s.open.seals = true; D.EMBLEMS.forEach(e => give(`siegel_${e}`)); },
    tomb({ slot, emblem }) {
      if (s.solved.p3) return;
      const old = s.p3[slot];
      if (emblem && !has(`siegel_${emblem}`)) return;
      if (old) { s.p3[slot] = null; give(`siegel_${old}`); }
      if (emblem) { drop(`siegel_${emblem}`); s.p3[slot] = emblem; }
      say('stone');
      if (s.p3.every(Boolean)) { if (same(s.p3, D.TOMBS)) { solve('p3'); say('gear', { text: 'Fünfmal klickt es tief in der Wand. Am Gitter kommen die Räder frei.' }); } else say('wrong', { text: 'Ein dumpfes Knirschen. Dann Stille. So lagen sie nicht.' }); }
    },
    gear({ i, dir }) {
      if (!s.solved.p3) return deny('Die Räder sitzen fest. Etwas in der Gruft hält sie.');
      if (s.solved.p4) return;
      s.p4[i] = mod(s.p4[i] + dir, 5); for (const j of [mod(i + 1, 5), mod(i - 1, 5)]) s.p4[j] = mod(s.p4[j] - dir, 5);
      say('gear', { i, dir });
      if (same(s.p4, [0, 1, 2, 3, 4])) { solve('p4'); s.open[1] = true; say('door', { gate: 1 }); }
    },
    resetGears() { if (!s.solved.p4) { s.p4 = [...D.GEARS_START]; say('gear', {}); } },
    // --- Raum 2
    dip({ jar }) { s.p5.wire = jar; say('dip', { jar }); },
    burn() {
      if (s.p5.wire === null) return deny('Der Draht ist sauber. Er braucht eine Probe.');
      const salt = D.JARS[s.p5.wire], [name, color] = D.FLAME[salt][s.p5.glass ? 'glass' : 'plain'];
      say('flame', { color, text: s.p5.glass ? `Durch das blaue Glas: ${name}.` : `Die Flamme wird ${name}.` });
      (s.p5.tested[s.p5.wire] ??= {})[s.p5.glass ? 'g' : 'p'] = name; s.p5.wire = null;
    },
    glass() {
      if (s.solved.p5) return deny('Die Proben sind bestimmt. Das blaue Glas bleibt, wo es ist.');
      if (s.p5.glass) { s.p5.glass = false; give('kobaltglas'); } else if (has('kobaltglas')) { s.p5.glass = true; drop('kobaltglas'); } else return deny('Eine leere Klammer. Hier gehört etwas Flaches hinein.');
      say('click');
    },
    tag({ jar }) {
      if (s.solved.p5) return;
      s.p5.tags[jar] = mod(s.p5.tags[jar] + 1, 7); say('click');
      if (s.p5.tags.every((t, i) => t && D.SALTS[t - 1] === D.JARS[i])) solve('p5');
    },
    fire({ level }) { s.p6.fire = level; say('fire', { level }); },
    addSalt({ jar }) {
      if (!s.solved.p5) return deny('Du weißt noch nicht, was in den Töpfen ist. Auf gut Glück kommt nichts in den Kolben.');
      if (s.solved.p6) return deny('Das Werk ist vollbracht.');
      if (s.p6.mud) return deny('Grauer Schlamm. Der Kolben muss erst geleert werden.');
      if (!s.p6.fire) return deny('Unter dem Kolben brennt kein Feuer. Kalt löst sich hier nichts.');
      const salt = D.JARS[jar], [want, fire] = D.WORK[s.p6.stage]; s.p6.added.push(salt);
      if (salt === want && s.p6.fire === fire) { s.p6.stage++; say('work', { stage: s.p6.stage, text: `Es wird ${D.WORK_COLORS[s.p6.stage][0]}.` }); if (s.p6.stage === 4) { solve('p6'); give('scheidewasser'); } } else { s.p6.mud = true; say('wrong', { text: 'Es zischt, dann bleibt nur grauer Schlamm.' }); }
    },
    flush() { if (s.solved.p6) return; s.p6.stage = 0; s.p6.mud = false; s.p6.added = []; say('flush'); },
    oil({ slot, oil }) {
      if (s.solved.p7) return;
      const k = s.p7.slots.indexOf(oil); if (oil !== null && k >= 0) s.p7.slots[k] = null;
      s.p7.slots[slot] = oil; say('drip');
    },
    feed() {
      if (s.solved.p7) return;
      const g = s.p7.slots; if (g.some(x => x === null)) return deny('Vier Tropfen, sagt der Zettel. Es fehlt noch etwas.');
      const gold = g.filter((x, i) => x === s.p7.secret[i]).length, pale = g.filter(x => s.p7.secret.includes(x)).length - gold;
      s.p7.tries.push({ g: [...g], gold, pale }); s.p7.slots = [null, null, null, null]; say('bubbles', { gold, pale });
      if (gold === 4) { solve('p7'); give('kobaltglas'); }
    },
    takeSilver() { if (!s.open.silver) { s.open.silver = true; give('silberplatte'); } },
    combine({ a, b }) {
      if (same([a, b].sort(), ['scheidewasser', 'silberplatte'])) { drop('silberplatte'); drop('scheidewasser'); give('silber_blank'); say('etch'); doc('silber'); } else deny('Das ergibt zusammen nichts.');
    },
    art({ i }) {
      if (s.solved.p8) return;
      if (s.p8.used.includes(i)) return deny('Der Stempel bleibt unten. Jede Kunst nur einmal.');
      const x = mod(D.ARTS[i].f(s.p8.path.at(-1)), 7), bad = x === 5 || s.p8.path.includes(x);
      s.p8.used.push(i); s.p8.path.push(x); say('art', { i, to: x });
      if (bad) { s.p8 = { path: [0], used: [] }; return say('wrong', { text: x === 5 ? 'Das Quecksilber entgleitet. Alles fällt zurück auf Blei.' : `${D.METALS[x]} war schon da. Alles fällt zurück auf Blei.` }); }
      if (s.p8.used.length === 5) { if (x === 3) { solve('p8'); give('goldschluessel'); } else { s.p8 = { path: [0], used: [] }; say('wrong', { text: `Fünf Künste, und es bleibt ${D.METALS[x]}. Zurück auf Blei.` }); } }
    },
    resetArts() { if (!s.solved.p8) { s.p8 = { path: [0], used: [] }; say('gear', {}); } },
    unlock({ gate }) {
      if (s.open[gate]) return;
      const key = { 2: 'goldschluessel', 3: 'mondschluessel' }[gate];
      if (!key || !has(key)) return deny({ 1: 'Fünf Räder halten das Gitter.', 2: 'Ein Schloss aus reinem Gold.', 3: 'Ein silbernes Schloss in Sichelform.', 4: 'Dornen, dick wie Arme. Sie atmen, als schliefen sie schlecht.' }[gate]);
      drop(key); s.open[gate] = true; say('door', { gate });
    },
    // --- Raum 3
    word({ i, w }) {
      const row = Math.floor(i / 4); if (s.solved.p9 || s.open[`lex${row}`]) return;
      s.p9[i] = w; say('click');
      if ([0, 1, 2, 3].every(k => s.p9[row * 4 + k] === D.LEXICON_ORDER[row * 4 + k])) { s.open[`lex${row}`] = true; say('row', { row }); }
      if ([0, 1, 2].every(r => s.open[`lex${r}`])) { solve('p9'); give('glas0'); }
    },
    shelf({ i, to }) {
      if (s.solved.p10) return;
      const reach = shelfRange(s.p10, i); if (!Number.isInteger(to) || to < reach[0] || to > reach[1] || to === s.p10[i]) return;
      s.p10[i] = to; say('shelf', { i });
      if (s.p10[0] === 4) solve('p10');
    },
    resetShelves() { if (!s.solved.p10) { s.p10 = D.SHELVES.map(([x, y, , h]) => h ? x : y); say('shelf', {}); } },
    takeGlass({ i }) {
      if (s.open[`glas${i}`] || (i === 1 && !s.solved.p10)) return;
      s.open[`glas${i}`] = true; give(`glas${i}`);
    },
    placeGlass({ i }) { if (!has(`glas${i}`)) return deny('Drei leere Rahmen. Hier fehlt Glas.'); drop(`glas${i}`); s.p11.placed[i] = true; say('glass'); checkPlates(); },
    turnGlass({ i }) { if (s.solved.p11 || !s.p11.placed[i]) return; const p = s.p11.pose[i]; p[0] = mod(p[0] + 1, 4); say('glass'); checkPlates(); },
    flipGlass({ i }) { if (s.solved.p11 || !s.p11.placed[i]) return; const p = s.p11.pose[i]; p[1] ^= 1; say('glass'); checkPlates(); },
    well({ glyph }) {
      if (s.solved.p12) return;
      s.p12.push(glyph); say('stone');
      if (s.p12.length === 4) { if (same(s.p12, D.WELL_GOAL)) { solve('p12'); give('mondschluessel'); } else { s.p12 = []; say('wrong', { text: 'Die vier Steine heben sich wieder.' }); } }
    },
    // --- Raum 4
    season() {
      const p = s.p14; p.season = (p.season + 1) % 4; say('season', { season: p.season });
      if (p.bed === 'gesät') p.bed = p.watered ? 'ranke' : 'verdorrt';
      else if (p.bed === 'ranke') { p.bed = p.season === 3 ? (p.watered >= 2 ? 'reif' : 'verdorrt') : p.bed; } else if (p.bed === 'reif' || p.bed === 'verdorrt') p.bed = 'leer';
      if (p.bed === 'leer' || p.bed === 'verdorrt') p.watered = 0;
      s.p15 = s.solved.p15 ? s.p15 : Array(9).fill(0);
    },
    takeSeeds() { if (s.p14.season !== 3) return deny('Die Kapseln sind noch grün und fest verschlossen.'); if (has('samen') || s.solved.p14) return deny('Eine Kapsel genügt.'); give('samen'); },
    takeCan() { if (s.p14.season !== 0) return deny('Der Efeu hält die Kanne fest.'); if (!s.open.can) { s.open.can = true; give('kanne_leer'); } },
    fillCan() { if (s.p14.season === 0) return deny('Der Teich ist zugefroren.'); if (!has('kanne_leer')) return deny(has('kanne_voll') ? 'Die Kanne ist voll.' : 'Kaltes, klares Wasser. Du hast nichts zum Schöpfen.'); swap('kanne_leer', 'kanne_voll'); say('drip', { text: 'Die Kanne ist voll.' }); },
    sow() {
      if (s.p14.bed !== 'leer') return deny('Hier wächst schon etwas.');
      if (!has('samen')) return deny('Ein leeres Beet mit dunkler Erde.');
      if (s.p14.season !== 1) return deny(['Die Erde ist gefroren.', '', 'Die Erde ist hart wie Ziegel.', 'Unter dem Laub ist die Erde schon kalt.'][s.p14.season]);
      drop('samen'); s.p14.bed = 'gesät'; s.p14.watered = 0; say('stone', { text: 'Du drückst die Bohne tief in die Erde.' });
    },
    water() {
      if (!has('kanne_voll')) return deny('Du hast kein Wasser.');
      if (!['gesät', 'ranke'].includes(s.p14.bed)) return deny('Hier gibt es nichts zu gießen.');
      const need = s.p14.bed === 'gesät' ? 1 : 2; if (s.p14.watered >= need) return deny('Die Erde ist noch feucht.');
      swap('kanne_voll', 'kanne_leer'); s.p14.watered = need; say('drip', { text: 'Die Erde trinkt alles aus. Die Kanne ist wieder leer.' });
    },
    harvest() { if (s.p14.bed !== 'reif' || s.solved.p14) return deny('Noch nicht reif.'); solve('p14'); give('gartenschluessel'); say('note', { text: 'Die Gießkanne lässt du am Beet stehen.' }); },
    cabinet() { if (s.open.cabinet) return; if (!has('gartenschluessel')) return deny('Der Schrank des Gärtners. Abgeschlossen.'); drop('gartenschluessel'); s.open.cabinet = true; give('schere'); say('door', { gate: 'cabinet' }); },
    lily({ i }) {
      if (s.solved.p15) return;
      if (s.p14.season !== 2) return deny('Die Seerosen öffnen sich nur im Sommer.');
      D.POND_NEIGHBOURS[i].forEach(k => { s.p15[k] ^= 1; }); say('lily', { i });
      if (same(s.p15, D.POND_GOAL)) { solve('p15'); give('phiole'); }
    },
    cut({ i }) {
      if (s.p14.season !== 2) return deny('Jetzt blüht hier nichts.');
      if (!has('schere')) return deny('Der Stängel ist zäh wie Draht. Ohne Klinge geht es nicht.');
      if (has(`blume${i}`)) return deny('Eine Blüte davon genügt.');
      if (s.items.filter(x => x.startsWith('blume')).length >= 3) return deny('Mehr als drei Blüten kannst du nicht frisch halten. Lege zuerst eine auf den Kompost.');
      give(`blume${i}`); say('cut');
    },
    compost() { const f = s.items.filter(x => x.startsWith('blume')); if (!f.length) return deny('Ein Komposthaufen. Er riecht nach Erde.'); f.forEach(drop); say('cut'); },
    shutter() { s.p16.shutter = !s.p16.shutter; say('shutter', { open: s.p16.shutter }); },
    brew() {
      if (s.solved.p16) return deny('Der Kolben ist leer und sauber.');
      if (!s.solved.p6) return deny('Diesen Kolben brauchst du noch für das Große Werk.');
      const f = s.items.filter(x => x.startsWith('blume'));
      if (has('traumwasser')) return;
      if (f.length < 3) return deny('Der Kolben ist leer und sauber. Drei Blüten hätten Platz.');
      if (!has('phiole')) return deny('Am Auslauf fehlt ein Gefäß, das nicht aus Ton oder Eisen ist.');
      if (s.p6.fire) return deny('Unter dem Kolben brennt noch Feuer. Die Blüten würden sofort verkohlen.');
      const names = f.map(x => D.PLANTS[+x.slice(5)].name).sort(); f.forEach(drop);
      if (!same(names, [...D.RECIPE].sort()) || !s.p16.shutter) return say('wrong', { text: 'Trübe Brühe, die nach nichts riecht. Du gießt sie weg.' });
      drop('phiole'); solve('p13'); give('traumwasser'); say('work', { stage: 5, text: 'Die Blüten zergehen im Mondlicht, bis nur ein Tropfen bleibt, der kein Spiegelbild wirft.' });
    },
    thorns() { if (s.open[4]) return; if (!has('traumwasser')) return deny('Dornen, dick wie Arme. Sie atmen, als schliefen sie schlecht.'); drop('traumwasser'); solve('p16'); s.open[4] = true; say('door', { gate: 4, text: 'Die Dornen seufzen, lockern sich und sinken schlafend zu Boden.' }); },
    // --- Raum 5
    turnBox() { s.p17.side = s.p17.side === 'front' ? 'back' : 'front'; say('stone'); },
    pin({ dx, dy }) { // Koordinaten der Vorderseite
      if (s.solved.p17) return;
      const n = 6, x = s.p17.pin % n + dx, y = (s.p17.pin / n | 0) + dy; if (x < 0 || y < 0 || x >= n || y >= n) return say('blocked');
      const c = y * n + x, a = Math.min(c, s.p17.pin), b = Math.max(c, s.p17.pin);
      if (!D.MAZE.open.has(`${a}-${b}`)) return say('blocked', { a, b });
      s.p17.pin = c; say('pin'); if (c === 35) { solve('p17'); give('echolinse'); }
    },
    lens() { if (s.p18.lens) return; if (!has('echolinse')) return deny('Ein Ring aus schwarzem Stein. In der Fassung fehlt etwas Rundes.'); drop('echolinse'); s.p18.lens = true; say('ring'); },
    relic({ i }) {
      if (!s.p18.lens) return deny('Die Walzen rühren sich nicht. In der Fassung am Pult fehlt etwas Rundes.'); if (s.solved.p18) return;
      s.p18.dials[i] = (s.p18.dials[i] + 1) % 8; say('click');
      if (s.p18.dials.every((d, k) => D.RELICS[d] === D.MISSING[k])) solve('p18');
    },
    seal({ i, glyph }) {
      if (!s.solved.p18) return deny('Der Kreis am Boden ist dunkel.'); if (s.solved.p19) return;
      s.p19[i] = glyph; say('stone');
      if (s.p19.every(Boolean)) { if (s.p19.every((g, k) => g === D.SEAL[k].gap)) solve('p19'); else say('wrong', { text: 'Der Kreis flackert auf. Nicht jeder Satz ist wahr.' }); }
    },
    letter({ i, dir }) {
      if (!s.solved.p19) return deny('Die Buchstaben drehen sich leer.'); if (s.solved.p20) return;
      s.p20.letters[i] = mod(s.p20.letters[i] + dir, 26); say('click');
      if (s.p20.letters.map(l => String.fromCharCode(65 + l)).join('') === D.NAME) solve('p20');
    },
    choose({ ending }) { if (!s.solved.p20 || s.ending) return; s.ending = ending; say('ending', { ending }); },
  };
  function checkPlates() { if (s.p11.placed.every(Boolean) && s.p11.pose.every(([r, f]) => r === 0 && !f)) { solve('p11'); } }

  return {
    state: s, has,
    act(name, data = {}) { ev = []; if (!actions[name]) throw Error(`Unbekannte Aktion ${name}`); actions[name](data); return ev; },
    actionNames: Object.keys(actions),
  };
}

export function shelfRange(pos, i) {
  const grid = Array(36).fill(-1);
  D.SHELVES.forEach(([x, y, l, h], k) => { for (let j = 0; j < l; j++) grid[h ? y * 6 + pos[k] + j : (pos[k] + j) * 6 + x] = k; });
  const [x, y, l, h] = D.SHELVES[i], at = c => grid[h ? y * 6 + c : c * 6 + x];
  let a = pos[i], b = pos[i]; while (a > 0 && at(a - 1) < 0) a--; while (b + l < 6 && at(b + l) < 0) b++;
  return [a, b];
}
