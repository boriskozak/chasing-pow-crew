// The land: three rings of real terrain (close, middle, far), a painted map of runs, woods, roads and water, and snow on top.
import * as T from 'three';
import { LIGHT, HASH } from './glsl.js';
import { curve } from './field.js';
const S = 48;
let IDX; // index lists shared by every tile: full detail down to one point in 16, each with a skirt that hides seams
function indexes() { if (IDX) return IDX; const N = S + 1, sk = N * N; IDX = [1, 2, 4, 8, 16].map(st => { const o = []; for (let z = 0; z < S; z += st) for (let x = 0; x < S; x += st) { const a = z * N + x, b = a + st, c = a + st * N, d = c + st; if ((x / st + z / st) & 1) o.push(a, c, b, b, c, d); else o.push(a, c, d, a, d, b); } const edge = (e, at, flip) => { for (let i = 0; i < S; i += st) { const a = at(i), b = at(i + st), c = sk + e * N + i, d = c + st; flip ? o.push(a, b, c, b, d, c) : o.push(a, c, b, b, c, d); } }; edge(0, i => i, 1); edge(1, i => S * N + i, 0); edge(2, i => i * N, 0); edge(3, i => i * N + S, 1); return new T.BufferAttribute(new Uint16Array(o), 1); }); return IDX; }
function normals(f) { const { nx, nz, h, step } = f, d = new Uint16Array(nx * nz * 2), H = T.DataUtils.toHalfFloat; for (let z = 0, i = 0; z < nz; z++) for (let x = 0; x < nx; x++, i++) { const l = x ? i - 1 : i, r = x < nx - 1 ? i + 1 : i, u = z ? i - nx : i, b = z < nz - 1 ? i + nx : i; d[i * 2] = H((h[l] - h[r]) / (step * (r - l || 1))); d[i * 2 + 1] = H((h[u] - h[b]) / (step * ((b - u) / nx || 1))); } const t = new T.DataTexture(d, nx, nz, T.RGFormat, T.HalfFloatType); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
export const texOf = (c, o = {}) => { const t = new T.CanvasTexture(c); t.flipY = false; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = 4; Object.assign(t, o); return t; };
function greenOf(f) { const [c, g] = canvas(f.nx, f.nz), im = g.createImageData(f.nx, f.nz); for (let i = 0; i < f.h.length; i++) { im.data[i * 4 + 1] = Math.min(255, f.h[i] * 9 + (f.h[i] > 3 ? 60 : 0)); im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); return c; }
const GRADE = { g: '#1f9a50', b: '#2a6be0', k: '#1c1522', x: '#1c1522', '': '#8d8297' };
export function paint(box, M, D, trees, trees2, big, lampSpots) {
  const w = box.x1 - box.x0, h = box.z1 - box.z0, k = big / Math.max(w, h), W = Math.round(w * k), H = Math.round(h * k), out = {}; const start = (sc, bg) => { const [c, g] = canvas(Math.round(W * sc), Math.round(H * sc)); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); } g.setTransform(k * sc, 0, 0, k * sc, -box.x0 * k * sc, -box.z0 * k * sc); g.lineCap = g.lineJoin = 'round'; return [c, g]; }, go = (g, p) => { g.beginPath(); for (const q of p) g.lineTo(q[0], q[1]); };
  { const [c, g] = start(1, '#000'); g.globalCompositeOperation = 'lighter'; g.imageSmoothingQuality = 'high'; if (trees) g.drawImage(greenOf(trees), trees.x0 - trees.step / 2, trees.z0 - trees.step / 2, trees.nx * trees.step, trees.nz * trees.step); g.strokeStyle = '#600000'; for (const f of M.trails) { if (f.gl) continue; for (const lw of [58, 48, 38]) { go(g, f.c); g.lineWidth = lw; g.stroke(); } } g.strokeStyle = '#00a'; for (const r of D.roads) for (const lw of [9, 6]) { go(g, r); g.lineWidth = lw; g.stroke(); } if (D.base) { const pave = () => { for (const p of D.base.lots) { go(g, p); g.fill(); } for (const [w, p] of D.base.paved) { go(g, p); g.lineWidth = w; g.stroke(); } }; g.globalCompositeOperation = 'source-over'; g.fillStyle = g.strokeStyle = '#00f'; pave(); } out.map = texOf(c); }
  { const [c, g] = start(.5, '#808000'); g.lineCap = 'butt'; for (const f of M.trails) for (let i = 1; i < f.c.length; i++) { const a = f.c[i - 1], b = f.c[i], q = 2 * Math.atan2(b[1] - a[1], b[0] - a[0]); g.strokeStyle = `rgb(${Math.round(128 + 127 * Math.cos(q))},${Math.round(128 + 127 * Math.sin(q))},0)`; g.lineWidth = 60; go(g, [a, b, [b[0] + (b[0] - a[0]) * .15, b[1] + (b[1] - a[1]) * .15]]); g.stroke(); } g.globalCompositeOperation = 'lighter'; g.fillStyle = '#00f'; for (const l of D.lakes) { go(g, l.p); g.fill(); } out.ext = texOf(c); }
  { const [c, g] = start(1); for (const [lw, white] of [[22, 1], [15, 0]]) for (const f of M.trails) { go(g, f.c); g.strokeStyle = white ? 'rgba(255,255,255,.85)' : GRADE[f.d] || GRADE['']; g.lineWidth = lw; g.setLineDash(f.gl ? [14, 14] : []); g.stroke(); } out.lines = texOf(c, { premultiplyAlpha: true }); }
  { const [c, g] = start(512 / big, '#000'); g.globalCompositeOperation = 'lighter'; for (const [x, z, r, col, a] of lampSpots) { const q = g.createRadialGradient(x, z, 0, x, z, r); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(.35, `rgba(${col},${a * .5})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.beginPath(); g.arc(x, z, r, 0, 7); g.fill(); } out.lamp = texOf(c); }
  return out;
}
export function paintMid(f, D, trees) { const n = 1024, k = n / (f.x1 - f.x0), [c, g] = canvas(n, Math.round(n * (f.z1 - f.z0) / (f.x1 - f.x0))); g.fillStyle = '#000'; g.fillRect(0, 0, n, c.height); g.setTransform(k, 0, 0, k, -f.x0 * k, -f.z0 * k); g.globalCompositeOperation = 'lighter'; g.imageSmoothingQuality = 'high'; g.drawImage(greenOf(trees), trees.x0, trees.z0, trees.nx * trees.step, trees.nz * trees.step); g.fillStyle = '#f00'; for (const l of D.lakes) { g.beginPath(); for (const q of l.p) g.lineTo(q[0], q[1]); g.fill(); } g.strokeStyle = '#00f'; g.lineWidth = 14; for (const r of D.roads) { g.beginPath(); for (const q of r) g.lineTo(q[0], q[1]); g.stroke(); } return texOf(c); }
const VS = /* glsl */`varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
const FS = /* glsl */`${LIGHT}${HASH}
varying vec3 vP; uniform sampler2D tN, tMap, tExt, tLines; uniform vec4 uBox; uniform float uDepth, uLines, uWest, uTreeline, uSnowline, uThin, uSteep, uPhoto; uniform sampler2D tPhoto, tTrack; uniform float uGrain, uDrift; uniform vec4 uTrack;
const mat2 R1 = mat2(.8, .6, -.6, .8), R2 = mat2(.28, .96, -.96, .28);
float dig(vec2 u) { vec2 t = texture2D(tTrack, u).rg; return t.g * .13 - t.r * .15; }
void main() {
  vec2 uv = (vP.xz - uBox.xy) * uBox.zw; float L = distance(vP, uCam); vec2 s = texture2D(tN, uv).rg; vec4 n1 = texture2D(tNoise, vP.xz / 410.), n2 = texture2D(tNoise, vP.zx / 57. + .31), n3 = texture2D(tNoise, vP.xz / 7.3 + .7);
  float run = 0., wood = 0., road = 0., lake = 0., rocky = 0.; float slope = length(s);
#if TIER == 0
  vec4 m = texture2D(tMap, uv), e = texture2D(tExt, uv); wood = m.g; road = m.b; lake = smoothstep(.4, .6, e.b); run = smoothstep(.2, .75, m.r) * (1. - smoothstep(.25, .6, wood)) * (1. - lake);
#elif TIER == 1
  vec4 m = texture2D(tMap, uv); wood = m.g; road = m.b * .8; lake = smoothstep(.4, .6, m.r);
#else
  float band = n1.r * .6 + texture2D(tNoise, vP.xz / 2900.).r * .7; wood = smoothstep(.42, .62, band + .12 * uWest * s.y - uWest * .1) * smoothstep(uTreeline + 60., uTreeline - 140., vP.y + n1.g * 160.);
#endif
  rocky = uWest * smoothstep(.72, 1.05, slope + (n2.r - .5) * .5) * (1. - run);
  // the shape of the snow: wind lumps, then grain, finer and finer the closer you look. Each size is turned a different way so nothing repeats
  float f1 = 1. - smoothstep(500., 2600., L), f2 = 1. - smoothstep(60., 420., L), f3 = 1. - smoothstep(12., 70., L), f4 = 1. - smoothstep(5., 26., L); vec2 b1 = (n1.ba - .5) * .15 * f1 + (n2.ba - .5) * mix(.34, .11, run) * f2, bump = b1 + (n3.ba - .5) * mix(.3, .07, run) * f3; float crumb = 1., deep = 0., press = 0.;
#if TIER == 0
  if (L < 30.) { vec4 n4 = texture2D(tNoise, R1 * vP.xz / 1.9), n5 = texture2D(tNoise, R2 * vP.xz / .53); bump += ((n4.ba - .5) * R1 * mix(.34, .13, run) + (n5.ba - .5) * R2 * mix(.3, .17, run)) * f4; crumb = mix(1., .35 + 1.3 * n5.r, f4); }
#endif
  bump *= 1. - lake * .85;
  float cord = 0.;
#if TIER == 0
  float td = max(abs(vP.x - uTrack.x), abs(vP.z - uTrack.y)), tf = (1. - smoothstep(36., 47., td)) * uTrack.w; vec2 tg = vec2(0.);
  if (tf > 0.) { vec2 u = vP.xz * uTrack.z; float e = 1. / 2048.; vec2 t = texture2D(tTrack, u).rg; deep = t.r * tf; press = smoothstep(.06, .3, t.r + t.g * .8) * tf; if (t.r + t.g > .004 || L < 30.) tg = vec2(dig(u + vec2(e, 0.)) - dig(u - vec2(e, 0.)), dig(u + vec2(0., e)) - dig(u - vec2(0., e))) * ${(2048 / 112 / 2).toFixed(3)} * tf; tg *= .8 + .35 * crumb; }
  if (run > .05 && L < 460.) { float a = .5 * atan(e.g - .5, e.r - .5); a = floor(a / .2618 + .5) * .2618; vec2 d = vec2(cos(a), sin(a)), q = vec2(-d.y, d.x); float x = dot(vP.xz, q), y = dot(vP.xz, d); float w1 = fwidth(x), ph = x * 31.4; float c1 = (sin(ph) + .4 * sin(ph * 2. + .6)) * (1. - smoothstep(.035, .1, w1)) * (.8 + .4 * n3.g); float seam = smoothstep(.1, .0, abs(fract(x / 5.6) - .5) - .02 - w1 * .1) * (1. - smoothstep(.6, 2.5, w1)); float cut = texture2D(tNoise, vec2(x / 9.5, y / 190.)).r + texture2D(tNoise, vec2(x / 23. + y / 160., y / 260.)).r * .8; float worn = smoothstep(1.05, 1.5, cut) * f2; bump += q * (c1 * .2 * (1. - .75 * worn) * (1. - press) + (seam - .1) * .1 + (cut - .9) * .07 * f2) * run; cord = (seam * .05 + worn * .03) * run; }
  bump = bump * (1. - .5 * press) - tg;
#endif
  vec3 N = normalize(vec3(s.x + bump.x, 1., s.y + bump.y));
  // how much of the ground the snow hides. Runs are always white: the hills make snow
  float cover = smoothstep(.0, .22, uDepth - .05 + (n2.r - .5) * .16 + (n1.g - .5) * .1) * smoothstep(uSnowline - 220., uSnowline + 160., vP.y + (n1.r - .5) * 260.); cover = mix(cover, 0., rocky * .8); cover = max(cover, run);
  vec3 dirt = mix(vec3(.20, .145, .095), vec3(.30, .26, .16), smoothstep(.3, .7, n2.g) * (1. - wood)); dirt = mix(dirt, vec3(.21, .20, .20) * (.7 + n3.r * .5), rocky); vec3 snow = vec3(.90, .925, .955) * (1. - cord); vec3 al = mix(dirt * (.6 + .6 * n3.r * f3 + .3 * (1. - f3)), snow, cover);
  al = mix(al, mix(vec3(.11, .11, .12), vec3(.35, .36, .385), smoothstep(.1, .5, uDepth) * .55 + n3.r * .12), smoothstep(.25, .7, road) * (1. - run) * .9);
  vec3 ice = mix(vec3(.55, .66, .74), vec3(.9, .93, .96), smoothstep(.35, .6, n1.r * .6 + n2.g * .4 + uDepth * .4)); al = mix(al, ice, lake);
  float far = 1.;
#if TIER == 0
  vec2 up = (vP.xz + uSun.xz / max(uSun.y, .2) * 5. - uBox.xy) * uBox.zw; far = 1. - .72 * smoothstep(.15, .6, texture2D(tMap, up).g);
  float sh = treeShade(vP, far); float ao = 1. - .38 * smoothstep(.2, .7, wood);
  // on a huge mountain only some of the trees are drawn one by one; the rest is speckle on the ground
  vec2 wq = vP.xz + (n2.ba - .5) * 30.; float sp0 = texture2D(tNoise, R2 * wq / 73.).r * .4 + texture2D(tNoise, wq.yx / 19.).r * .3 + texture2D(tNoise, R1 * wq / 211.).g * .3; al = mix(al, mix(vec3(.15, .125, .115), vec3(.06, .085, .068), uWest) * (.6 + .9 * sp0), smoothstep(.3, .6, wood) * uThin * smoothstep(150., 700., L) * smoothstep(.25, .55, sp0));
#else
  // woods too far away to draw tree by tree: dark speckle over the snow
  vec2 wq = vP.xz + (n2.ba - .5) * 26. + (n1.ba - .5) * 190.; float near = 1. - smoothstep(900., 5200., L); float sp = texture2D(tNoise, R1 * wq / 263.).r * .34 + texture2D(tNoise, R2 * wq / 97.).g * .33 * (.35 + .65 * near) + texture2D(tNoise, wq.yx / 41.).r * .33 * near; sp = mix(.5, sp / (.34 + .33 * (.35 + .65 * near) + .33 * near), .5 + .5 * near); float tr = smoothstep(.2, .55, wood) * mix(.93, .75, uWest); vec3 tc = mix(vec3(.155, .125, .115), vec3(.055, .078, .062), uWest * .9 + (1. - uWest) * smoothstep(.62, .7, n1.g)); tc = mix(tc, vec3(.5, .53, .58), cover * (.14 + .2 * smoothstep(.45, .8, sp))); al = mix(al, tc * (.7 + .6 * sp), tr); N = normalize(N + vec3(sp - .5, 0., n2.b - .5) * tr * .9); float sh = 1., ao = 1.;
#endif
  // a real picture from above in place of the paint. Its own light was taken out when it was made, so today's sun falls on it
  if (uPhoto > .003) { vec3 ph = texture2D(tPhoto, uv).rgb; ph *= ph * 1.04; ph *= 1. + ((n2.r - .5) * .3 * f2 + (n3.r - .5) * .35 * f3) * (1. - .7 * run); al = mix(al, ph, uPhoto); ao = mix(ao, 1., uPhoto * .8); lake *= 1. - uPhoto * .8;
#if TIER == 0
    sh = mix(sh, 1., uPhoto * smoothstep(1500., 3400., L)); // the woods are in the picture out there, so no drawn shade under them
#endif
  }
  float ndl = dot(N, uSun), open = sh * ridge(vP) * sunThrough(vP); vec3 V = (uCam - vP) / L;
#if TIER == 0
  if (L < 60.) open *= riderShade(vP, .004); ao *= 1. - deep * .42; // the bottom of a cut is darker
#endif
  float soft = .22 * cover, lit = clamp(ndl, 0., 1.) * open; vec3 wrap = vec3(clamp((ndl + soft) / (1. + soft), 0., 1.)) * open; wrap = mix(vec3(lit), pow(wrap, vec3(1., 1.12, 1.3)), cover * .65); // light goes a little way into snow and comes out warmer
  vec3 amb = mix(uGnd, uSky, N.y * .5 + .5) * ao; vec3 c = al * (uSunC * wrap + amb);
  float toSun = max(dot(-V, uSun), 0.); c += cover * uSunC * open * pow(1. - max(dot(N, V), 0.), 3.) * toSun * toSun * toSun * .3; // light coming through the crust
  vec3 Hv = normalize(V + uSun); float gl = pow(max(dot(N, Hv), 0.), 90.); c += uSunC * open * gl * (lake * .9 + cover * (.05 + .16 * run)) * step(0., ndl);
  c += deep * uSky * vec3(.1, .2, .34) * cover; // blue down in the cut
#if TIER == 0
  if (L < 120.) { // each flake is a tiny mirror with its own tilt: it flashes only when it throws the sun at you
    float px = L * uGrain, lv = log2(max(px * 2.4, .014)), fl = fract(lv); float gs = 0.; for (int i = 0; i < 2; i++) { float cs = exp2(floor(lv) + float(i)); vec2 g = (i == 0 ? vP.xz : R1 * vP.xz) / cs, id = floor(g), f = g - id - .5; float r0 = h12(id + 3.7), r1 = h12(id * 1.31 + 91.), r2 = h12(id.yx * 1.17 + 47.); f -= (vec2(r1, r2) - .5) * .4; vec3 fn = normalize(vec3(N.x + (r0 - .5) * 1.7, N.y, N.z + (r1 - .5) * 1.7)); gs += pow(max(dot(fn, Hv), 0.), 700.) * smoothstep(.34, .08, length(f)) * (i == 0 ? 1. - fl : fl) * (.4 + 1.6 * r2 * r2); }
    c += uSunC * gs * open * cover * (1. - smoothstep(70., 120., L)) * 2.6; }
  // loose snow running low over the ground with the wind
  if (uDrift > .01) { vec2 w = R2 * vP.xz; float st = texture2D(tNoise, vec2(w.x / 41. - uT * .16, w.y / 5.3 + n2.r * .25)).r * texture2D(tNoise, vec2(w.x / 97. - uT * .1, w.y / 29.)).g; c = mix(c, uSky * .9 + uSunC * open * (.3 + .55 * toSun * toSun), smoothstep(.3, .75, st) * uDrift * smoothstep(3., 22., L) * (1. - smoothstep(200., 500., L)) * cover); }
#endif
  c += al * lamps(vP);
#if TIER == 0
  vec4 ln = texture2D(tLines, uv); vec3 lc = pow(ln.rgb / max(ln.a, .02), vec3(1.7)); c = mix(c, lc * (dot(c, vec3(.3, .5, .2)) * 1.0 + .13), ln.a * .95 * uLines);
  if (uSteep > .5) { float dg = atan(slope) * 57.2958, lu = dot(c, vec3(.3, .5, .2)) * .9 + .08; vec3 b = mix(mix(mix(vec3(.90, .66, .05), vec3(.87, .25, .02), smoothstep(23.8, 25.6, dg)), vec3(.72, .04, .02), smoothstep(30.8, 32.6, dg)), vec3(.20, .02, .28), smoothstep(38.6, 40.6, dg)); c = mix(c, b * lu, smoothstep(16.5, 18.5, dg) * .78); }
#endif
  gl_FragColor = vec4(tone(air(c, vP)), 0.);
}`;
export function land(f, tier, U, tex, inner, lift) {
  const g = new T.Group(), ix = indexes(), N = S + 1, n = normals(f), mat = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, defines: { TIER: tier }, uniforms: { ...U, tN: { value: n }, tMap: { value: tex.map || null }, tExt: { value: tex.ext || null }, tLines: { value: tex.lines || null }, tPhoto: { value: null }, uBox: { value: new T.Vector4(f.x0, f.z0, 1 / (f.x1 - f.x0), 1 / (f.z1 - f.z0)) } } }), tiles = [];
  for (let cz = 0; cz < f.nz - 1; cz += S) for (let cx = 0; cx < f.nx - 1; cx += S) {
    const p = new Float32Array((N * N + 4 * N) * 3); let lo = 1e9, hi = -1e9, hid = 0; const v = (i, x, z, dy) => { const X = Math.min(f.nx - 1, cx + x), Z = Math.min(f.nz - 1, cz + z), wx = f.x0 + X * f.step, wz = f.z0 + Z * f.step; let y = f.h[Z * f.nx + X]; if (lift) y += lift(wx, wz); if (inner && inner.inside(wx, wz, f.step * 1.05)) { y -= 60 + f.step; if (!dy) hid++; } p[i * 3] = wx; p[i * 3 + 1] = y - dy; p[i * 3 + 2] = wz; if (!dy) { lo = Math.min(lo, y); hi = Math.max(hi, y); } };
    for (let z = 0, i = 0; z < N; z++) for (let x = 0; x < N; x++, i++) v(i, x, z, 0); if (hid === N * N) continue; const k = 6 + f.step * 1.2; for (let i = 0; i < N; i++) { v(N * N + i, i, 0, k); v(N * N + N + i, i, S, k); v(N * N + 2 * N + i, 0, i, k); v(N * N + 3 * N + i, S, i, k); }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(p, 3)); q.setIndex(ix[0]); const r = S * f.step / 2; q.boundingSphere = new T.Sphere(new T.Vector3(f.x0 + cx * f.step + r, (lo + hi) / 2, f.z0 + cz * f.step + r), Math.hypot(r, r, (hi - lo) / 2 + k)); const m = new T.Mesh(q, mat); m.matrixAutoUpdate = false; m.renderOrder = tier; g.add(m); tiles.push(m);
  }
  g.mat = mat; g.lod = (cam, q) => { for (const m of tiles) { const s = m.geometry.boundingSphere, d = Math.max(1, s.center.distanceTo(cam) - s.radius * .9), l = Math.max(0, Math.min(4, Math.floor(Math.log2(d / (f.step * S * 1.1 * q)) + 1))); if (m.l !== l) { m.l = l; m.geometry.setIndex(ix[l]); } } }; g.free = () => { for (const m of tiles) { m.geometry.setIndex(null); m.geometry.dispose(); } mat.dispose(); n.dispose(); for (const t of Object.values(tex)) t.dispose && t.dispose(); }; return g;
}
export { curve };
