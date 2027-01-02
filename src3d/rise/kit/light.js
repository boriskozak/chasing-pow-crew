// The light a run is played in. The sun or moon direction comes from the bake (course.py); the colors are here.
// key: moon or sun, up and dn: light from the sky and off the ground, top: the sky overhead, haze and glow: the air and how it lights up toward the sun, fog: how thick, ex: exposure
import {U} from './glsl.js';
export const LIGHT={
  night:{rise:0,key:[1.0508,1.2212,1.42],up:[.046,.088,.178],dn:[.030,.050,.095],top:[.01564,.02992,.06052],lamp:[1.75,1.1025,.5425],haze:[.040,.072,.140],glow:[.16,.20,.27],fog:[.0026,.0000060,.97],ex:1},
  rise:{rise:1,key:[3.62,2.14,1.42],up:[.205,.32,.64],dn:[.25,.235,.33],top:[.085,.19,.50],lamp:[1.2,.72,.34],haze:[.40,.34,.47],glow:[1.25,.58,.24],fog:[.0009,.0000013,.90],ex:.86}};
export function setLight(name,dir){ const l=LIGHT[name],c=(u,v)=>U[u].value.setRGB(...v);if(dir)U.uMoon.value.set(...dir);U.uRise.value=l.rise;c('uMoonCol',l.key);c('uSkyUp',l.up);c('uSkyDn',l.dn);c('uSkyTop',l.top);c('uLampCol',l.lamp);c('uFogCol',l.haze);c('uFogGlow',l.glow);U.uFog.value.set(...l.fog);return l; }
