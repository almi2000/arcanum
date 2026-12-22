// Raum 4: Der Nachtgarten
import * as THREE from 'three';
import { SKY, SEASONS } from '../puzzles/data.js';
import { b2t } from '../engine/room.js';
const F = -Math.PI / 2, ROM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
const LOOK = [{ tint: [.84, .96, 1.16], sat: .82, cloud: 0, stars: 1.5 }, { tint: [1, 1, 1.04], sat: 1, cloud: .62, stars: .35 }, { tint: [1, 1.03, .97], sat: 1.08, cloud: .5, stars: .45 }, { tint: [1.12, .99, .86], sat: 1, cloud: .8, stars: .2 }];
export default {
  id: 4, file: 'r4', groups: ['A', 'B'], floor: 'stone', probe: [0, 3.2, 1.9], exposure: 1.45, spec: 5, env: 1, fill: .4, fov: { pond: 50, sky: 46, pots: 57, ...Object.fromEntries(ROM.map((_, i) => [`pot_${i}`, 56])) }, parent: f => f.startsWith('pot_') ? 'pots' : null,
  spawn: { 3: [0, .8, 0], 5: [0, 9.9, Math.PI] },
  walk: [{ r: [-4.75, .1, 4.75, 10.9] }, { r: [-.55, -.5, .55, .2] }],
  solid: [{ r: [-4.8, 3.4, -3.38, 6.6] }, { r: [-4.8, 7.4, -2.28, 10.8] }, { r: [1.93, 9.68, 3.62, 10.8] }, { r: [2.93, 0, 4.8, 1.22] }, { c: [-.6, 5.9, 1.45] }, { c: [.1, 5.9, 1.85] }, { c: [.8, 5.9, 1.45] }, { c: [-1.75, 2.75, .32] }, { r: [-4.3, 0, -1.72, .93] }, { c: [-1.35, .5, .2] }, { r: [3.4, 1.9, 4.8, 3.2] }, { r: [3.74, 4.1, 4.8, 7.7] }, { c: [4.35, 3.55, .3] }, { r: [4.0, 7.4, 4.8, 9.75] }, { c: [-4.35, 2.35, .35] }, { c: [-2.95, 7.0, .1] }, { c: [1.62, 9.45, .1] }, { c: [2.6, 1.7, .1] }, { r: [-1.2, 10.35, 1.2, 10.9], if: s => !s.open[4] }],
  setup(R) {
    const { M, $ } = R, scene = R.scene, ui = R.game.ui, w = R.game.world, sinking = () => R.state().open[4] && thorns[0].visible;
    // Licht und Himmel
    const moon = R.light('spot', 11, -6.5, 17, 0x9cbcff, 2100, { target: [0, 5.6, 0], angle: .31, penumbra: .15, shadow: true, near: 6, radius: 2.4 }); const l1 = R.light('point', -2.95, 7.0, 1.8, 0xffa050, 2), l2 = R.light('point', 1.62, 9.45, 1.8, 0xffa050, 2.2), l3 = R.light('point', .9, 1.6, 2.4, 0xffa860, 3.4);
    const sky = R.sky({ top: 0x0a1430, low: 0x2b4672, moon: [11, 17, 6.5 + 5.6], cloudColor: 0x3a5078, hills: 0x060a12, power: .55 }); R.candles({ size: .03, halo: .42, dim: .3 }); scene.fog = new THREE.FogExp2(0x142238, .016); for (const o of R.statics) if (/mauer4|stein4/.test(o.material.name)) o.material.shadowSide = THREE.FrontSide; else if (o.material.name === 'erde4') o.material.color.setRGB(.13, .10, .08); R.mesh('glas_dach').castShadow = false; $('glas_w').traverse(o => { o.castShadow = false; }); scene.traverse(o => { if (/^(glas_|eis)/.test(o.name)) o.traverse(c => { c.castShadow = false; }); });
    const drift = [R.dust([-4.8, 0, 0], [4.8, 11, 5], 620, { color: 0xffffff, size: 17, rise: -.42, opacity: .75, speed: .12 }), R.dust([-4.6, .5, .1], [4.6, 10.8, 4], 170, { color: 0xffb8cc, size: 20, rise: -.22, opacity: .6, speed: .15 }), R.dust([-4.6, .5, .3], [4.6, 10.8, 2.4], 150, { color: 0xd4ff70, size: 24, rise: .01, opacity: .95, speed: .09 }), R.dust([-4.6, .5, .1], [4.6, 10.8, 4], 130, { color: 0xff9030, size: 24, rise: -.30, opacity: .55, speed: .2 })];
    // Türen
    R.zone(0, -.25, 1.1, 1.3, .5, 2.2, { label: 'Zurück in die Bibliothek', use: () => R.act('go', { room: 3 }), through: true });
    R.zone(0, 10.75, 1.4, 1.9, .7, 2.7, { label: () => sinking() ? 'Die Dornen schlafen ein' : R.state().open[4] ? 'Hinauf ins Sanktum' : 'Dornen versperren den Bogen', use: () => sinking() ? 0 : R.state().open[4] ? R.act('go', { room: 5 }) : R.act('thorns'), item: id => { if (id === 'traumwasser') R.act('thorns'); else { ui.toast('Die Dornen rühren sich nicht.'); return false; } }, through: true });
    // Rad
    for (let k = 0; k < 4; k++) R.decal(`season_${k}`, .17, .17, M.glyphTexture(`j${k}`, { width: 6, light: null, dark: 'rgba(255,214,130,.95)' }), { z: .003 });
    R.hot('season_wheel', { label: () => `Das Rad steht auf ${SEASONS[R.state().p14.season]}. Weiterdrehen`, use: () => { if (!turning) R.act('season'); } });
    // Lesen
    R.hot('doc_garten', { label: 'Gartentagebuch lesen', use: () => R.act('read', { id: 'garten' }) }); R.text('pond_plaque', .60, .13, 'Was der Teich vergessen hat', 62, { res: 1300, gold: 1 }); R.zoneAt('pond_plaque', .66, .2, .08, { label: 'Tafel am Teich lesen', use: () => R.act('read', { id: 'teich' }), any: ['pond'], prio: .3 });
    const spot = R.board('cat_spot', .30, .34, 256, { opacity: .6 }); spot.draw((x, W, H) => { x.filter = 'blur(3px)'; x.strokeStyle = 'rgba(8,6,4,.9)'; x.lineWidth = 9; x.beginPath(); x.ellipse(W / 2, H / 2, W * .36, H * .42, 0, 0, 7); x.stroke(); x.fillStyle = 'rgba(200,190,165,.28)'; x.fill(); }); R.zoneAt('cat_spot', .34, .38, .06, { label: 'Ein heller Fleck auf dem Holz', idle: true, use: () => ui.toast('Ein ovaler Fleck. Hier saß jahrelang etwas Steinernes und hat das Holz vor der Sonne geschützt.') });
    R.remark(-3.05, .61, 1.06, .34, .3, .36, 'Eine Pferdefigur', 'Schwer und kalt. Sie steht hier, seit der Tisch steht.'); R.remark(-3.72, .57, .94, .42, .5, .14, 'Ein alter Dolch', 'Rostig und stumpf. Damit schneidest du keinen Stängel durch.');
    // Teich
    const wp = R.water(new THREE.CircleGeometry(1, 56).rotateX(F), { color: 0x0a2630, emissive: 0x02080c, repeat: 2.2, opacity: .72, bump: .22, speed: .012 }); wp.scale.set(1.6, 1, 1.48); wp.position.copy(R.pos('water')); wp.receiveShadow = true; scene.add(wp);
    const fill = () => R.act('fillCan'), bloom = [], lit = []; for (let i = 0; i < 9; i++) { bloom.push([$(`bloom_${i}`), $(`lbud_${i}`)]); R.hot(`lily_${i}`, { at: 'pond', label: () => R.state().p14.season === 2 ? `Rose ${i + 1} berühren` : 'Eine geschlossene Seerose', use: () => R.act('lily', { i }) }); }
    const pondGlow = R.light('point', .1, 5.9, .5, 0xff9ac0, 0); pondGlow.userData.noProbe = true;
    R.zone(.1, 5.9, .25, 3.5, 3.3, .5, { label: 'Der Teich mit neun Seerosen', focus: 'pond', item: id => { if (id === 'kanne_leer') fill(); else { ui.toast('Das gehört nicht ins Wasser.'); return false; } } }); R.zoneAt('dip_spot', .6, .4, .7, { label: () => w.has('kanne_leer') ? 'Kanne füllen' : 'Trittstein am Wasser', use: fill, item: id => { if (id === 'kanne_leer') fill(); else { ui.toast(id === 'kanne_voll' ? 'Die Kanne ist voll.' : 'Das gehört nicht ins Wasser.'); return false; } }, prio: .5, any: ['pond'], floor: true });
    // Sternbild
    const stars = new THREE.Group(), H = 30, S = 7.5; scene.add(stars); const at = i => b2t(.48 + S * (1 - i % 3), 4.96 + S * (1 - (i / 3 | 0)), 1.4 + H), lines = [[0, 4], [4, 5], [5, 8], [8, 7], [4, 7]];
    SKY.forEach((on, i) => { const a = R.glow(on ? 4.6 : .85, on ? 0xbcd6ff : 0x8fa4c8, on ? .85 : .5), b = R.glow(on ? 1.5 : .4, 0xffffff, on ? 1 : .6); for (const s of [a, b]) { s.position.copy(at(i)); s.material.depthTest = true; s.material.fog = false; s.userData.o = s.material.opacity; stars.add(s); lit.push(s); } });
    const lm = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(lines.flat().map(at)), new THREE.LineBasicMaterial({ color: 0x9fc0ff, transparent: true, opacity: .22, fog: false })); lm.raycast = () => {}; stars.add(lm);
    R.zone(.1, 5.2, 4.55, 5, 6, .25, { label: 'Durch das Glasdach sehen', focus: 'sky', through: true, use: () => ui.toast(R.state().p14.season ? 'Dunst und Wolken. Kein einziger Stern steht klar am Himmel.' : 'Eine klare, eisige Nacht.') });
    // Efeu, Kanne, Bohne
    const can = R.item('kanne_leer', $('can_spot'), {}); R.zoneAt('can_spot', 1.1, 1.3, .7, { label: () => R.state().p14.season ? 'Dichter Efeu, darin blinkt Metall' : 'Die Gießkanne nehmen', enabled: () => !R.state().open.can, use: () => R.act('takeCan') });
    R.zoneAt('seed_spot', 1.7, 1.3, 1.8, { label: 'Kapseln der Mondbohne', use: () => R.act('takeSeeds') });
    const bed = () => { const p = R.state().p14; if (p.bed === 'reif') R.act('harvest'); else if (p.bed === 'gesät' || p.bed === 'ranke') { if (w.has('kanne_leer') && !w.has('kanne_voll')) return ui.toast('Die Kanne ist leer.'); R.act('water'); } else if (p.bed === 'verdorrt') ui.toast('Vertrocknet. Wenn das Jahr weitergeht, ist das Beet wieder frei.'); else R.act('sow'); };
    R.zone(-4.05, 5.0, .95, 1.25, 2.7, 1.7, { label: () => { const p = R.state().p14, wet = p.watered >= (p.bed === 'gesät' ? 1 : 2) ? 'feucht' : 'trocken'; return { leer: 'Ein leeres Beet mit Rankgitter', 'gesät': `Ein Keimling, die Erde ist ${wet}`, ranke: `Eine Bohnenranke, die Erde ist ${wet}`, reif: R.state().solved.p14 ? 'Die leere Schote' : 'Eine pralle, leuchtende Schote', verdorrt: 'Eine verdorrte Ranke' }[p.bed]; }, use: bed, item: id => { if (id === 'samen') R.act('sow'); else if (id === 'kanne_voll') R.act('water'); else { ui.toast(id === 'kanne_leer' ? 'Die Kanne ist leer.' : 'Das hilft hier nicht.'); return false; } } });
    // Töpfe
    for (let i = 0; i < 8; i++) { R.text(`potnum_${i}`, .14, .09, ROM[i], 104, { res: 1200, light: 'rgba(255,215,180,.4)' }); R.zoneAt(`plant_${i}`, .34, .74, .34, { y: .18, at: 'pots', label: `Topf ${ROM[i]} genau ansehen`, focus: `pot_${i}` }); R.zoneAt(`plant_${i}`, .30, .74, .30, { y: .2, at: `pot_${i}`, label: () => R.state().p14.season === 2 ? `Blüte von Topf ${ROM[i]} abschneiden` : 'Jetzt blüht hier nichts', use: () => R.act('cut', { i }), item: id => { if (id !== 'schere') { ui.toast('Damit lässt sich der Stängel nicht schneiden.'); return false; } R.act('cut', { i }); } }); }
    R.zone(4.25, 5.9, 1.0, 1.1, 3.6, 1.3, { label: 'Acht Töpfe mit Nachtblühern', focus: 'pots' }); R.zone(4.0, 2.55, .35, 1.2, 1.3, .8, { label: 'Komposthaufen', use: () => R.act('compost') });
    for (let i = 0; i < 8; i++) $(`flower_${i}`).traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.emissiveIntensity *= .22; o.material.roughness = .75; } });
    // Schrank
    const shelfLight = R.light('point', 3.75, 9.1, 1.75, 0xffb070, 0, { distance: 2.2 }); shelfLight.userData.noProbe = true;
    const inside = { enabled: () => R.state().open.cabinet, through: true, prio: .6 }; R.hot('doc_schluessel', { label: 'Bestimmungsschlüssel lesen', use: () => R.act('read', { id: 'schluessel' }), ...inside }); R.hot('doc_rezept', { label: 'Eine Schriftrolle lesen', use: () => R.act('read', { id: 'rezept' }), ...inside }); R.zone(4.45, 9.1, 1.05, .75, 1.2, 2.0, { label: 'Der Schrank des Gärtners', enabled: () => !R.state().open.cabinet, use: () => R.act('cabinet'), item: id => { if (id === 'gartenschluessel') R.act('cabinet'); else { ui.toast('Das passt nicht ins Schloss.'); return false; } } });

    const krone = R.mesh('krone').material, krone2 = R.mesh('krone2').material, busch = R.mesh('busch_laub').material, C = [[0, 0], [0x4a8a30, 0x6fa83c], [0x245a1c, 0x356e1e], [0xc85a10, 0xd88a18]];
    let season = null, turning = false, wheel = 0; const shownYear = new Set([2]); const look = { tint: new THREE.Vector3(1, 1, 1), sat: 1, cloud: .5, stars: 1 }, tv = new THREE.Vector3(); const see = (on, ...n) => n.forEach(k => { $(k).visible = !!on; });
    const dress = s => {
      const k = season, p = s.p14; see(k === 0, 'schnee', 'eis', 'ivy_dead'); see(k !== 0, 'ivy_green', 'krone', 'krone2', 'gras', 'busch_laub'); see(k === 1, 'bluetenbaum'); see(k === 3, 'falllaub', 'pods_ripe'); see(k === 1 || k === 2, 'pods_green'); if (k === 1) see(false, 'krone');
      if (k) { krone.color.setHex(C[k][0]); krone2.color.setHex(C[k][1]); busch.color.setHex(C[k][0]); } drift.forEach((d, i) => { d.visible = i === k; }); stars.visible = k === 0; wp.visible = true;
      for (let i = 0; i < 9; i++) $(`lily_${i}`).visible = k !== 0; for (let i = 0; i < 8; i++) { const on = k === 2 && !s.items.includes(`blume${i}`); $(`flower_${i}`).visible = on; $(`bud_${i}`).visible = !on; }
      see(p.bed === 'gesät', 'sprout'); see(p.bed === 'ranke' || p.bed === 'reif', 'vine_green'); see(p.bed === 'reif' && !s.solved.p14, 'vine_pod'); see(p.bed === 'verdorrt', 'vine_dead'); can.visible = !s.open.can;
      bloom.forEach(([b, u], i) => { const on = k === 2 && s.p15[i]; R.anim(b, 's', on ? 1 : .001, v => { b.scale.setScalar(v); b.visible = v > .01; u.visible = v < .5; }, .55); }); R.anim(pondGlow, 'i', k === 2 ? s.p15.filter(Boolean).length / 9 : 0, v => { pondGlow.intensity = v * 1.6; }, .6);
      R.shadows();
    };
    R.frame((dt, t) => {
      const L = LOOK[season ?? 2], q = Math.min(1, dt * 2.5); look.tint.lerp(tv.set(...L.tint), q); for (const n of ['sat', 'cloud', 'stars']) look[n] += (L[n] - look[n]) * q; const g = R.core.grade; g.uTint.value.setRGB(look.tint.x, look.tint.y, look.tint.z); g.uSat.value = look.sat; sky.material.uniforms.c.value = look.cloud; sky.material.uniforms.s.value = look.stars;
      const f = 1 + Math.sin(t * 6.7) * .04 + Math.sin(t * 11.3) * .03; R.lm.set(1.05, 1.5 * f, 0); l1.intensity = l2.intensity = 2 * f; l3.intensity = 3.4 * f; for (const s of lit) s.material.opacity = s.userData.o * (.9 + .1 * Math.sin(t * 2.3 + s.position.x));
    });
    const thorns = ['thorns_l', 'thorns_r'].map($), breathe = new THREE.Vector3(); R.frame((dt, t) => { if (!R.state().open[4]) thorns.forEach((g, i) => { const k = 1 + Math.sin(t * 1.1 + i) * .012; g.scale.set(k, k, 1); }); });
    return s => {
      const n = s.p14.season; if (season === null || R.core.instant) { season = n; wheel = n; $('season_wheel').rotation.z = -n * Math.PI / 2; look.tint.set(...LOOK[n].tint); Object.assign(look, { sat: LOOK[n].sat, cloud: LOOK[n].cloud, stars: LOOK[n].stars }); dress(s); }
      else if (n !== season && !turning) { turning = true; const from = wheel; wheel += 1; let done = false; if (!shownYear.has(n)) { shownYear.add(n); R.glance([2.9, 1.75, 2.35], [-1.6, 6.6, .9], { hold: 2.6, fov: 64, blend: .7 }); } R.tween(moon, 'year', 2.2, k => { $('season_wheel').rotation.z = -(from + k) * Math.PI / 2; R.core.grade.uFade.value = 1 - .92 * Math.exp(-(((k - .5) / .15) ** 2)); if (k >= .5 && !done) { done = true; season = n; dress(R.state()); } }, () => { turning = false; R.core.grade.uFade.value = 1; }); }
      else if (!turning) dress(s);
      const o = s.open.cabinet; R.anim($('cab_l'), 'o', o ? 1 : 0, v => { $('cab_l').rotation.y = -2.35 * v; $('cab_r').rotation.y = 2.35 * v; shelfLight.intensity = .9 * v; }, 1.4);
      R.anim(thorns[0], 'v', s.open[4] ? 1 : 0, v => { thorns.forEach((g, i) => { if (v > 0) g.scale.set(1 - v * .93, 1 - v * .55, 1); g.position.y = -v * .9; g.visible = v < .995; }); }, 4.2);
    };
  },
};
