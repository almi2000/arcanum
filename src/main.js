import { createGame } from './engine/game.js';
import r1 from './rooms/r1.js';
import r2 from './rooms/r2.js';
import r3 from './rooms/r3.js';
import r4 from './rooms/r4.js';
import r5 from './rooms/r5.js';
const actions = document.querySelector('#title .actions'), canvas = document.querySelector('#view'), q = new URLSearchParams(location.search), local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
let game; try { game = createGame(canvas, { 1: r1, 2: r2, 3: r3, 4: r4, 5: r5 }); } catch (e) { actions.innerHTML = '<p>Dein Browser kann hier keine 3D-Grafik (WebGL 2) anzeigen. Schalte in den Browser-Einstellungen die Hardwarebeschleunigung ein oder nimm einen anderen Browser.</p>'; throw e; }
 if (local) { window.arcanum = game; game.fastHints = q.has('tipps'); }
const saved = game.saved();
const btn = (text, cls, fn) => { const b = document.createElement('button'); b.className = 'btn ' + cls; b.textContent = text; b.onclick = fn; actions.append(b); return b; };
const run = async fresh => { try { await game.start(fresh); if (fresh) { game.world.act('read', { id: 'brief' }); game.ui.doc('brief', () => game.ui.toast(game.player.touch ? 'Wischen: umsehen. Tippen: hingehen und benutzen.' : 'Maus ziehen: umsehen. Klicken: hingehen und benutzen.', 9000)); } } catch (e) { console.error(e); document.querySelector('#loading p').textContent = 'Der Turm lässt sich nicht laden. Bitte lade die Seite neu.'; } };
if (saved?.world) { btn('Weiterspielen', 'primary', () => run(false)); btn('Neu beginnen', '', () => game.ui.confirm('Den alten Spielstand überschreiben?', 'Neu beginnen', () => run(true))); } else btn('Den Turm betreten', 'primary', () => run(true));
btn('Einstellungen', '', () => game.ui.settings());
