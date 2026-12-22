export function readStore(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } }
export function writeStore(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } }
export function formatTime(ms) { const s = Number.isFinite(ms) ? Math.max(0, Math.floor(ms / 1000)) : 0, h = Math.floor(s / 3600), p = n => String(n).padStart(2, '0'); return `${h ? h + ':' : ''}${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`; }
export function createActiveClock(base = 0, now = () => performance.now()) {
  let elapsed = Number.isFinite(base) ? Math.max(0, base) : 0, since = null;
  return { resume() { since ??= now(); }, pause() { if (since !== null) { elapsed += now() - since; since = null; } }, elapsed() { return elapsed + (since === null ? 0 : now() - since); } };
}
