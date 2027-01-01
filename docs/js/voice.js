// Live voice between the phones. From Beast, where it has run on real phones.
// Lines are only dialed once somebody turns a microphone on. Everybody starts muted and can listen without giving the microphone.
// The microphone is only asked for on a tap, and let go on mute, when the page is hidden, when everybody else has left, and on leaving.
// Voice goes straight from phone to phone on its own connections, apart from the race. It never passes through the relays and nothing is recorded.
// Safari hides a phone's own address until the microphone is allowed, and some home networks cannot find a hidden one. So a line that is not up yet is dialed again right after the first yes.
import { CFG, rid8 } from './net.js';
import * as snd from './sound.js';
const KBPS = 20, isId = s => typeof s === 'string' && /^[a-z0-9]{8}$/.test(s), okSdp = s => typeof s === 'string' && s.length < 20000;
const quiet = sdp => sdp.replace(/a=fmtp:(\d+) ((?:[^\r\n]*;)?useinbandfec=1[^\r\n]*)/g, (m, a, b) => /usedtx/.test(b) ? m : `a=fmtp:${a} ${b};usedtx=1`); // send next to nothing while nobody speaks
// what kind of address it is, never the address itself
const sort = c => / typ srflx| typ prflx/.test(c) ? 'public' : / typ relay/.test(c) ? 'relay' : /\.local /.test(c) ? 'hidden' : 'local', sorts = sdp => [...new Set((sdp.match(/a=candidate:[^\r\n]+/g) || []).map(sort))].sort().join('+') || 'none';
// place(): where the button sits now, '' for nowhere: 'ride', 'done', 'tale' or 'page' (see #mic in crew.css)
export function makeVoice(room, place) {
  const T = { stream: null, on: false, busy: false, talk: false, lvl: 0, need: false, oops: '' }, can = CFG.rtc && typeof RTCPeerConnection !== 'undefined', all = new Set(); let bar = null, meter = null, duck = 1, duckT = 0, used = false, alone = 0, hot = 0, said = '', sent = 0;
  const each = f => { for (const p of Object.values(room.P)) if (p !== room.me) f(p); }, wanted = p => T.on || p.mic, say = (m, p) => room.say(m, p, 'relay');
  function drop(p) { const v = p.voice; p.voice = null; all.delete(p); if (!v) return; v.pc.onconnectionstatechange = null; try { v.pc.close(); } catch (e) { } if (v.el) { v.el.srcObject = null; v.el.remove(); } }
  function line(p, sid) {
    drop(p); const pc = new RTCPeerConnection({ iceServers: CFG.stun.length ? [{ urls: CFG.stun }] : [] }), v = p.voice = { pc, sid, t: Date.now(), up: false, tx: null, el: null, sent: '', far: '', wait: [], n: 0 }; all.add(p);
    pc.onicecandidate = e => { const c = e.candidate; if (c && c.candidate && v.sent && p.voice === v && v.n++ < 8) say({ k: 'vc', sid, c: c.candidate }, p); };
    pc.onconnectionstatechange = () => { if (p.voice !== v) return; v.up = pc.connectionState === 'connected'; if (v.up) { p.vtries = p.vlost = 0; play(); } if (/failed|closed/.test(pc.connectionState)) lost(p); };
    pc.ontrack = e => { const a = v.el = document.createElement('audio'); a.autoplay = true; a.setAttribute('playsinline', ''); a.srcObject = new MediaStream([e.track]); a.style.display = 'none'; document.body.append(a); play(); }; return v;
  }
  function lost(p) { const v = p.voice; if (v) { p.vlost = (p.vlost || 0) + 1; p.vlast = `${v.far ? 'both sides answered' : v.sent ? 'no answer came back' : 'still looking for addresses'}, here ${sorts(v.sent)}${v.far ? `, there ${sorts(v.far)}` : ''}`; } drop(p); }
  // asks for a new line now: the phone with the lower id dials, the other one asks it to
  function redo(p) { if (!p.in || !p.vo || p.voice && p.voice.up) return; drop(p); p.vtries = 0; if (room.id < p.id) call(p); else { p.vT = Date.now(); say({ k: 'vr' }, p); } }
  async function late(v) { for (const c of v.wait.splice(0)) try { await v.pc.addIceCandidate(c); } catch (e) { } }
  function play() { T.need = false; each(p => { const a = p.voice && p.voice.el; if (a && a.paused) { const q = a.play(); q && q.catch(e => { if (e && e.name === 'NotAllowedError') T.need = true; }); } }); } // some phones want a tap first, and a race gets plenty
  const mic = () => T.on && T.stream ? T.stream.getAudioTracks()[0] : null;
  async function feed(v) { if (!v.tx) return; try { await v.tx.replaceTrack(mic()); const q = v.tx.getParameters(); if (q.encodings && q.encodings[0]) { q.encodings[0].maxBitrate = KBPS * 1000; await v.tx.setParameters(q); } } catch (e) { } }
  async function call(p) { const sid = rid8(); p.vtries = (p.vtries || 0) + 1; p.vT = Date.now(); let v; try { v = line(p, sid); v.tx = v.pc.addTransceiver('audio', { direction: 'sendrecv' }).sender; await v.pc.setLocalDescription(await v.pc.createOffer()); await room.gathered(v.pc); if (p.voice !== v) return; v.sent = quiet(v.pc.localDescription.sdp); v.said = Date.now(); say({ k: 'vo', sid, sdp: v.sent }, p); feed(v); } catch (e) { if (v && p.voice === v) drop(p); } }
  async function take(p, m) {
    if (!can) return; if (m.k === 'vt') { const was = p.talk; p.talk = !!m.on; if (p.talk) p.talkT = Date.now(); if (p.talk !== was) show(); return; } if (m.k === 'vr') { if (room.id < p.id && Date.now() - (p.vR || 0) > 1500) { p.vR = Date.now(); redo(p); } return; }
    if (m.k === 'vc') { const v = p.voice; if (v && v.sid === m.sid && typeof m.c === 'string' && m.c.length < 400 && v.wait.length < 12) { v.wait.push({ candidate: m.c, sdpMLineIndex: 0 }); if (v.far) { v.far += '\r\na=' + m.c; late(v); } } return; }
    if ((m.k !== 'vo' && m.k !== 'va') || !okSdp(m.sdp) || !isId(m.sid)) return;
    try {
      if (m.k === 'vo') { if (room.id < p.id) return; if (p.voice && p.voice.sid === m.sid) { if (p.voice.sent) say({ k: 'va', sid: m.sid, sdp: p.voice.sent }, p); return; } const v = line(p, m.sid); await v.pc.setRemoteDescription({ type: 'offer', sdp: m.sdp }); v.far = m.sdp; late(v); const t = v.pc.getTransceivers()[0]; if (!t) return drop(p); t.direction = 'sendrecv'; v.tx = t.sender; await v.pc.setLocalDescription(await v.pc.createAnswer()); await room.gathered(v.pc); if (p.voice !== v) return; v.sent = quiet(v.pc.localDescription.sdp); say({ k: 'va', sid: m.sid, sdp: v.sent }, p); feed(v); }
      else if (p.voice && p.voice.sid === m.sid && p.voice.pc.signalingState === 'have-local-offer') { const v = p.voice; await v.pc.setRemoteDescription({ type: 'answer', sdp: m.sdp }); v.far = m.sdp; late(v); feed(v); }
    } catch (e) { drop(p); }
  }
  function oops(x) { T.oops = x; clearTimeout(oops.t); oops.t = setTimeout(() => { T.oops = ''; show(); }, 7000); show(); }
  async function unmute() {
    if (T.on || T.busy || !can) return; if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return oops('This browser has no mic access. Try Safari or Chrome'); T.busy = true; T.oops = ''; used = true; show(); snd.session(true);
    let s = null; try { s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }); } catch (e) { T.busy = false; snd.session(false); return oops(e && e.name === 'NotFoundError' ? 'No microphone found' : 'Mic blocked. Allow it for this page, then tap again'); }
    T.busy = false; if (document.hidden || !place()) { s.getTracks().forEach(t => t.stop()); snd.session(false); return show(); } T.stream = s; T.on = true; alone = 0; s.getAudioTracks()[0].onended = () => mute(); snd.wake(); listen(s); each(p => { if (p.voice && p.voice.up) feed(p.voice); else redo(p); }); play(); room.hello(); show();
  }
  function mute() { if (!T.stream && !T.on) return; const s = T.stream; T.on = false; T.stream = null; each(p => p.voice && feed(p.voice)); if (s) s.getTracks().forEach(t => { t.onended = null; t.stop(); }); if (meter) { try { meter.src.disconnect(); } catch (e) { } meter = null; } speak(false); snd.session(false); snd.wake(); room.hello(); show(); }
  function listen(s) { try { const c = snd.ctx(); if (!c) return; const src = c.createMediaStreamSource(s), an = c.createAnalyser(); an.fftSize = 512; src.connect(an); meter = { src, an, d: new Uint8Array(512), last: 0 }; } catch (e) { meter = null; } }
  function speak(on) { if (T.talk === on) return; T.talk = on; room.say({ k: 'vt', on }); }
  // about ten times a second
  function beat() {
    if (!can) return; const t = Date.now(); for (const p of [...all]) if (room.P[p.id] !== p) drop(p); if (used && snd.watch()) { meter = null; if (T.stream) listen(T.stream); } if (!room.me.in) return show(t);
    if (T.on) { if (room.here().length > 1) alone = 0; else if (!alone) alone = t; else if (t - alone > 20000) mute(); }
    if (meter) { meter.an.getByteTimeDomainData(meter.d); let e = 0; for (const q of meter.d) e += (q - 128) ** 2; T.lvl = Math.sqrt(e / 512) / 128; if (T.lvl > .02) meter.last = t; speak(t - meter.last < 700); } else if (T.on) speak(true);
    if (T.talk && t - sent > 1000) { sent = t; room.say({ k: 'vt', on: true }); }
    let loud = false; each(p => { if (p.talk && t - p.talkT > 2600) p.talk = false; if (p.talk && p.voice && p.voice.up) loud = true; if (!p.in || !p.vo || t - p.seen > 6000) { if (p.voice && t - p.seen > 9000) drop(p); return; } const v = p.voice; if (v && !v.up && v.sent && !v.far && t - v.said > 3000 && room.id < p.id) { v.said = t; say({ k: 'vo', sid: v.sid, sdp: v.sent }, p); } if (v && !v.up && t - v.t > 14000) lost(p); if (!p.voice && wanted(p) && room.id < p.id && t - (p.vT || 0) > [0, 2000, 8000, 20000][Math.min(3, p.vtries || 0)]) call(p); });
    const k = loud ? .4 : 1; if (k !== duck || (k < 1 && t - duckT > 1000)) { duck = k; duckT = t; snd.duck(k); } show(t);
  }
  // the button: a quiet "Mic off" until somebody talks, then a nudge to answer
  const tap = () => { play(); T.on ? mute() : unmute(); };
  function show(t = Date.now()) {
    const on = T.on || T.busy, others = room.me.in ? room.here().length - 1 : 0; let at = place(), any = on; each(p => { if (p.in && p.mic && t - p.seen < 6000) any = true; }); if (!can || !(others || on) || (at === 'page' && !any)) at = ''; if (!at) { if (bar) bar.hidden = true; return; }
    if (!bar) { bar = document.createElement('button'); bar.id = 'mic'; bar.innerHTML = '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21"/><path class="x" d="M4 3l16 18"/></svg><span></span>'; document.body.append(bar); bar.addEventListener('click', tap); bar.addEventListener('touchend', e => { if (e.touches.length) { e.preventDefault(); tap(); } }); } // while another finger steers, a phone sends no click
    const who = [], cut = [], soon = []; each(p => { if (p.talk && p.in) (p.voice && p.voice.up ? who : (p.vlost || 0) > 2 ? cut : soon).push(p.who); }); const L = a => a.length > 2 ? 'Everyone' : a.join(' and '), are = a => a.length === 2 ? 'are' : 'is'; let s, h = false;
    if (T.busy) s = 'Asking for the mic'; else if (T.oops) s = T.oops; else if (T.on) s = who.length ? `Mic on. ${L(who)} talking` : 'Mic on. Tap to mute'; else if (who.length) { s = `${L(who)} ${are(who)} talking. Tap to ${T.need ? 'hear' : 'answer'}`; h = true; hot = t + 2500; } else if (soon.length) s = `${L(soon)} ${are(soon)} talking. Connecting`; else if (cut.length) s = `${L(cut)} ${are(cut)} talking. No line gets through`; else if (t < hot) { s = 'Tap to answer'; h = true; } else s = 'Mic off';
    if (s !== said) { said = s; bar.lastElementChild.textContent = s; } bar.hidden = false; bar.dataset.at = at; bar.className = T.on ? 'on' : T.oops ? 'no' : h ? 'hot' : ''; bar.style.setProperty('--l', T.on ? Math.min(1, T.lvl * 9).toFixed(2) : 0);
  }
  function leave() { mute(); for (const p of [...all]) drop(p); if (bar) bar.hidden = true; }
  for (const n of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(n, () => { if (T.need) play(); if (used) snd.nudge(); }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) mute(); else if (bar) play(); }); addEventListener('pagehide', leave);
  // what every hello says about this phone: it can do voice, its microphone is on
  room.voice = { T, take, mute, unmute, leave, hi: () => can ? { vo: 1, mic: T.on ? 1 : undefined } : undefined, report: () => { const o = {}; each(p => o[p.who] = p.voice && p.voice.up ? 'up' : p.vlast || (p.voice ? 'trying' : 'no line')); return o; } };
  setInterval(beat, 90); room.hello(); return room.voice;
}
