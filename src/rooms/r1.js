// Raum 1: Das Gewölbe
import * as THREE from 'three';
import { EMBLEMS, BASINS, EMBLEM_NAMES, WELL_ORDER, WELL_GOAL } from '../puzzles/data.js';
const U = .075, F = -Math.PI / 2;
export default {
  id: 1, file: 'r1', groups: ['A'], floor: 'stone', probe: [0, 2.6, 1.7], exposure: 1.5, spec: 7, env: 1, fill: { rest: .2, basins: .75, gate: .6, tombs: .4 }, fov: { tombs: 60, basins: 50 },
  spawn: { 0: [-.6, .42, -.27, -.19], 2: [0, 9.6, Math.PI] },
  walk: [{ r: [-4.4, .35, 4.4, 10.15] }],
  solid: [...[-2.25, 2.25].flatMap(x => [3, 7.5].map(y => ({ c: [x, y, .42] }))), { c: [0, 5.25, 1.18] }, { r: [-4.75, 3.5, -3.6, 7.3] }, { r: [-3.85, 9.7, -3.25, 10.4] }, { r: [.1, 1.1, 1.0, 1.6] }, { c: [1.36, .5, .38] }, { c: [2.08, .46, .34] }, { r: [1.4, 9.25, 2.0, 9.75] }, { r: [2.16, 9.42, 3.28, 10.5] }, { r: [-2.4, .0, -1.0, 1.0] }],
  setup(R) {
    const { M, $ } = R, scene = R.scene; R.lm.set(1.7, 0, 0);
    // Licht
    R.light('spot', 0, 5.25, 6.2, 0xa0ccff, 190, { target: [0, 5.25, 0], angle: .3, penumbra: .55, shadow: true, near: .8 });
    const lamp = R.light('point', 0, 0, 1, 0xff9c4a, 7, { shadow: true, near: .16 }), bounce = R.light('point', 0, 0, 1, 0xff8a40, 1.2);
    lamp.userData.noProbe = bounce.userData.noProbe = true;
    const cone = R.shaft(.5, 1.15, 4.1, 0x9fc8ff, .06); cone.position.set(0, 2.5, -5.25); scene.add(cone);
    R.dust([-1.2, 4, .3], [1.2, 6.5, 4], 90, { color: 0xbcd8ff, size: 10, opacity: .55 }); R.dust([-4.6, 0, .2], [4.6, 10.4, 3], 130, { color: 0x8fb0b8, size: 7, opacity: .22 });
    scene.fog = new THREE.FogExp2(0x0a1216, .035);
    const wp = R.water(new THREE.CircleGeometry(.79, 48).rotateX(F), { color: 0x062a2a, emissive: 0x031c1a, repeat: 1.4, opacity: .93 }); wp.position.set(0, .3, -5.25); scene.add(wp);
    // Laterne
    const lantern = $('lantern'), home = lantern.position.setY(.848).clone(), fl = R.flame(.032, 0xffa850, { power: 1.6 }); $('lantern_flame').add(fl); const halo = R.glow(.34, 0xff8a30, .10); $('lantern_flame').add(halo);
    lantern.traverse(c => { if (c.isMesh) c.castShadow = false; });
    const wallOut = [0, 1, 2, 3].map(i => new THREE.Vector3(0, 0, 1).applyQuaternion($(`hook_${i}`).getWorldQuaternion(new THREE.Quaternion())).multiplyScalar(.10)); let carried = false; const tmp = new THREE.Vector3(), cam = R.core.camera;
    M.softClamp(lantern, .22); const look = new THREE.Vector3(), side = new THREE.Vector3(), feel = new THREE.Raycaster(); feel.far = 2.4; let hidden = false, gap = 2.4, room = 2.4, feelT = 0;
    R.frame((dt, t) => {
      const fk = 1 + Math.sin(t * 11) * .035 + Math.sin(t * 17.3) * .03 + Math.sin(t * 5.1) * .03, at = R.state().p1.at, focus = R.game.player.focus, hung = typeof at === 'number', aim = carried && R.game.player.aim(look), near = !!aim; bounce.intensity = near ? .4 : 1.2; fl.material.uniforms.p.value = carried ? .9 : 1.3; halo.material.opacity = (carried ? .05 : .13) * fk;
      if (carried) { tmp.set(-.46, -.36, -.78).applyQuaternion(cam.quaternion).add(cam.position); lantern.position.lerp(tmp, Math.min(1, dt * 14)); lantern.rotation.set(0, cam.rotation.y, Math.sin(t * 2.2) * .03); }
      if (near !== hidden) { hidden = near; lantern.visible = !near; }
      if (near) { const d = look.distanceTo(cam.position); side.set(-1, 0, 0).applyQuaternion(cam.quaternion); lamp.position.lerpVectors(cam.position, look, focus === 'gate' ? 0 : .28).addScaledVector(side, d * (focus === 'gate' ? .62 : .3)); lamp.position.y += d * (focus === 'gate' ? .5 : .24); bounce.position.copy(cam.position); lamp.intensity = 2.3 * d * d * fk; }
      else { $('lantern_flame').getWorldPosition(tmp); lamp.position.copy(tmp); bounce.position.copy(tmp).y += .35; if (hung) lamp.position.add(wallOut[at]); if (carried) lamp.position.y += .10; if (!carried && !hung) lamp.position.y += .16; if (carried && (feelT -= dt) < 0) { feelT = .12; feel.ray.origin.copy(cam.position); feel.ray.direction.set(0, 0, -1).applyQuaternion(cam.quaternion); gap = feel.intersectObjects(R.statics, false)[0]?.distance ?? 2.4; } room += (gap - room) * Math.min(1, dt * 4); // dicht vor einer Wand blendet die Laterne nicht
        lamp.intensity = (carried ? 9 * Math.min(1, .28 + .72 * (room / 2.4) ** 1.5) : hung ? 2.8 : 2.2) * fk; }
      if (carried) lamp.shadow.needsUpdate = R.core.q.shadows > 0;
    });
    R.hot('lantern', { label: 'Laterne nehmen', enabled: () => !carried, use: () => R.act('lantern', { to: 'carry' }), prio: .3, any: [0, 1, 2, 3].map(i => `relief_${i}`) });
    // Reliefs: erscheinen nur im Streiflicht
    const draw = i => M.engraved(1024, 768, x => { const g = (id, a, b, s, w = 6) => M.strokeGlyph(x, id, a, b, s, w); if (i < 3) { g(['hirsch', 'kraehe', 'fisch'][i], 332, 60, 360, 5); const n = BASINS.goal[i], s = 130; for (let k = 0; k < n; k++) g('woge', 512 - n * s / 2 + k * s + 15, 520, 100, 11); } else { g('auge', 90, 190, 350, 5); g('schlange', 580, 190, 350, 5); x.lineWidth = 12; x.strokeRect(60, 150, 410, 440); x.strokeRect(554, 150, 410, 440); x.beginPath(); x.moveTo(470, 370); x.lineTo(554, 370); x.stroke(); } }, { depth: 5, light: 'rgba(255,214,150,.75)', dark: 'rgba(8,5,3,.92)' });
    const reliefs = [0, 1, 2, 3].map(i => R.decal(`relief_${i}`, 1.16, .87, draw(i), { opacity: 0, z: .004 }));
    for (let i = 0; i < 4; i++) {
      const hang = () => { if (R.state().p1.at === 'carry') R.act('lantern', { to: i }); else if (R.state().p1.at === i) R.act('lantern', { to: 'carry' }); else R.game.ui.toast('Ein leerer Haken dicht an der Wand.'); };
      R.zoneAt(`hook_${i}`, .42, .8, .5, { y: -.1, label: () => carried ? 'Laterne an den Haken hängen' : 'Eiserner Haken', use: hang, enabled: () => R.state().p1.at !== i, any: [`relief_${i}`] });
      R.zoneAt(`relief_${i}`, 1.25, .95, .1, { label: () => R.state().p1.at === i ? 'Relief betrachten' : 'Glatte Steinplatte', focus: `relief_${i}` });
    }
    // Tafeln
    const plaque = (n, w, h, t, size, light = 'rgba(255,214,140,.35)') => R.decal(n, w, h, M.textTexture(Math.round(w * 1024), Math.round(h * 1024), t, { size, light, dark: 'rgba(12,8,4,.9)' }), { z: .024 });
    plaque('plaque_becken', .46, .32, 'Drei Tiere\ntrinken\naus demselben\nWasser', 58); plaque('plaque_haken', .42, .28, 'Von vorn\nschweigt der Stein', 54); plaque('plaque_nische', .48, .14, 'Er legte den ersten Stein', 40); plaque('plaque_tor', 1.4, .26, 'NENNE UNS, WIE WIR GINGEN', 92, 'rgba(255,240,210,.3)').position.z = .012;
    const read = (n, w, h, id, label, at) => R.zoneAt(n, w, h, .08, { label, use: () => R.act('read', { id }), at });
    read('plaque_becken', .55, .4, 'becken', 'Tafel lesen'); read('plaque_becken', .55, .4, 'becken', 'Tafel lesen', 'basins'); read('plaque_haken', .5, .36, 'haken', 'Tafel lesen'); read('plaque_nische', .55, .2, 'nische', 'Inschrift lesen', 'tombs'); read('plaque_nische', .55, .2, 'nische', 'Inschrift lesen'); read('plaque_tor', 1.5, .34, 'tor', 'Inschrift lesen'); R.hot('doc_brief', { label: 'Den Brief noch einmal lesen', use: () => R.act('read', { id: 'brief' }) }); R.zone(1.68, 9.5, 1.1, .5, .6, .3, { label: 'Chronik lesen', use: () => R.act('read', { id: 'chronik' }) });
    R.zone(-3.55, 10.0, 1.25, .5, .5, .6, { label: 'Ein leerer Sockel', idle: true, use: () => R.game.ui.toast('Im Staub ein runder Abdruck. Hier stand jahrelang etwas Schweres.') });
    R.remark(-2.05, 10.36, 1.27, .8, .3, .3, 'Messingkelche', 'Innen sind sie grün. Sie stehen schon so lange hier, dass sie am Brett festsitzen.'); R.remark(-4.6, 5.25, 2.08, .4, .5, .5, 'Ein steinerner Löwe', 'Aus seinem Maul lief einmal Wasser in die Becken.'); R.remark(2.72, 9.96, .95, .8, .8, 1.5, 'Eine alte Statue', 'Das Wasser hat ihr Gesicht fast ausgelöscht.');
    // Becken
    let from = null; const level = [], names = BASINS.names;
    for (let i = 0; i < 3; i++) {
      const w = R.water(new THREE.CircleGeometry(.352, 40).rotateX(F), { color: 0x0d4a46, emissive: 0x04201e, repeat: .8, opacity: .88 }); $(`basin_${i}`).add(w); level.push(w); R.decal(`basinsign_${i}`, .46, .46, M.glyphTexture(['hirsch', 'kraehe', 'fisch'][i], { width: 5 }), { z: .028 });
      const h = BASINS.cap[i] * U + .4;
      R.zoneAt(`basin_${i}`, 1.0, h, 1.0, { y: h / 2 - .2, at: 'basins', label: () => from === null ? `${names[i]}: ${R.state().p2[i]} von ${BASINS.cap[i]}. Von hier gießen` : from === i ? 'Doch nicht von hier' : `${names[from]} in ${names[i]} leiten`, use: () => { if (R.state().solved.p2) return R.game.ui.toast('Das Wasser steht still.'); if (from === null) { from = i; R.game.ui.toast(`${names[i]} öffnet sich. Wohin soll das Wasser?`, 2500); } else if (from === i) from = null; else { const f = from; from = null; R.game.ui.hush(); R.act('pour', { from: f, to: i }); } mark(); } });
    }
    const rings = [0, 1, 2].map(i => { const m = new THREE.Mesh(new THREE.TorusGeometry(.41, .012, 8, 48).rotateX(F), new THREE.MeshBasicMaterial({ color: 0xffc060, transparent: true, opacity: 0 })); m.position.y = BASINS.cap[i] * U + .08; $(`basin_${i}`).add(m); return m; }), mark = () => rings.forEach((m, i) => R.anim(m, 'o', from === i ? .95 : 0, v => { m.material.opacity = v; }, .25));
    R.zone(-4.15, 5.25, .9, 1.1, 3.5, 1.7, { label: 'Die drei Becken', focus: 'basins', enabled: () => !R.state().solved.p2 }); R.hot('basin_reset', { label: 'Stöpsel ziehen: alles zurück zum Hirsch', at: 'basins', use: () => { from = null; mark(); R.act('resetBasins'); } });
    // Geheimfach
    const lid = $('fach_deckel'), sealModel = [], pit = $('seals_pit'); EMBLEMS.forEach((e, i) => { const o = R.item(`siegel_${e}`, pit, { rot: [F + .25, 0, i * 1.3], pos: [Math.cos(i * 1.25) * .1, i * .022, Math.sin(i * 1.25) * .1] }); sealModel.push(o); });
    R.zone(-3.05, 5.25, -.15, .85, .8, .4, { label: 'Fünf bronzene Siegel nehmen', enabled: () => R.state().solved.p2 && !R.state().open.seals, use: () => { R.game.player.leave(); R.act('takeSeals'); }, any: ['basins'], prio: .4, floor: true });
    // Gruft
    const placed = [0, 1, 2, 3, 4].map(i => EMBLEMS.map(e => { const o = R.item(`siegel_${e}`, $(`tomb_${i}`), {}); o.visible = false; return o; }));
    R.zone(4.75, 5.25, 1.25, .5, 6.4, 1.6, { label: 'Fünf Nischen', focus: 'tombs' });
    for (let i = 0; i < 5; i++) R.zoneAt(`tomb_${i}`, .95, 1.2, .4, { y: .25, z: -.1, at: 'tombs', label: () => { const e = R.state().p3[i]; return e ? `Siegel mit ${EMBLEM_NAMES[e]} herausnehmen` : R.game.selected?.startsWith('siegel_') ? 'Siegel hier einsetzen' : 'Eine leere Mulde'; }, item: id => { if (!id.startsWith('siegel_')) { R.game.ui.toast('Das passt nicht in die Mulde.'); return false; } R.act('tomb', { slot: i, emblem: id.slice(7) }); }, use: () => R.state().p3[i] ? R.act('tomb', { slot: i, emblem: null }) : R.game.ui.toast(R.state().items.some(x => x.startsWith('siegel_')) ? 'Wähle zuerst unten ein Siegel aus.' : 'Eine runde Mulde, handtellergroß. Darin lag einmal etwas.') });
    // Räderschloss
    for (let i = 0; i < 5; i++) {
      EMBLEMS.forEach((e, k) => { const n = $(`gearface_${i}_${k}`); R.decal(n, .088, .088, M.glyphTexture(e, { width: 8, light: 'rgba(255,226,160,.6)', dark: 'rgba(10,6,2,.95)' }), { z: .001 }); });
      R.hot(`gear_${i}`, { at: 'gate', label: p => { const c = R.pos(`gear_${i}`); return p.x > c.x ? 'Nach rechts drehen' : 'Nach links drehen'; }, use: p => R.act('gear', { i, dir: p.x > R.pos(`gear_${i}`).x ? -1 : 1 }) });
    }
    R.hot('gear_reset', { at: 'gate', label: 'Alle Räder zurückstellen', use: () => R.act('resetGears') });
    R.zone(0, 10.4, 1.4, .3, 1.9, 2.4, { label: 'Das Gitter mit den fünf Rädern', focus: 'gate', enabled: () => !R.state().open[1] }); R.zone(0, 11.0, 1.4, .8, 1.9, 2.6, { label: 'Hinauf in die Alchemistenküche', enabled: () => R.state().open[1], use: () => R.act('go', { room: 2 }), through: true });
    // Brunnen
    const stones = []; WELL_ORDER.forEach((g, i) => { const e = $(`wellglyph_${i}`); const d = R.decal(e, .22, .22, M.glyphTexture(g, { width: 7 }), { z: .002, emissive: 0x55e0c0 }); d.material.emissiveIntensity = 0; const lit = R.decal(e, .22, .22, M.glyphTexture(g, { width: 9, light: null, dark: 'rgba(120,255,225,1)' }), { z: .003, emissive: 0x9affea, opacity: 0 }); lit.material.emissiveIntensity = 1.5; stones.push({ o: $(`wellstone_${i}`), y: $(`wellstone_${i}`).position.y, d, g, lit }); R.hot(`wellstone_${i}`, { at: 'well', label: 'Stein drücken', use: () => { if (R.state().solved.p12) return; if (R.state().p12.includes(g)) return; R.act('well', { glyph: g }); } }); });
    R.zone(0, 5.25, .5, 2.4, 2.4, 1.1, { label: 'Der Brunnen', focus: 'well', use: () => { if (!R.state().docs.includes('brunnen')) R.after(.9, () => R.act('read', { id: 'brunnen' })); } });

    const leave = f => () => { if (R.game.player.focus === f) R.game.player.leave(); };
    R.on = e => {
      if (e.type !== 'solved') return;
      if (e.puzzle === 'p2') R.after(.5, () => R.glance([-1.75, 3.75, 1.75], [-3.0, 5.25, 0], { hold: 3, done: leave('basins') }));
      if (e.puzzle === 'p3') R.after(.7, () => { R.glance([0, 8.6, 1.55], [0, 10.5, 1.45], { hold: 2.4, done: leave('tombs') }); R.after(1, () => R.tween($('gear_reset'), 'wach', 1.6, k => { for (let i = 0; i < 5; i++) $(`gear_${i}`).rotation.z = gearTurns[i] * Math.PI * 2 / 5 + Math.sin(k * Math.PI * 5) * .07 * (1 - k) * (i % 2 ? -1 : 1); })); });
      if (e.puzzle === 'p4') R.after(3.2, leave('gate'));
    };
    let gearTurns = null;
    return s => {
      carried = s.p1.at === 'carry'; if (typeof s.p1.at === 'number') { const p = R.pos(`hook_${s.p1.at}`); lantern.position.copy(p); lantern.position.y -= .04; lantern.rotation.set(0, 0, 0); } else if (s.p1.at === 'floor') lantern.position.copy(home);
      reliefs.forEach((d, i) => R.anim(d, 'o', s.p1.at === i ? 1 : 0, v => { d.material.opacity = v; d.visible = v > .01; }, 1.1));
      level.forEach((w, i) => { const v = s.p2[i] * U; R.anim(w, 'y', v, y => { w.position.y = y + .004; w.visible = y > .01; }, 1.2); const f = $(`schwimmer_${i}`); f.userData.y0 ??= f.position.y; R.anim(f, 'y', v, y => { f.position.y = f.userData.y0 + y; }, 1.2); });
      R.anim(lid, 'x', s.solved.p2 ? 1 : 0, v => { lid.position.x = -3.05 + v * .86; lid.position.y = -.04 + Math.min(1, v * 5) * .075; }, 3.4, t => { const k = Math.max(0, (t - .45) / .55); return k * k * (3 - 2 * k); }); sealModel.forEach(o => { o.visible = !s.open.seals; });
      placed.forEach((row, i) => row.forEach((o, k) => { o.visible = s.p3[i] === EMBLEMS[k]; }));
      if (!gearTurns || R.core.instant) gearTurns = [...s.p4]; for (let i = 0; i < 5; i++) { let d = s.p4[i] - ((gearTurns[i] % 5) + 5) % 5; if (d > 2) d -= 5; if (d < -2) d += 5; gearTurns[i] += d; const g = $(`gear_${i}`); R.anim(g, 'r', gearTurns[i] * Math.PI * 2 / 5, v => { g.rotation.z = v; }, .55); }
      const gate = $('gate'); R.anim(gate, 'y', s.open[1] ? 2.45 : 0, v => { gate.position.y = v; }, 3.2, t => t * t * (3 - 2 * t));
      stones.forEach(({ o, y, lit, g }) => { const on = s.solved.p12 ? WELL_GOAL.includes(g) : s.p12.includes(g); R.anim(o, 'y', on ? 1 : 0, v => { o.position.y = y - v * .075; lit.material.opacity = v; lit.visible = v > .01; }, .3); });
      R.anim(wp, 'e', s.solved.p12 ? 1 : 0, v => { wp.material.emissive.setRGB(.02 + v * .1, .16 + v * .5, .14 + v * .45); }, 1.5);
    };
  },
};
