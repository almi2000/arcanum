// Oberfläche: HUD, Lesen, Notizbuch, Inventar, Hinweise, Menüs
import { svg, STROKES } from '../content/glyphs.js';
import { DOCS, HINTS, ENDINGS } from '../content/docs.js';
import { PICS } from '../content/pics.js';
import { PUZZLES, ROOMS, ITEMS, WORDS, LEXICON_ORDER } from '../puzzles/data.js';
import { formatTime } from './save.js';
const $ = s => document.querySelector(s), el = (tag, cls, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
export const glyphText = (t, size = 34) => t.replace(/\{g:(\w+)\}/g, (_, g) => svg(g, size));
const ROM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'], badge = id => { const m = /^(?:blume|glas)(\d)$/.exec(id); return m ? `<i>${ROM[m[1]]}</i>` : ''; };
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function createUI(game) {
  const ui = { open: null }, layer = $('#layer'); let toastT, roomT, onClose = null, lastHint = null, overSlot = null;
  // --- Fenster
  ui.show = (kind, html, { wide = false, close = true, cb } = {}) => {
    layer.innerHTML = ''; const p = el('section', `panel ${kind} ${wide ? 'wide' : ''}`, html); p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true');
    if (close) { const x = el('button', 'close', '<span aria-hidden="true">×</span>'); x.setAttribute('aria-label', 'Schließen'); x.onclick = () => ui.close(); p.prepend(x); }
    layer.append(p); layer.classList.add('on'); ui.open = kind; ui.closable = close; onClose = cb; overSlot = null; game.setActive(false); (p.querySelector('[autofocus]') ?? p.querySelector('button'))?.focus({ preventScroll: true }); return p;
  };
  ui.close = () => { if (!ui.open) return; layer.classList.remove('on'); layer.innerHTML = ''; ui.open = null; overSlot = null; const cb = onClose; onClose = null; game.setActive(true); cb?.(); };
  layer.addEventListener('pointerdown', e => {
    if (e.target !== layer || !ui.closable) return; const s = overSlot && document.elementsFromPoint(e.clientX, e.clientY).find(x => x.matches?.('#inventory .slot'));
    if (s) overSlot(s.dataset.item); else ui.close();
  });

  // --- HUD
  ui.toast = (text, ms = 4200) => { const t = $('#toast'); t.innerHTML = text; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); };
  ui.hush = () => { clearTimeout(toastT); $('#toast').classList.remove('on'); };
  ui.roomTitle = n => { const t = $('#roomname'); t.innerHTML = `<b>${ROOMS[n]}</b>`; t.classList.add('on'); clearTimeout(roomT); roomT = setTimeout(() => t.classList.remove('on'), 5200); };
  let labelText = null; ui.label = (text, pos) => { const l = $('#label'); if (text !== labelText) { labelText = text; l.textContent = text ?? ''; l.classList.toggle('on', !!text); } if (pos && text) l.style.transform = `translate(${Math.min(innerWidth - l.offsetWidth - 12, pos.x + 18)}px, ${pos.y > innerHeight - 150 && $('#toast').classList.contains('on') ? pos.y - 46 : Math.min(innerHeight - 50, pos.y + 14)}px)`; };
  ui.focus = on => { document.body.classList.toggle('focused', on); };
  ui.solved = name => { const s = $('#solved'); s.innerHTML = `<span>${name}</span>`; s.classList.remove('on'); void s.offsetWidth; s.classList.add('on'); clearTimeout(ui.solvedT); ui.solvedT = setTimeout(() => s.classList.remove('on'), 3700); };
  ui.inventory = (items, selected) => {
    const bar = $('#inventory'); bar.innerHTML = '';
    for (const id of items) { const b = el('button', 'slot' + (id === selected ? ' sel' : ''), `<img alt="" src="${game.itemIcon(id)}">${badge(id)}`); b.title = ITEMS[id]; b.setAttribute('aria-label', ITEMS[id] + (id === selected ? ', ausgewählt' : '')); b.dataset.item = id; b.onclick = () => game.pickItem(id); bar.append(b); }
    bar.classList.toggle('empty', !items.length); bar.classList.toggle('many', items.length > 7);
  };
  ui.item = id => {
    const others = game.world.state.items.filter(i => i !== id);
    const p = ui.show('item', `<h2>${ITEMS[id]}</h2><div class="stage"></div><p class="small">Ziehen, um zu drehen</p><div class="row">${others.length ? '<button class="btn" data-c>Kombinieren mit …</button>' : ''}<button class="btn primary" data-u>In die Hand nehmen</button></div><div class="combine"></div>`, { cb: () => game.itemView.close() });
    const join = o => { if (o === id) return; ui.close(); game.act('combine', { a: id, b: o }); }; overSlot = o => { ui.close(); if (o !== id) ui.item(o); };
    game.itemView.open(id, p.querySelector('.stage'));
    p.querySelector('[data-u]').onclick = () => { game.select(id); ui.close(); };
    p.querySelector('[data-c]')?.addEventListener('click', () => { overSlot = join; const c = p.querySelector('.combine'); c.innerHTML = ''; for (const o of others) { const b = el('button', 'slot', `<img alt="" src="${game.itemIcon(o)}">${badge(o)}`); b.title = ITEMS[o]; b.setAttribute('aria-label', ITEMS[o]); b.onclick = () => join(o); c.append(b); } });
  };

  // --- Lesen
  const docHtml = id => { const d = DOCS[id]; return `<div class="doc ${d.style}"><h2>${d.title}</h2>${d.pic ? `<div class="picture">${PICS[d.pic]}</div>` : ''}<div class="body">${glyphText(d.body, d.style === 'plate' ? 54 : d.style === 'glyphs' ? 58 : 30)}</div></div>`; };
  ui.doc = (id, cb) => { ui.show('reader', docHtml(id), { cb }); game.audio.play('paper'); };

  // --- Notizbuch
  ui.notebook = (tab = 'docs') => {
    const s = game.world.state, p = ui.show('notebook', `<nav role="tablist">${[['docs', 'Gelesen'], ['notes', 'Notizen'], ['sketches', 'Skizzen'], ['glyphs', 'Zeichen'], ['tower', 'Turm']].map(([k, n]) => `<button role="tab" aria-selected="${k === tab}" data-t="${k}">${n}</button>`).join('')}</nav><div class="page"></div>`, { wide: true });
    p.querySelectorAll('[data-t]').forEach(b => { b.onclick = () => ui.notebook(b.dataset.t); }); const page = p.querySelector('.page');
    if (tab === 'docs') { if (!s.docs.length) page.innerHTML = '<p class="empty">Noch nichts gelesen. Alles, was du liest, landet hier.</p>'; else { page.classList.add('split'); const list = el('div', 'list'), view = el('div', 'view'); page.append(list, view); const open = id => { view.innerHTML = docHtml(id); list.querySelectorAll('button').forEach(b => b.setAttribute('aria-current', b.dataset.d === id)); view.scrollTop = 0; }; for (const id of [...s.docs].reverse()) { if (!DOCS[id]) continue; const b = el('button', '', DOCS[id].title); b.dataset.d = id; b.onclick = () => open(id); list.append(b); } open(s.docs.filter(d => DOCS[d]).at(-1)); } }
    if (tab === 'notes') { page.innerHTML = `<label class="sr" for="notes">Eigene Notizen</label><textarea id="notes" placeholder="Reihenfolgen, Zahlen, Verdächtiges …" spellcheck="false">${esc(game.notes)}</textarea>`; const t = page.querySelector('textarea'); t.oninput = () => { game.notes = t.value; game.saveSoon(); }; t.focus(); }
    if (tab === 'sketches') { page.innerHTML = `<div class="tools"><button class="btn primary" data-s>Aktuelle Ansicht skizzieren</button><span class="small">Taste F. Es passen zwölf Skizzen hinein.</span></div><div class="grid"></div>`; page.querySelector('[data-s]').onclick = () => { ui.close(); game.sketch(); }; const g = page.querySelector('.grid'); if (!game.sketches.length) g.innerHTML = '<p class="empty">Noch keine Skizzen.</p>'; game.sketches.forEach((k, i) => { const f = el('figure', '', `<img src="${k.img}" alt="Skizze aus: ${k.room}"><figcaption>${k.room}<button aria-label="Skizze löschen">Löschen</button></figcaption>`); f.querySelector('img').onclick = () => { const z = ui.show('zoom', `<img src="${k.img}" alt="Skizze aus: ${k.room}">`, { wide: true, cb: () => ui.notebook('sketches') }); z.querySelector('img').onclick = () => ui.close(); }; f.querySelector('button').onclick = () => { game.sketches.splice(i, 1); game.saveSketches(); ui.notebook('sketches'); }; g.append(f); }); }
    if (tab === 'glyphs') { const known = [0, 1, 2].filter(r => s.open[`lex${r}`]).flatMap(r => LEXICON_ORDER.slice(r * 4, r * 4 + 4)); page.innerHTML = known.length ? `<div class="glyphs">${known.map(g => `<div>${svg(g, 64)}<span>${WORDS[g]}</span></div>`).join('')}</div>` : '<p class="empty">Du kannst die Schrift des Turms noch nicht lesen.</p>'; }
    if (tab === 'tower') { const far = s.far ?? s.room; page.innerHTML = `<ol class="tower">${[5, 4, 3, 2, 1].map(r => `<li${r === s.room ? ' class="here"' : ''}><span>${r <= far ? ROOMS[r] : 'Noch verschlossen'}</span>${r === s.room ? '<em>Hier bist du</em>' : r <= far ? `<button class="btn" data-go="${r}">Hingehen</button>` : ''}</li>`).join('')}</ol>`; page.querySelectorAll('[data-go]').forEach(b => { b.onclick = () => { ui.close(); game.act('go', { room: +b.dataset.go }); }; }); }
  };

  // --- Hinweise
  ui.hints = () => {
    const list = game.availableHints(), p = ui.show('hints', `<h2>Hinweise</h2>${list.length ? '<p class="small">Hinweise reifen mit der Zeit. Jeder genutzte steht am Ende in deiner Wertung.</p>' : '<p>Hier gibt es gerade nichts, wobei ein Hinweis helfen würde. Sieh dich um.</p>'}<div class="hintlist"></div>`), box = p.querySelector('.hintlist');
    for (const { id, level, wait } of list) {
      const d = el('details', '', `<summary>${PUZZLES[id].name}<i>${ROOMS[PUZZLES[id].room]}</i></summary>`); if (list.length === 1 || lastHint === id) d.open = true; d.addEventListener('toggle', () => { if (d.open) lastHint = id; else if (lastHint === id) lastHint = null; });
      HINTS[id].slice(0, level).forEach((h, i) => d.append(el('p', 'hint', `<b>${['Erster Hinweis', 'Zweiter Hinweis', 'Lösung'][i]}</b> ${glyphText(game.hintText(id, h))}`)));
      if (level < 3) { const b = el('button', 'btn' + (level === 2 ? ' danger' : ''), ''); const upd = () => { const w = game.hintWait(id); b.disabled = w > 0; b.textContent = w > 0 ? `${['Erster Hinweis', 'Zweiter Hinweis', 'Lösung'][level]} in ${formatTime(w)}` : ['Ersten Hinweis zeigen', 'Zweiten Hinweis zeigen', 'Lösung verraten'][level]; }; upd(); const t = setInterval(() => b.isConnected ? upd() : clearInterval(t), 1000); b.onclick = () => { game.takeHint(id); lastHint = id; ui.hints(); }; d.append(b); }
      d.dataset.p = id; box.append(d);
    }
  };

  // --- Menüs
  const settingsHtml = () => { const o = game.options; return `<div class="settings">
    <label>Lautstärke<input type="range" min="0" max="1" step=".05" value="${o.volume}" data-o="volume"></label><label>Musik<input type="range" min="0" max="1" step=".05" value="${o.music}" data-o="music"></label>
    <label>Helligkeit<input type="range" min=".6" max="1.8" step=".05" value="${o.bright}" data-o="bright"></label><label>Empfindlichkeit<input type="range" min=".4" max="2" step=".1" value="${o.sens}" data-o="sens"></label>
    <label>Grafik<select data-o="quality">${[['high', 'Hoch'], ['mid', 'Mittel'], ['low', 'Niedrig']].map(([k, n]) => `<option value="${k}" ${o.quality === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    ${game.player.touch ? '' : `<label class="check"><input type="checkbox" data-o="lock" ${o.lock ? 'checked' : ''}>Maus einfangen (umsehen ohne gedrückte Taste)</label>`}<label class="check"><input type="checkbox" data-o="bob" ${o.bob ? 'checked' : ''}>Leichtes Wippen beim Gehen</label></div>`; };
  const bindSettings = p => p.querySelectorAll('[data-o]').forEach(i => { i.oninput = () => { game.setOption(i.dataset.o, i.type === 'checkbox' ? i.checked : i.type === 'range' ? +i.value : i.value); }; });
  ui.menu = () => { const p = ui.show('menu', `<h2>Pause</h2><p class="small">${formatTime(game.clock.elapsed())} im Turm. Der Stand wird automatisch gespeichert.</p><button class="btn primary" data-r autofocus>Weiterspielen</button><button class="btn" data-h>Steuerung</button>${settingsHtml()}<button class="btn" data-t>Zum Titel</button>`); bindSettings(p); p.querySelector('[data-r]').onclick = ui.close; p.querySelector('[data-h]').onclick = () => ui.help(ui.menu); p.querySelector('[data-t]').onclick = () => location.reload(); };
  ui.settings = () => { const p = ui.show('menu', `<h2>Einstellungen</h2>${settingsHtml()}`); bindSettings(p); };
  ui.help = back => ui.show('help', `<h2>Steuerung</h2><dl>${(game.player.touch ? [['Linker Stick', 'gehen'], ['Wischen', 'umsehen'], ['Boden antippen', 'dorthin gehen'], ['Gegenstand antippen', 'benutzen oder nah herangehen'], ['In der Nahansicht ziehen', 'drehen und schieben']] : [['W A S D', 'gehen, mit Umschalt schneller'], ['Maus ziehen', 'umsehen'], ['Klick auf den Boden', 'dorthin gehen'], ['Klick auf etwas', 'hingehen und benutzen'], ['Rechtsklick, S oder Esc', 'Nahansicht verlassen'], ['N', 'Notizbuch'], ['F', 'Ansicht skizzieren'], ['H', 'Hinweise']]).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><p class="small">Wähle einen Gegenstand im Inventar aus und klicke auf die Stelle, an der du ihn benutzen willst. Ein zweiter Klick auf den Gegenstand zeigt ihn groß, dort kannst du ihn auch mit anderen kombinieren. In Räume, in denen du schon warst, bringt dich das Notizbuch unter „Turm“.</p>`, { cb: back });
  ui.ending = (id, stats) => { const e = ENDINGS[id]; ui.show('ending', `<p class="kicker">Ende ${id === 'open' ? 'eins' : 'zwei'} von zwei</p><h2>${e.title}</h2><p class="story">${e.text}</p><dl><dt>Zeit im Turm</dt><dd>${formatTime(stats.time)}</dd><dt>Hinweise</dt><dd>${stats.hints}</dd><dt>Davon Lösungen</dt><dd>${stats.solutions}</dd></dl><div class="row"><button class="btn" data-o>Anders entscheiden</button><button class="btn primary" data-t>Zum Titel</button></div>`, { close: false }); $('.ending [data-o]').onclick = () => { ui.close(); game.undoEnding(); }; $('.ending [data-t]').onclick = () => location.reload(); };
  ui.choice = () => { const p = ui.show('choice', docHtml('echo') + `<div class="row"><button class="btn" data-e="close">Das Tor geschlossen lassen</button><button class="btn" data-e="open">Das Tor öffnen</button></div>`); p.querySelectorAll('[data-e]').forEach(b => { b.onclick = () => { ui.close(); game.act('choose', { ending: b.dataset.e }); }; }); };
  ui.pick = (title, glyphs, fn) => { const p = ui.show('menu pick', `<h2>${title}</h2><div class="pickgrid">${glyphs.map(g => `<button data-g="${g}" aria-label="${WORDS[g]}">${svg(g, 58)}<span>${WORDS[g]}</span></button>`).join('')}</div>`); p.querySelectorAll('[data-g]').forEach(b => { b.onclick = () => { ui.close(); fn(b.dataset.g); }; }); };
  ui.confirm = (text, yes, fn) => { const p = ui.show('menu', `<h2>${text}</h2><div class="row"><button class="btn" data-n>Abbrechen</button><button class="btn primary" data-y>${yes}</button></div>`); p.querySelector('[data-n]').onclick = ui.close; p.querySelector('[data-y]').onclick = () => { ui.close(); fn(); }; };
  ui.loading = (on, f = 0) => { $('#loading').classList.toggle('on', on); $('#loading i').style.transform = `scaleX(${Math.min(1, f)})`; };
  ui.STROKES = STROKES;
  return ui;
}
