// Spielt das ganze Spiel mit echten Klicks durch. SPOILER.
//   node tests/playthrough.mjs            alles am Stück, beide Enden
//   node tests/playthrough.mjs --seg=3    nur Abschnitt 3 (1..5), Ausgangslage kommt aus dem Löser
//   --touch  Handygröße mit Tippen, --fast  ohne Bilder, --low  niedrigste Grafikstufe, --url=…
import { mkdir } from 'node:fs/promises';
import { createWorld, newState } from '../src/puzzles/world.js';
import { solve } from '../src/puzzles/solver.js';
import { launch, boot, driver } from './driver.mjs';
const arg = n => process.argv.find(a => a.startsWith(`--${n}`))?.split('=')[1] ?? process.argv.includes(`--${n}`), seg = +arg('seg') || 0, touch = !!arg('touch'), tag = (touch ? 't' : '') + (seg || 'alles');
await mkdir('tests/shots', { recursive: true });
const t = await launch({ touch, ...(touch ? { width: 844, height: 390 } : {}), ...(typeof arg('url') === 'string' ? { url: arg('url') } : {}) }), D = driver(t), { p } = t, T0 = Date.now(), done = s => seg && (seg < 5 ? s.open[seg] : s.ending);
let save = null; if (seg > 1) { const w = createWorld(newState(7)); for (const [n, d] of solve(w)) { w.act(n, d); if (w.state.open[seg - 1]) break; } save = { world: w.state, pos: null, time: 0, hints: {}, notes: '' }; }
let n = 0, last = null, fps = [], failed = null;
const plain = s => JSON.stringify([s.solved, s.open, s.items.toSorted(), s.room, s.p1.at, s.p2, s.p3, s.p4, s.p5.tags, s.p6.stage, s.p7.tries, s.p8, s.p9, s.p10, s.p11, s.p12, s.p14, s.p15, s.p17.pin, s.p18, s.p19, s.p20.letters]);
try {
  await boot(t, { save }); const w = createWorld(await D.state()), gen = solve(w, 'open');
  play: while (true) {
    const s = await D.state(); if (done(s)) break; const next = gen.next(); if (next.done) break; const [name, data] = next.value; last = `${name} ${JSON.stringify(data ?? {})}`; const before = Object.keys(s.solved).length;
    await D.act(name, data ?? {}); w.act(name, data ?? {}); await D.wait(90); let now = await D.state(); for (let k = 0; k < 12 && plain(now) !== plain(w.state); k++) { await D.wait(120); now = await D.state(); }
    if (plain(now) !== plain(w.state)) { const a = JSON.parse(plain(now)), b = JSON.parse(plain(w.state)); throw Error(`Zustand weicht ab nach ${last}: ${a.map((x, i) => JSON.stringify(x) !== JSON.stringify(b[i]) ? `[${i}] ist ${JSON.stringify(x)} soll ${JSON.stringify(b[i])}` : '').filter(Boolean).join('; ')}`); }
    n++; if (arg('v')) console.log(((Date.now() - T0) / 1000).toFixed(1), last); if (n % 6 === 0) fps.push(await p.evaluate(() => arcanum.core.fps));
    if (Object.keys(now.solved).length > before) { const q = Object.keys(now.solved).filter(k => !s.solved[k]).join(); console.log(`${((Date.now() - T0) / 1000).toFixed(0)}s ${q} gelöst`); if (!arg('fast')) { await D.wait(900); await p.screenshot({ path: `tests/shots/play_${tag}_${q}.jpg`, type: 'jpeg', quality: 80 }); } if (!seg && ['p3', 'p6', 'p10', 'p14', 'p18'].includes(q)) { await D.closePanels(); await p.evaluate(() => arcanum.save()); await boot(t, { fresh: false }); console.log('  neu geladen und weitergespielt'); } }
    if (name === 'choose') { for (const k of [1500, 1500, 1500]) { await D.wait(k); await p.screenshot({ path: `tests/shots/ende_offen_${k + (fps.length++)}.jpg`, type: 'jpeg', quality: 80 }); } await p.waitForSelector('.ending', { timeout: 15000 }); console.log('Ende eins erreicht'); await p.click('.ending [data-o]'); await D.wait(600); await D.act('choose', { ending: 'close' }); await D.wait(2600); await p.screenshot({ path: 'tests/shots/ende_zu.jpg', type: 'jpeg', quality: 80 }); await p.waitForSelector('.ending', { timeout: 15000 }); console.log('Ende zwei erreicht'); break; }
  }
} catch (e) { failed = e; await p.screenshot({ path: `tests/shots/fehler_${tag}.jpg`, type: 'jpeg', quality: 80 }).catch(() => {}); console.log(`FEHLER bei Zug ${n + 1} (${last}): ${e.message.split('\n')[0]}`); }
fps = fps.filter(Boolean); console.log(`Abschnitt ${tag}: ${n} Züge in ${((Date.now() - T0) / 1000).toFixed(0)}s, Bildrate min ${Math.round(Math.min(...fps))} Mittel ${Math.round(fps.reduce((a, b) => a + b, 0) / fps.length)}, Konsole: ${t.errs.length ? [...new Set(t.errs)].slice(0, 6).join(' | ') : 'sauber'}`);
await t.b.close(); process.exit(failed || t.errs.length ? 1 : 0);
