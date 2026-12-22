// Komprimiert .cache/build/<raum>.glb und die Lichtkarten nach assets/rooms/. Aufruf: node tools/pack.mjs r1 [r2 ...]
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions';
import { dedup, prune, weld, meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
import { stat, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
await MeshoptEncoder.ready; await MeshoptDecoder.ready; await mkdir('assets/rooms', { recursive: true });
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
await Promise.all(process.argv.slice(2).map(async room => {
  const doc = await io.read(`.cache/build/${room}.glb`); doc.createExtension(EXTTextureWebP).setRequired(true);
  await doc.transform(dedup(), prune({ keepAttributes: true, keepLeaves: true }), weld());
  // Quantisierung verändert die Knoten der Netze. Bewegliche Teile bekommen deshalb einen eigenen Kindknoten.
  for (const n of doc.getRoot().listNodes()) if (n.getMesh() && !n.getName().startsWith('st_')) { const c = doc.createNode(n.getName() + '_netz').setMesh(n.getMesh()); n.setMesh(null).addChild(c); }
  const users = new Map(), alpha = new Set(); for (const m of doc.getRoot().listMaterials()) if (m.getAlphaMode() === 'MASK' && m.getBaseColorTexture()) alpha.add(m.getBaseColorTexture());
  for (const m of doc.getRoot().listMaterials()) for (const [t, slot] of [[m.getBaseColorTexture(), 'color'], [m.getNormalTexture(), 'normal'], [m.getMetallicRoughnessTexture(), 'arm'], [m.getOcclusionTexture(), 'arm'], [m.getEmissiveTexture(), 'color']]) if (t) users.set(t, slot);
  for (const m of doc.getRoot().listMaterials()) m.setOcclusionTexture(null); // Verdeckung steckt schon im gebackenen Licht
  await Promise.all(doc.getRoot().listTextures().map(async t => {
    const slot = users.get(t) ?? 'color', img = sharp(t.getImage()), meta = await img.metadata(), size = Math.min(meta.width, slot === 'color' ? (meta.width >= 2048 ? 1536 : 1024) : slot === 'normal' ? 1024 : 512);
    const r = img.resize(size, size, { fit: 'fill' }); t.setImage(await (alpha.has(t) ? r : r.removeAlpha()).webp({ quality: slot === 'normal' ? 84 : 78, effort: 5 }).toBuffer()).setMimeType('image/webp');
  }));
  await doc.transform(prune({ keepAttributes: true, keepLeaves: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16, quantizeTexcoord: 14, quantizeNormal: 10, quantizeGeneric: 10 }));
  await io.write(`assets/rooms/${room}.glb`, doc);
  for (const g of ['A', 'B', 'C', 'D']) if (existsSync(`.cache/build/${room}_${g}.png`)) await sharp(`.cache/build/${room}_${g}.png`).removeAlpha().webp({ quality: 88, effort: 5, smartSubsample: true }).toFile(`assets/rooms/${room}_${g}.webp`);
  const tris = doc.getRoot().listMeshes().flatMap(m => m.listPrimitives()).reduce((s, p) => s + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3, 0);
  console.log(room, ((await stat(`assets/rooms/${room}.glb`)).size / 1e6).toFixed(1), 'MB,', Math.round(tris), 'Dreiecke,', doc.getRoot().listTextures().length, 'Texturen');
}));
