// Shader pieces every surface shares, so snow, trees, roofs and riders sit in the same light and the same air.
export const LIGHT = /* glsl */`
uniform vec3 uSun, uSunC, uSky, uGnd, uHor, uGlow, uCam; uniform vec4 uAir, uCl, uRidge, uNear; uniform float uT, uLamp, uCloudH, uDay;
uniform sampler2D tNoise, tRidge, tLamp; uniform highp sampler2DShadow tShadow; uniform mat4 uShM; uniform vec4 uShP;
float cloudAt(vec2 q) { q = q + uCl.zw; float n = texture2D(tNoise, q / 9300.).r * .56 + texture2D(tNoise, q.yx / 3100. + .37).g * .29 + texture2D(tNoise, q / 1050.).r * .15; float th = mix(.86, .12, uCl.x); return pow(smoothstep(th - .1, th + .34, n), 1.25) * smoothstep(.0, .06, uCl.x); }
float sunThrough(vec3 p) { vec2 q = p.xz + uSun.xz / max(uSun.y, .12) * uCloudH; return 1. - .93 * cloudAt(q) * uCl.y; }
float ridge(vec3 p) { return texture2D(tRidge, (p.xz - uRidge.xy) * uRidge.zw).r; }
float treeShade(vec3 p, float far) { vec4 s = uShM * vec4(p, 1.); vec3 c = s.xyz * .5 + .5; float e = max(abs(s.x), abs(s.y)), t = uShP.x; if (e > .98 || uShP.w < .5) return far;
  float a = texture(tShadow, vec3(c.xy + vec2(-.4, -.9) * t, c.z - uShP.y)) + texture(tShadow, vec3(c.xy + vec2(.9, -.4) * t, c.z - uShP.y)) + texture(tShadow, vec3(c.xy + vec2(.4, .9) * t, c.z - uShP.y)) + texture(tShadow, vec3(c.xy + vec2(-.9, .4) * t, c.z - uShP.y)); return mix(a * .25, far, smoothstep(.8, .98, e)); }
// riders' own shadows: sharp at their feet, softer the farther they fall
uniform highp sampler2DShadow tRs; uniform vec4 uRs[4]; uniform vec3 uRr, uRu; uniform float uRn;
float riderShade(vec3 p, float bias) { float o = 1.; for (int i = 0; i < 4; i++) { if (float(i) >= uRn) break; vec3 d = p - uRs[i].xyz; float R = uRs[i].w, z = dot(d, uSun); vec2 q = vec2(dot(d, uRr), dot(d, uRu)) / R; if (z > R || max(abs(q.x), abs(q.y)) > .97) continue; float e = (.004 + clamp(-z / R, 0., 12.) * .0035), D = clamp((R - z) / (2. * R) - bias, 0., .9985); vec2 k = vec2(float(i & 1), float(i >> 1)) * .5, u = k + .25 + q * .25; vec2 lo = k + .002, hi = k + .498;
  float a = texture(tRs, vec3(clamp(u + vec2(-.4, -.9) * e, lo, hi), D)) + texture(tRs, vec3(clamp(u + vec2(.9, -.4) * e, lo, hi), D)) + texture(tRs, vec3(clamp(u + vec2(.4, .9) * e, lo, hi), D)) + texture(tRs, vec3(clamp(u + vec2(-.9, .4) * e, lo, hi), D)); o *= mix(1., a * .25, smoothstep(.97, .85, max(abs(q.x), abs(q.y)))); } return o; }
vec3 lamps(vec3 p) { if (uLamp < .01) return vec3(0.); vec2 q = (p.xz - uNear.xy) * uNear.zw; if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) return vec3(0.); vec3 l = texture2D(tLamp, q).rgb; return l * l * uLamp * 2.6; }
vec3 air(vec3 c, vec3 p) { vec3 d = p - uCam; float L = length(d); d /= max(L, .001); float hm = (p.y + uCam.y) * .5 - uAir.y, k = uAir.x * exp(-max(hm, 0.) / uAir.z); float f = 1. - exp(-L * k - L * L * uAir.w); float g = pow(max(dot(d, uSun), 0.), 5.); vec3 fc = uHor * (.94 + .1 * d.y) + uGlow * g * .55; return mix(c, fc, clamp(f, 0., 1.)); }
vec3 tone(vec3 c) { c = max(c, 0.) * 1.02; c = (c * (2.35 * c + .06)) / (c * (2.12 * c + .62) + .13); return pow(clamp(c, 0., 1.), vec3(1. / 2.2)); }
`;
export const HASH = /* glsl */`float h12(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }`;
