// Quiet music under everything, made up on the spot like every other sound here: a few chords, a bass, some drums. No files, no one else's tune.
// scene(name) only remembers what should play. It starts once a tap has woken the sound, and always follows the sound button.
import * as snd from './sound.js';
// one key for all of it, so any place can turn into any other. each bar: the bass note, then the chord above it (MIDI numbers)
const SLOW = [[38, 57, 61, 64, 66], [35, 57, 59, 62, 66], [43, 55, 59, 62, 66], [45, 55, 59, 62, 64], [38, 57, 61, 64, 66], [42, 57, 59, 61, 64], [43, 54, 57, 59, 62], [40, 55, 57, 59, 62]];
const FAST = [[35, 54, 59, 62, 66], [35, 54, 59, 61, 66], [43, 55, 59, 62, 66], [43, 55, 57, 62, 66], [38, 54, 57, 62, 64], [38, 54, 57, 61, 66], [45, 55, 57, 61, 64], [45, 57, 59, 62, 64]];
// how fast (beats a minute), which chords, and how loud each part is
const PART = ['pad', 'keys', 'bass', 'drum', 'arp'], SCENE = {
  home: [70, SLOW, .9, .55, .35, 0, 0], truck: [84, SLOW, .7, .85, .9, .28, 0], house: [74, SLOW, 1, .9, .7, 0, 0], rooms: [74, SLOW, 1, .75, .6, .16, 0], pour: [74, SLOW, .9, .95, .75, .2, 0],
  pong: [94, SLOW, .5, .95, 1, .8, 0], morning: [84, SLOW, .9, .6, .8, .4, .5], race: [126, FAST, .75, .5, .8, .85, 1.2] };
const LEVEL = .5, AHEAD = .34, hz = m => 440 * 2 ** ((m - 69) / 12), rnd = (a, b) => a + Math.random() * (b - a);
let want = '', now = '', A = null, bus, L, pads, hats, bell, next = 0, beat = 0, bar = 0, timer = 0, live = 0, last = -1;
export const state = () => ({ want, now, live, beat, bar });
export function scene(name) { want = SCENE[name] ? name : ''; if (!timer && want) timer = setInterval(tick, 80); }
// everything hangs on the sound's own output, so the sound button and the drop while somebody talks count here too. a new sound clock gets a new set
function build(c) { A = c; now = ''; next = 0; live = 0; bell = A.createPeriodicWave(new Float32Array(4), new Float32Array([0, 1, .24, .05]), { disableNormalization: true }); bus = A.createGain(); bus.gain.value = LEVEL; const low = A.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 3400; low.Q.value = .3; bus.connect(low); low.connect(snd.bus()); L = {}; for (const p of PART) { L[p] = A.createGain(); L[p].gain.value = 0; L[p].connect(bus); }
  pads = A.createBiquadFilter(); pads.type = 'lowpass'; pads.frequency.value = 800; pads.Q.value = .4; pads.connect(L.pad); hats = A.createBiquadFilter(); hats.type = 'bandpass'; hats.frequency.value = 2900; hats.Q.value = .6; hats.connect(L.drum); }
const end = (o, n) => { live += n; const c = A; o.onended = () => { if (c === A) live -= n; }; };
function note(to, f, t, v, up, len, type = 'sine') { const g = A.createGain(), o = A.createOscillator(); type === 'bell' ? o.setPeriodicWave(bell) : o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + up); g.gain.setTargetAtTime(0, t + up, len / 4); o.connect(g); g.connect(to); o.start(t); o.stop(t + up + len); end(o, 2); }
function swell(F, t, len, v) { const g = A.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(1.1, len * .45)); g.gain.setValueAtTime(v, t + len); g.gain.linearRampToValueAtTime(0, t + len + 1.1); g.connect(pads); F.forEach((f, i) => { const o = A.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = rnd(-5, 5); o.connect(g); o.start(t); o.stop(t + len + 1.15); end(o, i ? 1 : 2); }); }
function hiss(t, v, len) { const s = A.createBufferSource(), g = A.createGain(); s.buffer = snd.hiss(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(g); g.connect(hats); s.start(t, rnd(0, 1.5), len + .02); end(s, 2); }
function thump(t, v) { const o = A.createOscillator(), g = A.createGain(); o.frequency.setValueAtTime(112, t); o.frequency.exponentialRampToValueAtTime(46, t + .11); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .005); g.gain.exponentialRampToValueAtTime(.001, t + .24); o.connect(g); g.connect(L.drum); o.start(t); o.stop(t + .26); end(o, 2); }
// one beat of whatever is on
function play(t, d) { const s = now, [, C, , , , drum, arp] = SCENE[s], ch = C[bar % 8], root = hz(ch[0]), up = ch.slice(1), race = s === 'race', two = race ? 8 : 4, sw = race ? .5 : .62, lift = bar % 16 > 7 ? 1 : 0;
  if (beat === 0 && (!race || bar % 2 === 0)) swell(up.slice(0, 3).map(m => hz(m - (m > 60 ? 12 : 0))), t, d * two, .09);
  if (race) { for (const k of [0, .5]) note(L.bass, root * (root < 62 ? 2 : 1), t + d * k, k ? .2 : .25, .008, d * .44, 'triangle'); thump(t, .36); hiss(t + d * .5, .1, .07); if (beat % 2) hiss(t, .15, .13); if (beat === 3 && Math.random() < .4) hiss(t + d * .75, .06, .05);
    for (const k of [0, .5]) { const i = beat * 2 + k * 2, m = up[[0, 2, 3, 1, 2, 3, 1, 2][(i + (lift ? 3 : 0)) % 8]]; if (Math.random() < .93) note(L.arp, hz(m + (lift && i % 3 === 0 ? 12 : 0)), t + d * k, rnd(.075, .105), .006, d * .7, 'triangle'); } if (beat === 0 && bar % 2 === 0) for (const m of up.slice(1)) note(L.keys, hz(m), t, .075, .01, d * 2.2, 'bell'); return; }
  // the bass: one on the one, sometimes a step before the next bar
  if (beat === 0) note(L.bass, root, t, .3, .02, d * 2.2, 'triangle'); else if (beat === 2 && (s === 'pong' || s === 'truck' || Math.random() < .35)) note(L.bass, s === 'pong' && bar % 2 ? root * 1.5 : root, t + (s === 'pong' ? 0 : d * sw), .22, .02, d * 1.1, 'triangle');
  // the keys: a loose chord, then a note or two on their own
  if (beat === 0 || (s === 'pong' && beat === 2)) up.forEach((m, i) => { if (i || Math.random() < .5) note(L.keys, hz(m), t + (beat ? d * sw : 0) + i * rnd(.012, .03), rnd(.075, .1), .008, d * (s === 'pong' ? 1.3 : 2.4), 'bell'); }); else if (Math.random() < (beat === 2 ? .7 : .4)) note(L.keys, hz(up[1 + (Math.random() * 3 | 0)] + (Math.random() < .3 ? 12 : 0)), t + (Math.random() < .5 ? d * sw : 0), rnd(.055, .085), .008, d * 1.6, 'bell');
  if (drum) { if (beat === 0 || (beat === 2 && s === 'pong')) thump(t, .32); if (beat % 2) hiss(t, .11, .12); hiss(t + d * sw, .05, .05); if (s === 'pong' && beat === 1) thump(t + d * sw, .22); }
  if (arp) note(L.arp, hz(up[(beat + bar) % 4]), t + d * .5, .05, .01, d * 1.5, 'triangle'); }
function tick() { const c = snd.ctx(); if (!c) return; if (c !== A) { if (c.state !== 'running') return; build(c); } const t = A.currentTime; if (A.state !== 'running' || document.hidden || !snd.on) return;
  bus.gain.setTargetAtTime(LEVEL * (snd.mic ? .55 : 1), t, .2); if (next < t) next = t + .07;
  while (next < t + AHEAD) { if (want !== now) { const S = SCENE[want], first = !now; PART.forEach((p, i) => { const g = L[p].gain; g.cancelScheduledValues(next); g.setTargetAtTime(S ? S[i + 2] : 0, next, first ? .7 : .45); }); now = want; beat = 0; if (S) bar -= bar % 2; } // a change lands on the next beat, and that beat is a new one
    if (!now) { clearInterval(timer); timer = 0; next = 0; return; } const d = 60 / SCENE[now][0]; play(next, d); next += d; if (++beat > 3) { beat = 0; bar++; } } }
