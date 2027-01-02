// Shared light, fog and snow. Every material in the kit includes COMMON so all things sit in the same air.
import * as THREE from 'three';
export const U = {
  uTime:{value:0}, uMoon:{value:new THREE.Vector3(-.77,.42,-.48).normalize()}, uMoonCol:{value:new THREE.Color()}, uSkyUp:{value:new THREE.Color()}, uSkyDn:{value:new THREE.Color()},
  uLampCol:{value:new THREE.Color()}, uFogCol:{value:new THREE.Color()}, uFogGlow:{value:new THREE.Color()}, uFog:{value:new THREE.Vector3()},
  uLM:{value:null}, uLMr:{value:new THREE.Vector4()}, uNear:{value:null}, uSlope:{value:null}, uNoise:{value:null},
  uL0:{value:new THREE.Vector3()}, uL1:{value:new THREE.Vector3()}, uCamG:{value:new THREE.Vector3()}, uR:{value:36}, uQ:{value:1},
  uSh:{value:null}, uShM:{value:new THREE.Matrix4()}, uShOn:{value:1}, uRs:{value:[0,1,2,3].map(()=>new THREE.Vector4())}, uRider:{value:[0,1,2,3].map(()=>new THREE.Vector4())}, uRiderU:{value:[0,1,2,3].map(()=>new THREE.Vector4(0,1,0,0))}, uRise:{value:0}, uSkyTop:{value:new THREE.Color()}
};
export const COMMON = /* glsl */`
precision highp float; precision highp sampler2D;
uniform float uTime; uniform vec3 uMoon,uMoonCol,uSkyUp,uSkyDn,uLampCol,uFogCol,uFogGlow,uFog,uL0,uL1,uCamG; uniform vec4 uLMr; uniform sampler2D uLM,uNear,uSlope,uNoise; uniform float uR,uQ,uRise; uniform vec3 uSkyTop;
// squeezed before the edge smoothing and opened again in post.js, so a bright edge against a dark one still gets its in-between steps
vec3 sq(vec3 c){return c/(1.+.5*max(c.r,max(c.g,c.b)));}
float sat(float x){return clamp(x,0.,1.);}
vec3 fogAt(vec3 d){ float m=max(dot(d,uMoon),0.); return uFogCol*(1.+.35*(1.-sat(d.y*4.+.5)))+uFogGlow*(.25*pow(m,3.)+.75*pow(m,14.)); }
vec3 fog(vec3 c,vec3 wp){ vec3 v=wp-cameraPosition; float L=length(v); vec3 d=v/max(L,1e-3); float f=1.-exp(-L*uFog.x-L*L*uFog.y); return mix(c,fogAt(d),f*uFog.z); }
vec3 lightMap(vec2 ds){ vec2 uv=vec2(ds.x/uLMr.z*.5+.5,(ds.y-uLMr.x)/(uLMr.y-uLMr.x)); vec3 l=texture(uLM,uv).rgb; l.b*=l.b*6.; float e=smoothstep(.9,1.,abs(ds.x)/uLMr.z); return mix(l,vec3(.60,.80,0.),e); }
vec3 ambient(vec3 N){ return mix(uSkyDn,uSkyUp,sat(N.y*.5+.5)); }
float lampDir(vec3 wp,vec3 N){ vec3 a=uL0-wp,b=uL1-wp; float wa=1./(dot(a,a)+1.),wb=1./(dot(b,b)+1.); vec3 l=normalize(a*wa+b*wb+vec3(0,.02,0)); return sat(dot(N,l)*.85+.15)*1.5; }
`;
export const SHADOW = /* glsl */`
uniform sampler2D uSh; uniform mat4 uShM; uniform vec4 uRs[4],uRider[4],uRiderU[4];
// up to four riders, each with a quarter of one shadow picture. uShM turns the world so z points at the sun, uRs is where each rider stands in it
float riderShadow(vec3 wp,float bias){ vec3 p=(uShM*vec4(wp,1.)).xyz; float all=1.;
  for(int k=0;k<4;k++){ vec3 o=p-uRs[k].xyz; if(uRs[k].w<.5||abs(o.x)>1.48||abs(o.y)>1.48) continue; float z=(3.-o.z)/23.; if(z>.97||z<0.) continue; vec2 uv=o.xy/3.+.5,c=vec2(float(k&1),float(k>>1));
    #define AT(v) texture(uSh,(clamp(v,.004,.996)+c)*.5).r
    float z0=AT(uv); float ang=fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5)*6.283; float ca=cos(ang),sa=sin(ang); mat2 R=mat2(ca,sa,-sa,ca); float w=clamp((z-z0)*.21,.0025,.02); if(z0>.999) w=.006;
    float s=step(z-bias,AT(uv+R*vec2(.9,.1)*w))+step(z-bias,AT(uv+R*vec2(-.3,.75)*w))+step(z-bias,AT(uv+R*vec2(-.55,-.6)*w))+step(z-bias,AT(uv+R*vec2(.35,-.35)*w))+step(z-bias,AT(uv+R*vec2(-.1,.2)*w)); all=min(all,s*.2); }
  return all; }
// soft contact darkening under each of them
float contact(vec3 wp){ float q=1.; for(int k=0;k<4;k++){ vec3 v=wp-uRider[k].xyz; if(uRiderU[k].w<.5||dot(v,v)>9.) continue; vec3 o=v-uRiderU[k].xyz*clamp(dot(v,uRiderU[k].xyz),-.7,.7); float r2=dot(o,o),h=uRider[k].w; q*=1.-.62*exp(-r2*9.)*exp(-h*4.)-.30*exp(-r2*1.1)*exp(-h*1.2); } return q; }
`;
export const SNOW = /* glsl */`
vec3 snowLit(vec3 wp,vec3 N,vec3 Nf,float cav,vec3 lm,float fine){
  vec3 V=normalize(cameraPosition-wp); float nl=dot(Nf,uMoon); float w=sat((nl+.20)/1.20); vec3 sc=mix(mix(vec3(.30,.52,1.),vec3(1.,.58,.52),uRise),vec3(1.),smoothstep(-.12,.42,nl));
  vec3 moon=uMoonCol*lm.r*w*w*(.50+.50*w)*1.16*sc*mix(.72,1.,cav);
  vec3 amb=ambient(Nf)*lm.g*mix(.55,1.1,cav); amb+=uMoonCol*vec3(.35,.6,1.)*.035*lm.g;
  vec3 lam=uLampCol*lm.b*lampDir(wp,Nf)*mix(.6,1.,cav);
  vec3 c=vec3(.86,.89,.93)*(moon+amb+lam);
  vec3 H=normalize(V+uMoon); float gr=pow(1.-sat(dot(N,V)),3.); float sp=pow(sat(dot(normalize(mix(N,Nf,.6)),H)),40.); c+=uMoonCol*lm.r*sp*(.10+.9*gr)*.8;
  if(fine>.01){ vec2 q=wp.xz*.31+wp.y*.1; float g=texture(uNoise,q,-1.2).g; float gate=texture(uNoise,q*1.3+V.xz*1.9+V.y).b; float s=g*g*smoothstep(.50,.72,gate);
    if(uQ>1.5){ float g2=texture(uNoise,q*2.3+.37,-1.2).g,gt2=texture(uNoise,q*1.9-V.zx*2.7).b; s+=g2*g2*smoothstep(.54,.74,gt2)*.8; } else s*=1.4;
    c+=s*fine*(uMoonCol*lm.r*mix(11.,4.5,uRise)+uLampCol*lm.b*5.+uSkyUp*1.5); }
  return c; }
`;
export function tex(t,{wrap=true,srgb=false,aniso=4,mip=true}={}){ t.colorSpace=THREE.NoColorSpace; if(wrap){t.wrapS=t.wrapT=THREE.RepeatWrapping;} t.anisotropy=aniso; t.generateMipmaps=mip; t.minFilter=mip?THREE.LinearMipmapLinearFilter:THREE.LinearFilter; t.needsUpdate=true; return t; }
export function mat(vs,fs,o={}){ const {uniforms={},...r}=o; return new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:{...U,...uniforms},vertexShader:vs,fragmentShader:'out vec4 oC;\n'+fs,toneMapped:false,...r}); }
