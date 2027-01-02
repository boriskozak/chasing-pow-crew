// Live voice between the phones. From Beast, where it has run on real phones.
// Lines are only dialed once somebody turns a microphone on. Everybody starts muted and can listen without giving the microphone.
// The microphone is only asked for on a tap, and let go on mute, when the page is hidden, when everybody else has left, and on leaving. If it went off by itself the button says so.
// It works from the first second, before anybody has said who he is: somebody who opens the link for the first time has no name until the rooms are called.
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
  const T = { stream: null, on: false, busy: false, talk: false, lvl: 0, need: false, oops: '', went: false }, can = CFG.rtc && typeof RTCPeerConnection !== 'undefined', all = new Set(); let bar = null, meter = null, duck = 1, duckT = 0, used = false, alone = 0, hot = 0, said = '', sent = 0, woken = 0;
  const each = f => { for (const p of Object.values(room.P)) if (p !== room.me) f(p); }, wanted = p => T.on || p.mic, say = (m, p) => room.say(m, p, 'relay'), near = (t = Date.now()) => Object.values(room.P).filter(p => p !== room.me && p.vo && t - p.seen < 6000);
  function drop(p) { const v = p.voice; p.voice = null; all.delete(p); if (!v) return; v.pc.onconnectionstatechange = null; try { v.pc.close(); } catch (e) { } if (v.el) { v.el.srcObject = null; v.el.remove(); } }
  function line(p, sid) {
    drop(p); const pc = new RTCPeerConnection({ iceServers: CFG.stun.length ? [{ urls: CFG.stun }] : [] }), v = p.voice = { pc, sid, t: Date.now(), up: false, tx: null, el: null, sent: '', far: '', wait: [], n: 0 }; all.add(p);
    pc.onicecandidate = e => { const c = e.candidate; if (c && c.candidate && v.sent && p.voice === v && v.n++ < 8) say({ k: 'vc', sid, c: c.candidate }, p); };
    pc.onconnectionstatechange = () => { if (p.voice !== v) return; v.up = pc.connectionState === 'connected'; if (v.up) { p.vtries = p.vlost = 0; play(); } if (/failed|closed/.test(pc.connectionState)) lost(p); };
    pc.ontrack = e => { const a = v.el = document.createElement('audio'); a.autoplay = true; a.setAttribute('playsinline', ''); a.srcObject = new MediaStream([e.track]); a.style.display = 'none'; document.body.append(a); play(); }; return v;
  }
  function lost(p) { const v = p.voice; if (v) { p.vlost = (p.vlost || 0) + 1; p.vlast = `${v.far ? 'both sides answered' : v.sent ? 'no answer came back' : 'still looking for addresses'}, here ${sorts(v.sent)}${v.far ? `, there ${sorts(v.far)}` : ''}`; } drop(p); }
  // asks for a new line now: the phone with the lower id dials, the other one asks it to
  function redo(p) { if (!p.vo || p.voice && p.voice.up) return; drop(p); p.vtries = 0; if (room.id < p.id) call(p); else { p.vT = Date.now(); say({ k: 'vr' }, p); } }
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
      if (m.k === 'vo') { if (room.id < p.id) return; if (p.voice && p.voice.sid === m.sid) { if (p.voice.sent) say({ k: 'va', sid: m.sid, sdp: p.voice.sent }, p); return; } if (p.voice && !p.voice.up && Date.now() - p.voice.t > 3000) lost(p); const v = line(p, m.sid); await v.pc.setRemoteDescription({ type: 'offer', sdp: m.sdp }); v.far = m.sdp; late(v); const t = v.pc.getTransceivers()[0]; if (!t) return drop(p); t.direction = 'sendrecv'; v.tx = t.sender; await v.pc.setLocalDescription(await v.pc.createAnswer()); await room.gathered(v.pc); if (p.voice !== v) return; v.sent = quiet(v.pc.localDescription.sdp); say({ k: 'va', sid: m.sid, sdp: v.sent }, p); feed(v); }
      else if (p.voice && p.voice.sid === m.sid && p.voice.pc.signalingState === 'have-local-offer') { const v = p.voice; await v.pc.setRemoteDescription({ type: 'answer', sdp: m.sdp }); v.far = m.sdp; late(v); feed(v); }
    } catch (e) { drop(p); }
  }
  function oops(x, sub) { T.oops = x; T.how = sub; clearTimeout(oops.t); oops.t = setTimeout(() => { T.oops = ''; show(); }, 15000); show(); }
  // a phone that was told no once: an iPhone asks again after a reload, Chrome keeps the no until it is changed by hand
  const how = () => /iPhone|iPad|Macintosh/.test(navigator.userAgent) ? 'Reload the page, tap this again and pick Allow' : 'Tap the icon left of the web address, then Permissions, and allow the microphone';
  async function unmute() {
    if (T.on || T.busy || !can) return; if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return oops('No mic in this browser', 'Open the link in Safari or Chrome'); T.busy = true; T.oops = ''; T.went = false; used = true; show(); snd.session(true);
    let s = null; try { s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }); } catch (e) { T.busy = false; snd.session(false); return e && e.name === 'NotFoundError' ? oops('No microphone found') : oops('Your mic is blocked', how()); }
    T.busy = false; if (document.hidden || !place()) { s.getTracks().forEach(t => t.stop()); snd.session(false); return show(); } T.stream = s; T.on = true; alone = 0; s.getAudioTracks()[0].onended = () => mute(true); snd.wake(); listen(s); each(p => { if (p.voice && p.voice.up) feed(p.voice); else redo(p); }); play(); room.hello(); show();
  }
  // went: it went off without a tap, so the button has to say it
  function mute(went) { if (!T.stream && !T.on) return; const s = T.stream; T.went = went === true; T.on = false; T.stream = null; each(p => p.voice && feed(p.voice)); if (s) s.getTracks().forEach(t => { t.onended = null; t.stop(); }); if (meter) { try { meter.src.disconnect(); } catch (e) { } meter = null; } speak(false); snd.session(false); snd.wake(); room.hello(); show(); }
  function listen(s) { try { const c = snd.ctx(); if (!c) return; const src = c.createMediaStreamSource(s), an = c.createAnalyser(); an.fftSize = 512; src.connect(an); meter = { src, an, d: new Uint8Array(512), last: 0 }; } catch (e) { meter = null; } }
  function speak(on) { if (T.talk === on) return; T.talk = on; room.say({ k: 'vt', on }); }
  // about ten times a second
  function beat() {
    if (!can) return; const t = Date.now(); for (const p of [...all]) if (room.P[p.id] !== p) drop(p); if (used && snd.watch()) { meter = null; if (T.stream) listen(T.stream); } 
    if (T.on) { if (near(t).length) alone = 0; else if (!alone) alone = t; else if (t - alone > 20000) mute(true); }
    if (meter && snd.ctx() && snd.ctx().state === 'running') { meter.an.getByteTimeDomainData(meter.d); let e = 0; for (const q of meter.d) e += (q - 128) ** 2; T.lvl = Math.sqrt(e / 512) / 128; if (T.lvl > .02) meter.last = t; speak(t - meter.last < 700); } else if (T.on) speak(true);
    if (T.talk && t - sent > 1000) { sent = t; room.say({ k: 'vt', on: true }); }
    let loud = false; each(p => { if (p.talk && t - p.talkT > 2600) p.talk = false; if (p.talk && p.voice && p.voice.up) loud = true; if (!p.vo || t - p.seen > 6000) { if (p.voice && t - p.seen > 9000) drop(p); return; } const v = p.voice; if (v && !v.up && v.sent && !v.far && t - v.said > 3000 && room.id < p.id) { v.said = t; say({ k: 'vo', sid: v.sid, sdp: v.sent }, p); } if (v && !v.up && t - v.t > 14000) lost(p); if (!p.voice && wanted(p) && room.id < p.id && t - (p.vT || 0) > [0, 2000, 8000, 20000][Math.min(3, p.vtries || 0)]) call(p); });
    const k = loud ? .4 : 1; if (k !== duck || (k < 1 && t - duckT > 1000)) { duck = k; duckT = t; snd.duck(k); } show(t);
  }
  // the button: who is here to talk to, then whether they can really hear you. two lines: what is going on, and what a tap does
  const tap = () => { const q = Date.now() - woken < 700; play(); if (q && !T.on) return; if (!T.on) return unmute(); const m = mic(); if (m && m.muted) { mute(); return unmute(); } mute(); }; // the tap that lets a phone make sound does only that
  const names = L => { const n = [...new Set(L.map(p => p.who || 'Somebody new'))]; return n.length > 2 ? 'Everybody' : n.join(' and '); }, many = L => new Set(L.map(p => p.who || 'Somebody new')).size === 2;
  function words(t) {
    const L = near(t), up = p => p.voice && p.voice.up, lost = p => !up(p) && (p.vlost || 0) > 1, loud = L.filter(p => p.talk), who = loud.filter(up), cut = loud.filter(lost), soon = loud.filter(p => !up(p) && !lost(p)), is = a => many(a) ? 'are' : 'is';
    if (T.busy) return ['Tap Allow', 'Your phone is asking about the microphone']; if (T.oops) return [T.oops, T.how || '', 'no'];
    if (T.on) { const m = mic(), off = 'Tap to mute'; if (m && m.muted) return ['Your phone paused the mic', 'Tap to turn it back on', 'no']; if (who.length) return [`${names(who)} ${is(who)} talking`, 'You’re live. ' + off, 'on']; const hear = L.filter(p => up(p) && !p.vn), shy = L.filter(p => up(p) && p.vn), no = L.filter(lost), yet = L.filter(p => !up(p) && !lost(p)); if (hear.length) return [`${names(hear)} can hear you`, no.length ? `No line to ${names(no)}. ${off}` : 'You’re live. ' + off, 'on']; if (shy.length) return ['You’re live', `${names(shy)} ${many(shy) ? 'have' : 'has'} to tap the screen once to hear you`, 'on']; if (yet.length) return ['You’re live', `Connecting to ${names(yet)}`, 'on']; if (no.length) return [`${names(no)} can’t hear you`, 'No line gets through. Try Wi-Fi instead of cell, or the other way round', 'no']; return ['You’re live', 'Nobody else is here', 'on']; }
    if (who.length) { hot = t + 2500; return [`${names(who)} ${is(who)} talking`, T.need ? 'Tap to hear' : 'Tap to talk back', 'hot']; } if (T.went) return ['Your mic went off', 'Tap to talk again', 'hot']; if (soon.length) return [`${names(soon)} ${is(soon)} talking`, 'Connecting']; if (cut.length) return [`You can’t hear ${names(cut)}`, 'Tap to turn on your mic and try another line', 'hot']; if (!L.length) return ['', '']; return [`Talk to ${names(L).replace('Everybody', 'everybody').replace('Somebody new', 'somebody new')}`, t < hot ? 'Tap to talk back' : 'Your mic is off', t < hot ? 'hot' : ''];
  }
  function show(t = Date.now()) {
    const at = place(), on = T.on || T.busy, [a, b, c = ''] = words(t); if (!can || !at || !(near(t).length || on || T.oops)) { if (bar) bar.hidden = true; document.body.classList.remove('miced'); return; }
    document.body.classList.toggle('miced', at === 'page'); if (!bar) { bar = document.createElement('button'); bar.id = 'mic'; bar.innerHTML = '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21"/><path class="x" d="M4 3l16 18"/></svg><span><b></b><i></i></span>'; document.body.append(bar); bar.addEventListener('click', tap); bar.addEventListener('touchend', e => { if (e.touches.length) { e.preventDefault(); tap(); } }); } // while another finger steers, a phone sends no click
    if (a + '|' + b !== said) { said = a + '|' + b; const [x, y] = bar.lastElementChild.children; x.textContent = a; y.textContent = b; } bar.hidden = false; bar.dataset.at = at; bar.className = c || (T.on ? 'on' : 'off'); bar.style.setProperty('--l', T.on ? Math.min(1, T.lvl * 9).toFixed(2) : 0);
  }
  function leave() { mute(); for (const p of [...all]) drop(p); if (bar) bar.hidden = true; }
  for (const n of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(n, () => { if (T.need) { woken = Date.now(); play(); } if (used) snd.nudge(); }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) mute(true); else if (bar) { play(); show(); } }); addEventListener('pagehide', leave);
  // what every hello says about this phone: it can do voice, its microphone is on
  room.voice = { T, take, mute, unmute, leave, hi: () => can ? { vo: 1, mic: T.on ? 1 : undefined, vn: T.need ? 1 : undefined } : undefined, report: () => { const o = {}; each(p => o[p.who] = p.voice && p.voice.up ? 'up' : p.vlast || (p.voice ? 'trying' : 'no line')); return o; } };
  setInterval(beat, 90); room.hello(); return room.voice;
}
