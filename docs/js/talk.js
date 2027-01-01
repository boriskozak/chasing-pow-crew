// Smack talk in the race: one button, four lines, one tap. The line pops up over that rider on every other phone.
// Only a number travels, never the words, so nothing can be written into somebody else's screen.
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
// number: the line. Add new ones at the end of a list's range with a new number, never reuse one: phones on an older page would say something else
export const LINES = {
  0: 'I’ve seen the footage', 1: 'Tell my lawyer I said hi', 2: 'You dropped something back there', 3: 'We agreed not to discuss it', 4: 'I still have the receipts', 5: 'Not what you told the cops', 6: 'I kept the voicemail', 7: 'Act natural',
  10: 'The rental is in your name', 11: 'I signed the waiver as you', 12: 'Loser explains the minibar', 13: 'Say something nice about me', 14: 'You were asleep for the vote',
  20: 'I’ll start a tab in your name', 21: 'I’ll tell them you tried', 22: 'Text me when you get there', 23: 'I’m going to need an alibi', 24: 'I’ll say I rode alone',
  30: 'I’m behind you on purpose', 31: 'Keep going. It gets worse', 32: 'I’m just here as a witness', 33: 'Enjoy it. I know a guy', 34: 'Somebody waxed your brakes',
  40: 'That was a warning', 41: 'That’s for the bachelor party', 42: 'There was a rock in that one', 43: 'Nobody can prove that was me',
  50: 'Don’t move. I’m filming', 51: 'I already told ski patrol', 52: 'I was never here', 53: 'Dibs on the passport',
  60: 'I meant to do that', 61: 'Keep moving. Tell no one',
  70: 'I want that in writing', 71: 'Delete the footage', 72: 'We say it was close', 73: 'Same story for everyone'
};
const list = (a, b) => Object.keys(LINES).map(Number).filter(i => i >= a && i < b), POOL = { any: list(0, 10), gate: list(10, 20), ahead: list(20, 30), behind: list(30, 40), hit: list(40, 50), fell: list(50, 60), down: list(60, 70), done: list(70, 80) };
const GAP = 1500, SHOW = 2600, FAR = 260, now = () => performance.now();
// o: { game(), room(), mode(), race(), me(), colour(name), feed(name, text, seconds), snd }
export class Talk {
  constructor(o) { this.o = o; this.bag = {}; this.said = new Map(); this.up = new Map(); this.was = new Map(); this.at = {}; this.last = -1e9;
    const r = this.ride = document.getElementById('ride'), b = this.btn = el('button'), s = this.strip = el('div'), m = this.mine = el('div'); b.id = 'smack'; b.setAttribute('aria-label', 'Talk smack'); b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4.500 4.500h15a1.500 1.500 0 0 1 1.500 1.500v9a1.500 1.500 0 0 1-1.500 1.500H11L6.500 20.500v-4h-2A1.500 1.500 0 0 1 3 15V6a1.500 1.500 0 0 1 1.500-1.500zM8 9h8M8 12.500h5"/></svg>'; s.id = 'lines'; m.id = 'mine'; s.hidden = b.hidden = true; r.append(b, s, m);
    // straight on touch, like the steering pads: a second finger gets no click while the first one holds a side
    const on = (e, f) => { e.addEventListener('pointerdown', x => { x.preventDefault(); f(x); }); e.addEventListener('click', x => { if (!x.detail) f(x); }); }; on(b, () => this.open(s.hidden)); on(s, e => { const q = e.target.closest('button'); if (q) this.send(+q.dataset.i); });
    addEventListener('keydown', e => { if (!o.mode() || b.hidden || e.repeat) return; if (e.key === 't') this.open(s.hidden); else if (!s.hidden && e.key > '0' && e.key < '5') { const q = s.children[e.key - 1]; q && this.send(+q.dataset.i); } }); setInterval(() => this.look(), 250); }
  // is anybody here to hear it
  look() { const { o } = this, g = o.game(), R = o.room(), m = o.mode(), on = !!(m && R && g && (R.here().length > 1)); this.btn.hidden = !on; const fin = !document.getElementById('done').hidden; this.ride.classList.toggle('fin', fin); if (!on || now() - this.opened > 6000) this.open(false); if (!on) { for (const k of [...this.up.keys()]) this.pop(k); this.was.clear(); this.mine.className = ''; } }
  // what just happened decides half of the lines
  mood() { const g = this.o.game(), t = now(); if (g.ph === 'done') return 'done'; if (g.ph !== 'run') return 'gate'; const R = this.o.room(); if (R.threw && R.threw > (this.at.hit || 0) + 50) this.at.hit = R.threw; const q = ['hit', 'fell', 'down'].filter(k => t - (this.at[k] || -1e9) < 7000).sort((a, b) => this.at[b] - this.at[a])[0]; if (q) return q; const L = (g.near || []).filter(p => !p.ghost), before = L.filter(p => (p.s || 0) > g.me.s).length; return !before ? 'ahead' : before === L.length || Math.random() < .5 ? 'behind' : 'ahead'; }
  draw(k) { let b = this.bag[k]; if (!b || !b.length) b = this.bag[k] = [...POOL[k]].sort(() => Math.random() - .5); return b.pop(); }
  pick() { const k = this.mood(), n = Math.min(k === 'down' ? 2 : 3, POOL[k].length), L = []; for (let i = 0; i < n * 3 && L.length < n; i++) { const q = this.draw(k); if (!L.includes(q)) L.push(q); } while (L.length < 4) { const q = this.draw('any'); if (!L.includes(q)) L.push(q); } return L; }
  open(v) { const s = this.strip; if (!v) { s.hidden = true; return; } s.textContent = ''; for (const i of this.pick()) { const b = el('button', '', LINES[i]); b.dataset.i = i; s.append(b); } s.hidden = false; this.opened = now(); }
  send(i) { const R = this.o.room(), t = now(); if (!LINES[i] || !R || t - this.last < GAP) return false; this.last = t; const id = Math.random().toString(36).slice(2, 10).padEnd(8, '0'), f = () => R.say({ k: 'tn', i, id }); f(); setTimeout(f, 280); // twice: nothing here promises delivery, and doubles are dropped
    this.open(false); const m = this.mine; m.textContent = LINES[i]; m.className = 'on'; clearTimeout(this.mt); this.mt = setTimeout(() => m.className = '', 1500); this.o.snd.play('smack'); return true; }
  // from another phone
  got(p, m) { const { o } = this, x = Number.isInteger(m.i) && Object.hasOwn(LINES, m.i) ? LINES[m.i] : null; if (!x || typeof m.id !== 'string' || m.id.length > 12) return; const q = this.said.get(p.id) || { ids: [], t: -1e9 }; this.said.set(p.id, q); if (q.ids.includes(m.id)) return; q.ids.push(m.id); if (q.ids.length > 20) q.ids.shift(); const t = now(); if (t - q.t < GAP * .6) return; q.t = t;
    const g = o.game(); if (!o.mode() || !g || !p.who) return; const near = (g.near || []).some(r => r.id === p.id); if (!near && !(o.mode() === 'race' && p.gate === o.race())) return; this.count = (this.count || 0) + 1; o.snd.play('smack'); if (!near || !this.spot(p.id)) return this.line(p.who, x); this.pop(p.id); const e = el('div', 'tb', x); e.style.setProperty('--c', o.colour(p.who)); document.getElementById('labels').append(e); this.up.set(p.id, { e, t, x, who: p.who, w: e.offsetWidth / 2, h: e.offsetHeight }); this.tick(0); }
  line(who, x) { this.o.feed(who, x, 3.2); document.getElementById('feed').lastChild.classList.add('tt'); }
  pop(k) { const u = this.up.get(k); if (u) { u.e.remove(); this.up.delete(k); } }
  spot(id) { const g = this.o.game(), r = (g.near || []).find(r => r.id === id), p = r && g.w.screen(r.x, g.w.ground.at(r.x, r.z) + (r.r || 0) + 2.5, r.z, false); return p && p.d < FAR && p.x > 0 && p.x < g.w.cw && p.y > 90 && p.y < g.w.ch * .8 ? p : null; }
  // every picture: keep the bubbles over their riders, clear of the edges and of each other
  tick() { const g = this.o.game(), t = now(), m = g && g.me; if (!m) return; if (m.down > 0) this.at.down = t; for (const r of g.near || []) { if (r.ghost) continue; const w = this.was.get(r.id) || { f: -1e9 }; this.was.set(r.id, w); if (r.speed > 10) w.f = t; else if (r.speed < 3 && t - w.f < 1700 && (r.s || 0) < g.c.end - 30) { this.at.fell = t; w.f = -1e9; } }
    if (!this.up.size) return; const W = g.w.cw, done = []; for (const [k, u] of this.up) { if (t - u.t > SHOW || !u.e.isConnected) { this.pop(k); continue; } const p = this.spot(k); if (!p) { if (t - u.t < 1300) this.line(u.who, u.x); this.pop(k); continue; } const x = Math.max(u.w + 8, Math.min(W - u.w - 8, p.x)); let y = Math.max(u.h + 128, p.y - 32); for (const d of done) if (Math.abs(d.x - x) < d.w + u.w && Math.abs(d.y - y) < u.h + 6) y = d.y - u.h - 8; done.push({ x, y, w: u.w }); u.e.style.transform = `translate(${(x - u.w).toFixed(1)}px, ${(y - u.h).toFixed(1)}px)`; u.e.style.setProperty('--t', Math.max(14, Math.min(u.w * 2 - 14, p.x - x + u.w)).toFixed(0) + 'px'); } }
}
