// Spielt mit echten Mausklicks: übersetzt Aktionen der Spiellogik in Klicks auf Stellen, die der Spieler wirklich sieht. SPOILER.
import { chromium } from 'playwright-core';
import { WELL_ORDER, WORDS, SHELVES } from '../src/puzzles/data.js';
export async function launch({ width = 1280, height = 760, touch = false, url = 'http://localhost:8321/', headed = false } = {}) {
  const b = await chromium.launch({ channel: 'chrome', headless: !headed, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
  const ctx = await b.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1 }), p = await ctx.newPage(), errs = [];
  if (process.argv.includes('--low')) await ctx.addInitScript(() => { if (!localStorage.getItem('arcanum2-options')) localStorage.setItem('arcanum2-options', '{"quality":"low"}'); });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' || (m.type() === 'warning' && /THREE|WebGL/.test(m.text()))) errs.push(m.text()); }); p.on('response', r => { if (r.status() >= 400 && !/favicon/.test(r.url())) errs.push(r.status() + ' ' + r.url()); });
  return { b, p, errs, url, touch };
}
// Hilfen, die in der Seite laufen
function inject() {
  const g = arcanum, V = g.core.camera.position.constructor, P = g.player, cam = g.core.camera;
  const name = h => [h.obj.name, h.obj.parent?.name], label = (h, p) => typeof h.label === 'function' ? h.label(p) : h.label;
  const pts = h => { const o = h.obj, out = [], b = []; o.updateWorldMatrix(true, true); o.traverse(m => { if (m.isMesh && m.userData.hot === h && !m.isSprite && m.geometry) b.push(m); }); for (const m of b) { m.geometry.computeBoundingBox(); const { min, max } = m.geometry.boundingBox; for (const [x, y, z] of [[.5, .5, .5], [.5, .5, 1], [.5, .8, .5], [.5, .2, .5], [.2, .5, .5], [.8, .5, .5], [.25, .25, 1], [.75, .75, 1], [.75, .25, 1], [.25, .75, 1], [.5, .95, .5], [.5, .05, .5], [.05, .5, .5], [.95, .5, .5]]) out.push(new V(min.x + (max.x - min.x) * x, min.y + (max.y - min.y) * y, min.z + (max.z - min.z) * z).applyMatrix4(m.matrixWorld)); } return out.slice(0, 90); };
  const ndc = v => { const q = v.clone().project(cam); return q.z < 1 && Math.abs(q.x) < .97 && Math.abs(q.y) < .95 ? q : null; };
  const px = q => ({ x: (q.x + 1) / 2 * innerWidth, y: (1 - q.y) / 2 * innerHeight });
  const free = q => { const c = px(q), e = document.elementFromPoint(c.x, c.y); return e === document.querySelector('#view') || !e; };
  const lab = (h, s) => { if (!s.label || typeof h.label === 'function' && /Nächster|Voriger|rechts|links/.test(s.label)) return true; try { return new RegExp(s.label).test(label(h, h.obj.getWorldPosition(new V())) ?? ''); } catch { return true; } };
  const ok = (h, s) => (!s.node || name(h).includes(s.node)) && (!s.focus || h.focus === s.focus);
  const test = (s, q) => { const hit = P.pick(q); return hit && ok(hit.hot, s) && (!s.label || new RegExp(s.label).test(label(hit.hot, hit.point))) ? hit : null; };
  const T = window.T = {
    // Ziel im aktuellen Bild suchen
    seek(s) { const list = g.room.hots.filter(h => ok(h, s) && h.enabled()); if (s.world) { const q = ndc(new V(...s.world)); return q && free(q) && test(s, q) ? px(q) : null; } let weak = null; const e = 7 / innerWidth * 2, f = 7 / innerHeight * 2; for (const h of list) for (const v of pts(h)) { const q = ndc(v); if (!q || !free(q) || !test(s, q)) continue; if ([[e, 0], [-e, 0], [0, f], [0, -f]].every(([a, b]) => test(s, { x: q.x + a, y: q.y + b }))) return px(q); weak ??= px(q); } return weak; },
    // Erreichbare Standorte
    reach() { const keep = [P.x, P.y, P.z], seen = new Map(), k = (x, y, z) => `${Math.round((x - keep[0]) * 5)},${Math.round((y - keep[1]) * 5)},${Math.round(z * 2)}`, q = [[...keep]]; seen.set(k(...keep), keep); for (let i = 0; i < q.length && i < 9000; i++) { const [x, y, z] = q[i]; for (const [dx, dy] of [[.2, 0], [-.2, 0], [0, .2], [0, -.2]]) { P.x = x; P.y = y; P.z = z; const h = P.free(x + dx, y + dy); if (h === null) continue; const c = [x + dx, y + dy, h], key = k(...c); if (!seen.has(key)) { seen.set(key, c); q.push(c); } } } [P.x, P.y, P.z] = keep; return q; },
    // Einen Standort finden, von dem aus das Ziel anklickbar ist, und sich hinstellen
    stand(s) {
      const list = g.room.hots.filter(h => ok(h, s) && lab(h, s) && !h.at && h.enabled()); if (!list.length) return 'kein Ziel'; const cells = T.reach(), pos = cam.position.clone(), quat = cam.quaternion.clone(); let n = 0;
      for (const h of list) for (const v of pts(h).slice(0, 5)) { const c = cells.map(a => ({ a, d: Math.abs(Math.hypot(a[0] - v.x, a[1] + v.z) - 1.5) })).filter(o => o.d < 1.6).sort((a, b) => a.d - b.d); for (let i = 0; i < c.length && n < 260; i += Math.max(1, c.length / 40 | 0)) { const [x, y, z] = c[i].a, e = z + 1.62, dx = v.x - x, dy = -v.z - y, yaw = Math.atan2(-dx, dy), pitch = Math.atan2(v.y - e, Math.hypot(dx, dy)); if (Math.abs(pitch) > 1.3) continue; n++; cam.position.set(x, e, -y); cam.rotation.set(pitch, yaw, 0, 'YXZ'); cam.updateMatrixWorld(); if (test(s, { x: 0, y: 0 })) { P.place([x, y, yaw, pitch, z]); return 'ok'; } } }
      cam.position.copy(pos); cam.quaternion.copy(quat); return `nicht erreichbar (${cells.length} Standorte, ${n} Versuche)`;
    },
    at(n, l) { const o = g.room.$(n); return o.localToWorld(new V(...l)).toArray(); },
    info: () => ({ focus: P.focus, active: g.active, settled: P.settled(), room: g.room?.def.id, open: g.ui.open, sel: g.selected, busy: g.core.busy() }),
  };
}
export async function boot(t, { save, fresh = !save, title = true } = {}) {
  const { p, url } = t; await p.goto(url); if (save) { await p.evaluate(s => localStorage.setItem('arcanum2-save', JSON.stringify(s)), save); await p.reload(); } else if (fresh) { await p.evaluate(() => localStorage.clear()); await p.reload(); }
  await p.waitForSelector('#title .btn.primary'); await p.waitForTimeout(300); await p.click('#title .btn.primary'); await p.waitForFunction(() => window.arcanum?.room && (arcanum.active || arcanum.ui.open) && !document.querySelector('#loading').classList.contains('on'), null, { timeout: 90000 }); await p.evaluate(inject);
}
export function driver(t) {
  const { p } = t, info = () => p.evaluate(() => T.info()), state = () => p.evaluate(() => structuredClone(arcanum.world.state)), wait = ms => p.waitForTimeout(ms);
  const D = { been: new Set(), info, state, wait,
    async closePanels() { for (let k = 0; k < 4; k++) { if (!(await info()).open) return; const c = p.locator('#layer .close'); if (await c.count()) await c.first().click(); else return; await wait(60); } },
    async settle() { await p.waitForFunction(() => T.info().settled && (T.info().active || T.info().open), null, { timeout: 20000 }); },
    async tap(x, y) { if (t.touch) { await p.touchscreen.tap(x, y); await wait(40); return; } await p.mouse.move(x, y); await wait(130); await p.mouse.down(); await wait(30); await p.mouse.up(); await wait(50); },
    async swipe(a, b) { t.cdp ??= await p.context().newCDPSession(p); const send = (type, q) => t.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: q ? [{ x: q.x, y: q.y, id: 1 }] : [] }); await send('touchStart', a); for (let k = 1; k <= 12; k++) { await send('touchMove', { x: a.x + (b.x - a.x) * k / 12, y: a.y + (b.y - a.y) * k / 12 }); await wait(16); } await send('touchEnd'); },
    async click(s) { // im aktuellen Bild
      for (let k = 0; k < 25; k++) { let q = await p.evaluate(s => T.seek(s), s); if (!q && !s.ui && (await info()).open) await D.closePanels(); if (q) { if (!t.touch) { await p.mouse.move(q.x, q.y); await wait(170); q = await p.evaluate(s => T.seek(s), s) ?? q; } await D.tap(q.x, q.y); return; } await wait(120); }
      throw Error(`Nicht anklickbar: ${JSON.stringify(s)} in ${JSON.stringify(await info())}`);
    },
    async leave() { for (let k = 0; k < 4 && (await info()).focus; k++) { await p.click('#back'); await wait(80); await D.settle(); } },
    async world(s) { await D.closePanels(); await D.leave(); await D.settle(); let r; for (let k = 0; k < 14; k++) { r = await p.evaluate(s => T.stand(s), s); if (r !== 'kein Ziel') break; await wait(400); } if (r !== 'ok') throw Error(`${JSON.stringify(s)}: ${r}`); await wait(220); await D.click(s); },
    async enter(f) {
      await D.closePanels(); const now = (await info()).focus; if (now === f) return; const up = /^pot_/.test(f) ? 'pots' : /^seal_/.test(f) ? 'circle' : /^past_/.test(f) ? 'ring' : null;
      if (up) { if (now && now !== up) { await p.click('#back'); await wait(80); await D.settle(); } await D.enter(up); await D.click({ focus: f }); } else if (up === null && now && await p.evaluate(f => !!T.seek({ focus: f }), f)) await D.click({ focus: f }); else await D.world({ focus: f });
      await wait(100); await D.closePanels(); await D.settle(); if (!D.been.has(f)) { D.been.add(f); await wait(1050); await D.closePanels(); } if ((await info()).focus !== f) throw Error(`Station ${f} nicht erreicht`);
    },
    async item(id) { if ((await info()).sel === id) return; const l = p.locator(`#inventory [data-item="${id}"]`); if (!await l.count()) throw Error(`Kein Gegenstand ${id}`); await l.click(); await wait(80); },
  };
  const go = room => async () => { const cur = (await info()).room; await D.world({ label: room > cur ? '^(Hinauf|Hinaus)' : '^(Hinunter|Zurück)' }); await p.waitForFunction(n => T.info().room === n && T.info().active, room, { timeout: 90000 }); await wait(300); };
  const at = (f, s) => async () => { await D.enter(f); await D.click(s); };
  D.acts = {
    go: ({ room }) => go(room)(), lantern: ({ to }) => D.world(to === 'carry' ? { node: 'lantern' } : { node: `hook_${to}` }),
    pour: async ({ from, to }) => { await at('basins', { node: `basin_${from}` })(); await D.click({ node: `basin_${to}`, label: 'leiten' }); }, takeSeals: async () => { await wait(1800); await D.world({ label: 'Siegel nehmen' }); },
    tomb: async ({ slot, emblem }) => { await D.enter('tombs'); if (emblem) await D.item(`siegel_${emblem}`); await D.click({ node: `tomb_${slot}` }); }, gear: ({ i, dir }) => at('gate', { node: `gear_${i}`, label: dir > 0 ? 'links' : 'rechts' })(),
    oil: ({ oil }) => at('homun', { node: `oil_${oil}` })(), feed: async () => { await at('homun', { node: 'feed_lever' })(); await wait(300); }, glass: async () => { await D.enter('bench'); await D.item('kobaltglas'); await D.click({ node: 'clamp_pos' }); }, tag: ({ jar }) => at('bench', { node: `tag_${jar}` })(),
    flush: at('still', { node: 'flush' }), fire: async ({ level }) => { await D.enter('still'); while ((await state()).p6.fire !== level) await D.click({ node: 'fireplate' }); }, addSalt: ({ jar }) => at('still', { node: `salt_${jar}` })(), takeSilver: () => D.world({ node: 'silver_pos' }),
    combine: async ({ a, b }) => { await D.leave(); await D.item(a); await p.click(`#inventory [data-item="${a}"]`); await p.click('[data-c]'); await p.click(`.combine button[aria-label^="${b === 'scheidewasser' ? 'Scheidewasser' : 'Angelaufene'}"]`); await wait(150); },
    art: ({ i }) => at('circle', { node: `stamp_${i}` })(), resetArts: at('circle', { node: 'art_reset' }), unlock: async ({ gate }) => { await D.leave(); await D.item(gate === 2 ? 'goldschluessel' : 'mondschluessel'); await D.world({ label: gate === 2 ? 'goldenem' : 'Sichel' }); },
    shelf: async ({ i, to }) => { await D.enter('model'); const cur = (await state()).p10[i], h = SHELVES[i][3], l = SHELVES[i][2], C = .115; for (let k = 0; k < 6; k++) { const a = await p.evaluate(s => T.seek(s), { node: `mini_${i}` }); if (!a) { await wait(150); continue; } const d = await p.evaluate(([i, dx, dz]) => { const c = arcanum.room.pos(`mini_${i}`), f = v => arcanum.player.project(v), u = f(c), w = c.clone(); w.x += dx; w.z += dz; const v = f(w); return { x: v.x - u.x, y: v.y - u.y }; }, [i, h ? (to - cur) * C : 0, h ? 0 : (to - cur) * C]); if (t.touch) { await D.swipe(a, { x: a.x + d.x * 1.02, y: a.y + d.y * 1.02 }); } else { await p.mouse.move(a.x, a.y); await wait(320); { const n = await p.evaluate(s => T.seek(s), { node: `mini_${i}` }); if (n) Object.assign(a, n); await p.mouse.move(a.x, a.y); await wait(60); } await p.mouse.down(); await p.mouse.move(a.x + d.x * .5, a.y + d.y * .5, { steps: 5 }); await p.mouse.move(a.x + d.x * 1.02, a.y + d.y * 1.02, { steps: 6 }); await p.mouse.up(); } await wait(240); if ((await state()).p10[i] === to || (await state()).solved.p10) return; throw Error(`Regal ${i}: ${cur} -> ${to}, ist ${(await state()).p10[i]}`); } },
    word: async ({ i, w }) => { await D.enter('lexicon'); const u = ((i % 4) + .5) / 4 - .5, v = .5 - (.06 + .30 * ((i / 4 | 0) + .4)), s = { node: 'page_l', world: await p.evaluate(([x, y]) => T.at('page_l', [x, y, .01]), [u * .48, v * .62]) }; if (await p.evaluate(s => !T.seek({ ...s, label: 'Wähle rechts' }), s)) await D.click(s); const list = Object.keys(WORDS).sort((a, b) => WORDS[a].localeCompare(WORDS[b], 'de')), k = list.indexOf(w); await D.click({ node: 'page_r', label: `^${WORDS[w]}$`, world: await p.evaluate(([x, y]) => T.at('page_r', [x, y, .01]), [(k < 7 ? -.24 : .25) * .48, (.5 - (.10 + .125 * (k % 7) + .0625)) * .62]) }); },
    takeGlass: ({ i }) => D.world({ node: i === 1 ? 'glas1_pos' : 'hollow' }), placeGlass: async ({ i }) => { await D.enter('light'); await D.item(`glas${i}`); await D.click({ node: `plate_${i}` }); }, turnGlass: ({ i }) => at('light', { node: `turn_${i}` })(), flipGlass: ({ i }) => at('light', { node: `flip_${i}` })(),
    well: async ({ glyph }) => { await at('well', { node: `wellstone_${WELL_ORDER.indexOf(glyph)}` })(); await wait(250); },
    season: async () => { await D.world({ node: 'season_wheel' }); await wait(2000); await p.waitForFunction(() => !T.info().busy, null, { timeout: 9000 }).catch(() => {}); await wait(200); }, takeCan: () => D.world({ node: 'can_spot' }), takeSeeds: () => D.world({ node: 'seed_spot' }), fillCan: () => D.world({ node: 'dip_spot' }), sow: () => D.world({ label: 'Beet mit Rankgitter' }), water: () => D.world({ label: 'die Erde ist' }), harvest: () => D.world({ label: 'Schote' }), cabinet: () => D.world({ label: 'Schrank des Gärtners' }),
    lily: ({ i }) => at('pond', { node: `lily_${i}` })(), cut: ({ i }) => at(`pot_${i}`, { label: 'abschneiden' })(), compost: () => D.world({ label: 'Kompost' }), shutter: () => D.world({ label: 'Fensterladen' }), brew: at('still', { label: 'in den Kolben geben' }), thorns: () => D.world({ label: 'Dornen' }),
    pin: async ({ dx, dy }) => { await D.enter('box'); if (t.touch || Math.random() < .5) { const c = (await state()).p17.pin, x = (c % 6 + dx - 2.5) * .078, y = (2.5 - (c / 6 | 0) - dy) * .078; await D.click({ label: 'Stift', world: await p.evaluate(l => T.at('maze', l), [x, y, .07]) }); } else { await p.keyboard.press(dx > 0 ? 'ArrowRight' : dx < 0 ? 'ArrowLeft' : dy > 0 ? 'ArrowDown' : 'ArrowUp'); } await wait(130); },
    lens: async () => { await D.enter('ring'); await D.item('echolinse'); await D.click({ node: 'lens_socket' }); await wait(500); }, relic: ({ i }) => at('ring', { node: `dial_${i}` })(), seal: async ({ i, glyph }) => { await at(`seal_${i}`, { label: 'Zeichen einsetzen' })(); await p.click(`.pickgrid [data-g="${glyph}"]`); await wait(100); },
    letter: ({ i, dir }) => at('name', { node: `letter_${i}`, label: dir > 0 ? 'Nächster' : 'Voriger' })(),
    choose: async ({ ending }) => { for (let k = 0; k < 50 && !(await info()).open; k++) await wait(200); if (!(await info()).open) { await D.enter('ring'); await D.click({ label: 'Stimme' }); } await p.waitForSelector(`[data-e="${ending}"]`); await wait(500); await p.click(`[data-e="${ending}"]`); },
  };
  D.act = async (name, data = {}) => { await D.closePanels(); await D.settle(); if (!D.acts[name]) throw Error(`Keine Bedienung für ${name}`); await D.acts[name](data); };
  return D;
}
