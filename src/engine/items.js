// Ergänzt die Inventarmodelle um Gravuren und Varianten
import * as THREE from 'three';
import { glyphTexture, decal } from './materials.js';
import { EMBLEMS } from '../puzzles/data.js';
export function decorateItems(m) {
  for (const e of EMBLEMS) { const o = m.siegel.clone(); decal(o, .16, .16, glyphTexture(e, { width: 6 }), { z: .0195 }); decal(o, .16, .16, glyphTexture(e, { width: 6 }), { z: .0195 }).rotation.y = Math.PI; o.children.at(-1).position.z = -.0195; m[`siegel_${e}`] = o; }
  m.kanne_leer = m.kanne_voll = m.kanne; return m;
}
