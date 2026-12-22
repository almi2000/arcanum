// Lädt die CC0-Rohdaten von Poly Haven nach .cache/polyhaven (nicht im Repo).
import { mkdir, writeFile, stat } from 'node:fs/promises';
import path from 'node:path';
const root = path.resolve('.cache/polyhaven');
export const models = {
  '1k': ['wooden_barrels_01','wooden_bucket_01','gothic_statue','large_iron_gate','wooden_lantern_01','Lantern_01','boulder_01',
    'brass_pot_01','brass_pot_02','brass_pan_01','WoodenTable_01','wooden_stool_01','wicker_basket_01','wooden_crate_01','brass_goblets','jug_01','wine_bottles_01','ceramic_vase_01','ceramic_vase_03','antique_ceramic_vase_01','wooden_candlestick','brass_candleholders','wooden_bookshelf_worn','wooden_display_shelves_01','barrel_stove','vintage_oil_lamp',
    'decorative_book_set_01','book_encyclopedia_set_01','Chandelier_01','GothicCabinet_01','gothic_coffee_table','ornate_mirror_01','chess_set','horse_statue_01','lion_head','fancy_picture_frame_01','fancy_picture_frame_02','wooden_ladder',
    'potted_plant_01','potted_plant_02','potted_plant_04','fern_02','moss_01','calathea_orbifolia_01','anthurium_botany_01','pachira_aquatica_01','planter_pot_clay','watering_can_metal_01','rock_moss_set_01','concrete_cat_statue','painted_wooden_bench','moon_rock_01','moon_rock_03','ornate_medieval_dagger'],
  '2k': ['chemistry_set','treasure_chest','marble_bust_01','ArmChair_01','large_castle_door'],
};
export const textures = ['castle_wall_slates','castle_brick_01','medieval_blocks_02','castle_brick_07','mossy_stone_wall','monastery_stone_floor','stone_floor','patterned_slate_tiles','marble_01','marble_mosaic_tiles','dark_wood','old_wood_floor','medieval_wood','wood_floor_worn','worn_plaster_wall','plastered_stone_wall','rusty_metal_02','excavated_soil_wall','brown_leather','velour_velvet','rock_pitted_mossy','slate_floor_02','stone_wall','grassy_cobblestone','grey_plaster_03','rough_plaster_03','clay_plaster'];
export const hdris = ['dikhololo_night','kloppenheim_02'];

const api = id => fetch(`https://api.polyhaven.com/files/${id}`).then(r => { if (!r.ok) throw Error(`${id}: ${r.status}`); return r.json(); });
const jobs = [];
const add = (dest, f) => jobs.push({ dest: path.join(root, dest), url: f.url, size: f.size });
await Promise.all([
  ...Object.entries(models).flatMap(([res, ids]) => ids.map(async id => {
    const g = (await api(id)).gltf[res].gltf;
    add(`models/${id}/${id}.gltf`, g);
    for (const [name, f] of Object.entries(g.include)) add(`models/${id}/${name}`, f);
  })),
  ...textures.map(async id => { const f = await api(id); for (const [k, n] of [['Diffuse','diff'],['nor_gl','nor'],['arm','arm']]) if (f[k]) add(`textures/${id}/${n}.jpg`, f[k]['2k'].jpg); else console.log('fehlt', id, k); }),
  ...hdris.map(async id => add(`hdris/${id}.hdr`, (await api(id)).hdri['2k'].hdr)),
].map(p => p.catch?.(e => console.log('FEHLER', e.message)) ?? p));
const total = jobs.reduce((s, j) => s + j.size, 0);
console.log(`${jobs.length} Dateien, ${(total / 1e6).toFixed(0)} MB`);
if (total > 600e6) throw Error('Mehr als die vereinbarten 600 MB');
let next = 0;
await Promise.all(Array.from({ length: 16 }, async () => {
  while (next < jobs.length) {
    const j = jobs[next++];
    if ((await stat(j.dest).catch(() => null))?.size === j.size) continue;
    await mkdir(path.dirname(j.dest), { recursive: true });
    const r = await fetch(j.url); if (!r.ok) { console.log('FEHLER', j.url, r.status); continue; }
    await writeFile(j.dest, Buffer.from(await r.arrayBuffer()));
  }
}));
console.log('fertig');
