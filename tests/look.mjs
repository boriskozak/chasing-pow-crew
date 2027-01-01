// pictures of the mountain by itself. usage: node tests/look.mjs <out dir>
import { createRequire } from 'module'; import fs from 'fs'; const { launch } = await import(process.env.BR || '/home/user/env/br.mjs'); const { serve } = createRequire(import.meta.url)('../tools/serve.js');
const out = process.argv[2] || '/tmp/look'; fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(new URL('../docs/_t.html', import.meta.url), '<!doctype html><style>*{margin:0}canvas{width:100vw;height:100vh;display:block}</style><canvas id=c></canvas>');
const s = await serve(0), b = await launch(), p = await b.newPage(); await p.setViewport({ width: 390, height: 780, deviceScaleFactor: 1 }); p.on('pageerror', e => console.log('ERR', e.stack.slice(0, 900))); p.on('console', m => /warn|error/.test(m.type()) && console.log('CON', m.text().slice(0, 900))); await p.goto(`http://localhost:${s.address().port}/_t.html`);
console.log(await p.evaluate(async () => { const t = performance.now(), { Game } = await import('./js/mountain.js'); const f = await Promise.all(['baldy', 'baldy3d'].map(n => fetch(`data/${n}.json`).then(r => r.json()))); window.G = await Game.open(c, f, { fixed: true, aa: 0 }); G.w.stop(); return performance.now() - t; }));
const shot = async (n, f) => { console.log(n, JSON.stringify(await p.evaluate(f))); await p.screenshot({ path: `${out}/${n}.png` }); };
const fr = 'for (let i = 0; i < 3; i++) G.w.frame(.05);';
await shot('1-all', `(() => { G.w.home(true, true); G.w.t += 1; G.rocket(); G.rocket(); G.rocket(); G.w.frame(.1); G.w.frame(.1); G.w.frame(.1); G.w.frame(.1); return G.w.calls; })()`);
for (const id of ['warm', 'river']) { await shot('2-gate-' + id, `(() => { G.gate('${id}', () => 0.9, 1); G.w.stop(); ${fr} return G.c.len; })()`);
  await shot('3-run-' + id, `(() => { G.gate('${id}', () => -1, 1); G.w.stop(); G.ph = 'run'; let n = 0; while (G.me.t < 16 && n++ < 9000) G.ride(1 / 90); G.show(.1); G.rocket(); ${fr} return { v: G.me.v, s: G.me.s }; })()`);
  await shot('4-end-' + id, `(() => { let n = 0; while (G.me.s < G.c.end - 45 && n++ < 90000) G.ride(1 / 90); G.show(.1); ${fr} const r = { t: G.me.t, v: G.me.v, max: G.me.max, pow: G.me.pow }; while (G.ph === 'run' && n++ < 99000) G.ride(1 / 90); return { ...r, time: G.me.time, ph: G.ph }; })()`); }
await b.close(); s.close(); process.exit();
