// Raum 2: Die Alchemistenküche
import * as THREE from 'three';
import { OILS, SALTS, SALT_NAMES, JARS, METALS, ARTS, FIRE_NAMES, WORK_COLORS } from '../puzzles/data.js';
import { b2t } from '../engine/room.js';
const ROSE = new THREE.Color(0xd06a90), MOONDEW = new THREE.Color(0xcfe2ff), F = -Math.PI / 2, ROM = ['I', 'II', 'III', 'IV', 'V', 'VI'], FIRE = [.05, .55, 1.05, 1.9], SAMPLE = [0x9e9a90, 0xb4b0a8, 0x3a78c8, 0xc0beb8, 0xb8b8c0, 0xb0b2b0];
export default {
  id: 2, file: 'r2', groups: ['A', 'B', 'C'], floor: 'stone', probe: [0, 3.6, 1.7], exposure: 1.55, spec: 6, env: 1, fov: { bench: 56, still: 52, homun: 57, circle: 52 },
  spawn: { 1: [2.9, .75, .55], 3: [2.9, 6.3, Math.PI - .5] },
  walk: [{ r: [-4.4, 0, 4.4, 7.2] }, { r: [2.4, -.5, 3.4, .1] }],
  solid: [{ r: [-4.4, 1.35, -3.5, 5.1] }, { r: [-2.5, 6.0, .15, 7.2] }, { r: [-3.75, 5.65, -2.5, 7.2] }, { r: [.5, 6.3, 1.1, 6.9] }, { r: [3.5, 3.6, 4.4, 5.9] }, { c: [.85, 3.15, .95] }, { r: [.0, 1.95, 1.7, 2.5] }, { r: [-1.65, 0, .55, .56] }, { r: [-4.3, 0, -3.1, 1.0] }, { c: [-2.5, 1.1, .2] }, { c: [3.95, .55, .36] }, { r: [3.7, 2.6, 4.4, 3.5] }],
  setup(R) {
    const { M, $ } = R, scene = R.scene, ui = R.game.ui;
    // Licht
    const lamp = R.light('point', .85, 3.15, 2.6, 0xffa25a, 8, { shadow: true, near: .3 }), fire = R.light('point', -1.2, 6.0, .42, 0xff6a22, 7, { shadow: true, near: .1 }), moon = R.light('spot', 7.0, .55, 3.0, 0x86b0ff, 0, { target: [-1.15, 6.62, 1.3], angle: .2, penumbra: .3, shadow: true, near: 1.5 }), burn = R.light('point', -4.0, 4.42, 1.22, 0x5080ff, .15);
    burn.userData.noProbe = true; R.candles(); scene.fog = new THREE.FogExp2(0x140d08, .022);
    R.dust([-4.2, .2, .3], [4.2, 7, 3], 170, { color: 0xffc890, size: 7, opacity: .22 }); const beam = R.beam([4.2, 2.0, 1.95], [-1.15, 6.62, 1.36], .42, .30, 0x86b0ff, .16);
    const flames = [[-.18, 0, .15], [.16, .03, .17], [0, -.04, .22]].map(([x, z, s]) => { const f = R.flame(s, 0xff7a24, { power: 2.6, base: 0xff4010 }); f.position.set(x, -.02, z); $('fire').add(f); return f; }), glow = R.glow(1.1, 0xff5a18, .18); $('fire').add(glow); let heat = .22;
    // Türen
    R.zone(2.9, -.25, 1.1, 1.3, .5, 2.2, { label: 'Hinunter ins Gewölbe', use: () => R.act('go', { room: 1 }), through: true });
    R.zone(2.9, 7.2, 1.15, 1.3, .3, 2.3, { label: () => R.state().open[2] ? 'Hinauf in die Bibliothek' : 'Tür mit goldenem Schloss', use: () => R.state().open[2] ? R.act('go', { room: 3 }) : R.act('unlock', { gate: 2 }), item: id => { if (id === 'goldschluessel') R.act('unlock', { gate: 2 }); else { ui.toast('Das passt nicht ins Schloss.'); return false; } }, through: true });
    // Dinge zum Lesen
    const read = (n, id, label, o) => R.hot(n, { label, use: () => R.act('read', { id }), prio: .5, ...o });
    read('doc_werk', 'werk', 'Laborbuch lesen'); read('doc_flammen', 'flammenbuch', 'Das Flammenbuch lesen', { any: ['bench'], prio: 1 }); $('bellows_note').scale.set(1.5, 1, 1.5); read('bellows_note', 'korrektur', 'Zwischen den Falten steckt ein Zettel', { any: ['still'], prio: 1 }); read('homun_note', 'homunkulus', 'Zettel am Glas lesen', { any: ['homun'], prio: 1 });
    const chart = R.board('metal_chart', .60, .84, 720); chart.draw((x, w, h) => { x.fillStyle = x.strokeStyle = 'rgba(18,10,4,.92)'; x.font = '600 54px Cormorant, serif'; x.textBaseline = 'middle'; for (let i = 0; i < 7; i++) { const y = h - 92 - i * 136; M.strokeGlyph(x, `m${i}`, 110, y - 46, 92, 8); x.fillText(METALS[i], 280, y); } }); R.zoneAt('metal_chart', .66, .9, .06, { label: 'Tafel der Metalle lesen', use: () => R.act('read', { id: 'metalle' }) });
    const ghost = R.board('mirror_ghost', .56, .84, 256, { opacity: .5 }); ghost.draw((x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(235,205,160,.35)'); g.addColorStop(1, 'rgba(235,205,160,.55)'); x.filter = 'blur(5px)'; x.fillStyle = g; x.beginPath(); x.moveTo(26, h - 22); x.lineTo(26, 130); x.arc(w / 2, 130, w / 2 - 26, Math.PI, 0); x.lineTo(w - 26, h - 22); x.fill(); }); R.remark(-1.25, .26, 1.15, .4, .4, .56, 'Eine Marmorbüste', 'Der Ruß hat ihr einen grauen Bart gemalt.'); R.remark(.18, .27, 1.0, .4, .35, .3, 'Messingkelche', 'Am Rand klebt noch etwas Süßes. Lieber nicht.'); R.zoneAt('mirror_ghost', .5, .8, .08, { label: 'Ein heller Fleck an der Wand', idle: true, use: () => ui.toast('Ein Nagel und darunter ein heller Fleck, oben rund. Hier hing lange etwas.') });
    R.remark(3.98, 3.05, .32, .8, .95, .64, 'Eine eisenbeschlagene Truhe', 'Innen nichts als Staub und ein paar Lorbeerblätter.');
    // Probenbank
    const tag = [], home = R.pos('wire_home'), wire = $('wire'), sample = R.mesh('wire_sample'); wire.position.copy(home); const bf = R.flame(.034, 0x4a78ff, { power: 1.5, base: 0x2050ff }); $('burner').add(bf); const bg = R.glow(.34, 0x4a78ff, .10); $('burner').add(bg); bg.position.y = .05;
    for (let i = 0; i < 6; i++) {
      R.text(`jarnum_${i}`, .10, .08, ROM[i], 92, { res: 1200, light: 'rgba(255,255,255,.5)' }); const b = R.board(`tag_${i}`, .29, .09, 464); tag.push(b);
      R.hot(`jar_${i}`, { at: 'bench', label: `Probe aus Glas ${ROM[i]} auf den Draht nehmen`, use: () => R.act('dip', { jar: i }) }); R.zoneAt(`tag_${i}`, .31, .12, .06, { at: 'bench', label: () => R.state().solved.p5 ? SALT_NAMES[JARS[i]] : `Schild von Glas ${ROM[i]} umschreiben`, use: () => R.act('tag', { jar: i }), prio: .1 });
    }
    R.zone(-4.0, 4.42, 1.10, .20, .24, .46, { at: 'bench', label: () => R.state().p5.wire === null ? 'Der Brenner' : 'Draht in die Flamme halten', use: () => R.act('burn') });
    const lens = R.item('kobaltglas', $('clamp_pos'), {}); R.zoneAt('clamp_pos', .26, .28, .07, { at: 'bench', prio: .05, label: () => R.state().p5.glass ? 'Blaues Glas aus der Klammer nehmen' : 'Leere Klammer vor der Flamme', use: () => R.act('glass'), item: id => { if (id !== 'kobaltglas') { ui.toast('Das hält die Klammer nicht.'); return false; } R.act('glass'); } });
    R.zone(-3.95, 3.2, 1.15, .9, 3.7, .62, { label: 'Probenbank mit sechs Gläsern', focus: 'bench' });
    // Ofen
    const liquid = R.mesh('brew_liquid').material = R.mesh('brew_liquid').material.clone(); liquid.color.set(0x9fb8b0); { const glass = R.mesh('kolben'); glass.material = glass.material.clone(); glass.material.opacity = .17; glass.material.color.set(0xd8ebe4); liquid.emissiveIntensity = .22; R.frame(() => { liquid.emissive.copy(liquid.color); }); } const steam = R.steam({ size: .16, height: .7, opacity: .12 }); steam.position.copy(R.pos('funnel')).y += .02; steam.position.x += .0; scene.add(steam);
    for (let i = 0; i < 6; i++) { R.text(`saltnum_${i}`, .08, .06, ROM[i], 70, { res: 1200, gold: 1 }); R.hot(`salt_${i}`, { at: 'still', label: () => R.state().solved.p5 ? `Einen Löffel ${SALT_NAMES[JARS[i]]} (${ROM[i]}) in den Kolben` : `Topf ${ROM[i]}, gefüllt aus Glas ${ROM[i]}`, use: () => R.act('addSalt', { jar: i }) }); }
    for (let i = 0; i < 4; i++) R.text(`firemark_${i}`, .13, .05, FIRE_NAMES[i], 66, { res: 1800, gold: 1 }); R.zoneAt('fireplate', .44, .44, .08, { y: .14, at: 'still', label: () => `Feuer: ${FIRE_NAMES[R.state().p6.fire]}. Hebel weiterstellen`, use: () => R.act('fire', { level: (R.state().p6.fire + 1) % 4 }) });
    R.hot('flush', { at: 'still', label: 'Hahn öffnen: Kolben leeren', use: () => R.act('flush') }); const brew = () => R.act('brew'); R.zone(-1.15, 6.62, 1.55, .42, .42, .75, { at: 'still', label: () => R.state().solved.p6 ? 'Etwas in den Kolben geben' : 'Der Kolben', use: brew, item: id => { if (!/^(blume|phiole)/.test(id)) { ui.toast('Das gehört nicht in den Kolben.'); return false; } brew(); } });
    R.zone(-1.2, 6.5, 1.1, 2.6, 1.0, 2.0, { label: 'Der Ofen mit dem Kolben', focus: 'still' });
    let shut = 0; const closed = { label: 'Fensterladen öffnen', enabled: () => !R.state().p16.shutter, use: () => R.act('shutter') }; $('shutter_l').attach($('shutter_ring')); R.hot('shutter_l', closed); R.hot('shutter_r', closed); R.zone(4.25, 2.0, 1.85, .25, 1.3, 1.4, { label: () => R.state().p16.shutter ? 'Fensterladen schließen' : 'Fensterladen öffnen', use: () => R.act('shutter') });
    // Homunkulus
    const slate = R.board('slate', .84, .60, 1008, { emissive: 0xffffff }), slot = [], homun = $('homun'), hy = homun.position.y, fist = R.item('kobaltglas', $('homun_hand'), { scale: .62 }), bubbles = [];
    for (let i = 0; i < 6; i++) { R.text(`oilname_${i}`, .165, .05, OILS[i], 62, { res: 1800, gold: 1, glow: 0x9a7038 }); R.hot(`oil_${i}`, { at: 'homun', label: () => R.state().p7.slots.includes(i) ? `${OILS[i]} wieder herausnehmen` : `Einen Tropfen ${OILS[i]}`, use: () => { const s = R.state().p7.slots, k = s.indexOf(i), e = s.indexOf(null); if (k >= 0) R.act('oil', { slot: k, oil: null }); else if (e < 0) ui.toast('Alle vier Mulden sind voll.'); else R.act('oil', { slot: e, oil: i }); } }); }
    for (let i = 0; i < 4; i++) { const b = R.board(`slotnum_${i}`, .14, .035, 256), d = new THREE.Mesh(new THREE.CircleGeometry(.040, 24).rotateX(F), new THREE.MeshStandardMaterial({ roughness: .1 })); d.position.y = .012; $(`slot_${i}`).add(d); slot.push({ b, d }); R.zoneAt(`slot_${i}`, .14, .08, .14, { at: 'homun', label: () => R.state().p7.slots[i] === null ? `${i + 1}. Mulde, leer` : `${OILS[R.state().p7.slots[i]]} aus der ${i + 1}. Mulde nehmen`, use: () => R.state().p7.slots[i] === null ? ui.toast('Zieh ein Öl aus der Reihe dahinter.') : R.act('oil', { slot: i, oil: null }) }); }
    R.hot('feed_lever', { at: 'homun', label: 'Kolben drücken: die vier Tropfen geben', use: () => { R.anim(piston, 'y', 1, v => { piston.position.y = py - v * .06; }, .18, t => t, () => R.anim(piston, 'y', 0, v => { piston.position.y = py - v * .06; }, .5)); R.act('feed'); } }); const piston = $('feed_piston'), py = piston.position.y;
    R.zone(3.95, 4.7, 1.25, 1.0, 2.3, 1.0, { label: 'Das große Glas', focus: 'homun' }); R.zone(4.3, 4.45, 1.78, .15, 1.0, .75, { label: 'Schiefertafel', focus: 'homun' });
    const bub = n => { const m = new THREE.Mesh(new THREE.SphereGeometry(.021, 16, 12), new THREE.MeshBasicMaterial({ color: n ? 0xffb020 : 0xcfe0e4, transparent: true, opacity: n ? 1 : .75 })); if (n) m.material.color.multiplyScalar(2.2); $('homun').parent.add(m); return m; }, jar = R.pos('homun');
    // Metallkreis
    const pointer = $('pointer'); let turn = 0; for (let i = 0; i < 7; i++) R.decal(`metalface_${i}`, .17, .17, M.glyphTexture(`m${i}`, { width: 8, light: 'rgba(255,255,255,.35)', dark: 'rgba(6,5,6,.95)' }), { z: .001 });
    const stamps = ARTS.map((a, i) => { R.text(`stamptop_${i}`, .34, .07, a.name, 98, { res: 1600 }); const o = $(`stamp_${i}`), y = o.position.y; R.hot(o, { at: 'circle', label: () => R.state().p8.used.includes(i) ? `${a.name}: schon benutzt` : a.name, use: () => R.act('art', { i }) }); return { o, y }; });
    R.hot('art_reset', { at: 'circle', label: 'Zurück auf Blei', use: () => R.act('resetArts') }); R.zone(.85, 3.0, .75, 2.1, 2.2, .7, { label: 'Der Kreis der Metalle', focus: 'circle' });
    // Silberplatte
    const plate = R.item('silberplatte', $('silver_pos'), {}); R.zoneAt('silver_pos', .34, .4, .12, { label: 'Eine schwarz angelaufene Platte', use: () => R.act('takeSilver'), enabled: () => !R.state().open.silver });

    slate.mesh.material.emissiveIntensity = .5; const coal = []; $('deco').traverse(o => { if (o.isMesh && /glut/.test(o.material.name)) coal.push(o.material); });
    let level = .05;
    R.frame((dt, t) => {
      const k = 1 + Math.sin(t * 9.1) * .07 + Math.sin(t * 13.7) * .06 + Math.sin(t * 4.3) * .07; level += (heat - level) * Math.min(1, dt * 2.2); R.lm.y = level * k; fire.intensity = 7.2 * level * k; coal.forEach(m => { m.emissiveIntensity = (.02 + level * .42) * k; }); glow.material.opacity = .07 + .10 * level * k; flames.forEach((f, i) => { f.scale.setScalar(Math.max(.01, (level - .26) * [1.0, .95, 1.1][i])); f.visible = level > .3; });
      const l = 1 + Math.sin(t * 7.3) * .012 + Math.sin(t * 11.9) * .012; R.lm.x = 1.7 * l; lamp.intensity = 12 * l; homun.position.y = hy + Math.sin(t * .9) * .014; homun.rotation.z = Math.sin(t * .6) * .05; homun.rotation.y = Math.sin(t * .37) * .10;
      for (const b of [...bubbles]) { b.t += dt; const p = Math.max(0, b.t / 1.9); b.m.visible = b.t > 0; b.m.position.set(jar.x + Math.sin(p * 9 + b.a) * .05 + b.dx, jar.y - .15 + p * .60, jar.z + b.dz); if (p >= 1) { b.m.removeFromParent(); bubbles.splice(bubbles.indexOf(b), 1); } }
    });
    const move = (p, dur = .4, done) => { const a = wire.position.clone(); R.tween(wire, 'move', dur, k => { wire.position.lerpVectors(a, p, k); wire.position.y += Math.sin(k * Math.PI) * .12; }, done); };
    const flameTo = (color, s, dur) => { bf.material.uniforms.c.value.set(color); bf.material.uniforms.b.value.set(color).multiplyScalar(.6); bg.material.color.set(color); burn.color.set(color); R.anim(bf, 's', s, v => { bf.scale.setScalar(v); bg.material.opacity = .06 + .10 * v; burn.intensity = .12 * v * v; }, dur); };
    R.on = e => {
      if (e.type === 'dip') { const p = R.pos(`jar_${e.jar}`); p.y += .20; sample.material = sample.material.clone(); move(p, .45, () => { sample.material.color.set(SAMPLE[e.jar]); sample.visible = true; move(b2t(-4.0, 4.60, 1.10), .45); }); }
      if (e.type === 'flame') { const p = R.pos('burner'); p.y += .07; move(p, .35, () => { flameTo(e.color, 2.6, .25); R.after(2.8, () => { flameTo(0x4a78ff, 1, .6); sample.visible = false; move(home, .5); }); }); }
      if (e.type === 'bubbles') { let n = 0; for (const g of [...Array(e.gold).fill(1), ...Array(e.pale).fill(0)]) bubbles.push({ m: bub(g), t: -.35 - n++ * .42, a: n, dx: -.05 - Math.random() * .12, dz: (Math.random() - .5) * .28 }); }
      if (e.type === 'work' && e.stage === 5) { const o = $('brew_liquid'); liquid.color.set(0xe88fb0); R.tween(liquid, 'traum', 5, k => { const v = Math.min(1, k * 5) * Math.min(1, (1 - k) * 4); o.visible = v > .02; o.scale.y = Math.max(.01, v); liquid.color.lerpColors(ROSE, MOONDEW, Math.min(1, k * 2)); }); }
      if (e.type === 'work' || e.type === 'wrong') { steam.userData.amount = 4; R.after(2.2, () => { steam.userData.amount = R.state().p6.fire ? .9 : 0; }); }
    };
    return s => {
      heat = FIRE[s.p6.fire];
      tag.forEach((b, i) => b.draw((x, w, h) => { const n = s.p5.tags[i], t = n ? SALT_NAMES[SALTS[n - 1]] : '?'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '600 74px Cormorant, serif'; x.fillStyle = 'rgba(255,226,170,.4)'; x.fillText(t, w / 2 + 2, h / 2 + 4); x.fillStyle = s.solved.p5 ? 'rgba(40,18,2,.98)' : 'rgba(10,7,4,.95)'; x.fillText(t, w / 2, h / 2 + 2); }));
      if (R.core.instant) { sample.visible = s.p5.wire !== null; if (s.p5.wire !== null) { sample.material = sample.material.clone(); sample.material.color.set(SAMPLE[s.p5.wire]); } }
      lens.visible = s.p5.glass; fist.visible = !s.solved.p7;
      const a = THREE.MathUtils.degToRad(66 - s.p6.fire * 44), lv = $('fire_lever'); R.anim(lv, 'r', a, v => { lv.rotation.z = v; }, .45); steam.userData.amount = s.p6.fire && !s.solved.p6 ? .5 + s.p6.fire * .25 : 0;
      const o = $('brew_liquid'); R.colorTo(liquid, s.p6.mud ? 0x3c3833 : WORK_COLORS[s.p6.stage][1], 1.1);
      R.anim(o, 'v', s.solved.p6 ? 0 : 1, v => { o.scale.y = Math.max(.01, v); o.visible = v > .02; }, 4.5, t => t < .55 ? 0 : (t - .55) / .45);
      R.anim(moon, 'o', s.p16.shutter ? 1 : 0, v => { $('shutter_l').rotation.y = -1.85 * v; $('shutter_r').rotation.y = 1.85 * v; moon.intensity = 210 * v; R.lm.z = .05 + 1.25 * v; beam.material.uniforms.o.value = .16 * v; beam.visible = v > .01; }, 1.3);
      slot.forEach(({ b, d }, i) => { const o = s.p7.slots[i]; d.visible = o !== null; if (o !== null) d.material.color.set([0xb85a18, 0x7a3a14, 0xc02848, 0x4a8a20, 0x9ab420, 0x6a1410][o]); b.draw((x, w, h) => { x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 56px Cormorant, serif'; x.fillStyle = 'rgba(255,220,150,.9)'; x.fillText(o === null ? i + 1 : OILS[o], w / 2, h / 2 + 4); }); });
      slate.draw((x, w, h) => {
        x.strokeStyle = x.fillStyle = 'rgba(226,232,226,.86)'; x.font = '600 50px Cormorant, serif'; x.textBaseline = 'middle'; if (!s.p7.tries.length) { x.textAlign = 'center'; x.globalAlpha = .55; x.fillText('Vier Tropfen, vier Öle', w / 2, h / 2); x.globalAlpha = 1; return; }
        x.textAlign = 'center'; const list = s.p7.tries.slice(-12), off = s.p7.tries.length - list.length; list.forEach((t, i) => { const X = i < 6 ? 40 : w / 2 + 30, y = 80 + (i % 6) * 112; x.globalAlpha = .5; x.font = '500 34px Cormorant, serif'; x.fillText(`${i + 1 + off}`, X, y); x.globalAlpha = 1; x.font = '600 56px Cormorant, serif'; t.g.forEach((o, k) => x.fillText(OILS[o][0], X + 58 + k * 56, y)); for (let k = 0; k < t.gold + t.pale; k++) { x.beginPath(); x.arc(X + 286 + (k % 2) * 44, y - 20 + (k >> 1) * 42, 14, 0, 7); if (k < t.gold) { x.fillStyle = '#ffb42e'; x.fill(); x.fillStyle = 'rgba(226,232,226,.86)'; } else { x.lineWidth = 5; x.stroke(); } } });
      });
      const at = s.p8.path.at(-1); if (R.core.instant) turn = at; else { let d = at - ((turn % 7) + 7) % 7; if (d > 3) d -= 7; if (d < -3) d += 7; turn += d; } R.anim(pointer, 'r', -turn * Math.PI * 2 / 7, v => { pointer.rotation.y = v; }, .9);
      stamps.forEach(({ o, y }, i) => R.anim(o, 'y', s.p8.used.includes(i) ? 1 : 0, v => { o.position.y = y - v * .09; }, .3)); plate.visible = !s.open.silver;
      const d = $('door2'); R.anim(d, 'o', s.open[2] ? 1 : 0, v => { d.rotation.y = 1.75 * v; }, 2.4);
    };
  },
};
