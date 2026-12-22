// Schnelle Bildschirmfotos: node tests/shots.mjs <raum> "x,y,gier,neigung" oder "@station" ... ; Aktionen mit "!name:json"
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
const [room, ...views] = process.argv.slice(2); await mkdir('tests/shots', { recursive: true });
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
const p = await b.newPage({ viewport: { width: 1280, height: 760 } }); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/404/.test(m.text()) && errs.push(m.text()));
await p.goto('http://localhost:8321/');
await p.evaluate(async r => { const g = arcanum; g.noSave = true; const { newState } = await import('/src/puzzles/world.js'); const s = newState(1); s.room = r; for (let i = 1; i < r; i++) s.open[i] = true; g.saved = () => ({ world: s, notes: '' }); g.ui.roomTitle = () => {}; await g.start(false); }, +room);
let i = 0; for (const v of views) {
  if (v.startsWith('!')) { const [n, j] = v.slice(1).split(/:(.*)/s); await p.evaluate(([n, j]) => { if (n === 'js') return eval(j); arcanum.act(n, j ? JSON.parse(j) : {}); }, [n, j]); await p.waitForTimeout(300); continue; }
  if (v.startsWith('@')) await p.evaluate(n => arcanum.player.enter(n), v.slice(1)); else await p.evaluate(a => arcanum.player.place(a), v.split(',').map(Number));
  await p.waitForTimeout(v.startsWith('@') ? 1500 : 500); await p.screenshot({ path: `tests/shots/r${room}_${i++}.jpg`, type: 'jpeg', quality: 85 });
}
console.log('fps', await p.evaluate(() => Math.round(arcanum.core.fps)), errs.length ? errs : 'keine Fehler'); await b.close();
