import * as THREE from 'three'; import {COMMON,mat} from './glsl.js';
// mid: the compass way the run mostly points. The mountains were painted with the sun to the left, so they are drawn mirrored, and they repeat behind you
export function makeSky(a,b,mid=0){ const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,1,3,-1,1,-1,3,1]),3));
  const m=new THREE.Mesh(g,mat(`out vec3 vd; uniform mat4 uIV; void main(){ gl_Position=vec4(position.xy,.99999,1.); vec4 p=uIV*vec4(position.xy,1.,1.); vd=p.xyz/p.w; }`,
  COMMON+`in vec3 vd; uniform sampler2D uA,uB; uniform vec2 uMid;
  float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  void main(){ vec3 d=normalize(vd); float el=asin(d.y)*57.2958, az=-atan(d.x*uMid.x+d.z*uMid.y,d.x*uMid.y-d.z*uMid.x)*57.2958-11.; vec2 uv=vec2(az/180.+.5,(el+15.)/40.); uv.y=clamp(uv.y,.002,.998);
    float up=sat(d.y*1.6); vec3 sky=mix(uFogCol*1.25,uSkyTop,pow(up,.55)); float m=max(dot(d,uMoon),0.); sky+=uFogGlow*(.28*pow(m,5.)+.9*pow(m,40.));
    vec2 cp=d.xz/(d.y+.16); float c1=texture(uNoise,cp*.10+vec2(uTime*.0012,0.)).r, c2=texture(uNoise,cp*.27+vec2(uTime*.002,.3)).r; float cl=smoothstep(.40,.78,c1*.70+c2*.36)*smoothstep(.02,.16,d.y); float mw=exp(-pow(dot(d,normalize(vec3(.62,-.30,.52)))*3.2,2.))*(.35+.9*texture(uNoise,vec2(az,el)*.0186).b); sky+=vec3(.55,.62,.85)*mw*.055*(1.-uRise);
    vec2 sp=vec2(az,el)*3.1; vec2 ip=floor(sp); vec2 f=fract(sp)-.5; float r=h21(ip); vec2 o=vec2(h21(ip+7.),h21(ip+13.))-.5; float st=smoothstep(.075+.05*r,0.,length(f-o*.7))*step(.86,r)*(.16+3.2*pow(h21(ip+3.),7.)); st*=.75+.25*sin(uTime*3.+r*90.);
    sky+=vec3(.75,.85,1.)*(1.-uRise)*st*(1.-cl)*smoothstep(.03,.25,d.y)*1.1;
    vec3 cc=uFogCol*1.5+uMoonCol*(.03+.34*pow(m,3.)+.20*pow(sat(c2*1.5-.25),2.)*(1.-cl*.45)); sky=mix(sky,cc,cl*.80);
    sky+=uMoonCol*smoothstep(.99962,.99975,m)*mix(9.,14.,uRise);
    vec3 a=texture(uA,uv).rgb,b=texture(uB,uv).rgb; float dist=exp(b.r*3.3524)*700.; vec3 alb=mix(vec3(.045,.05,.065)*(.6+b.b*.9),vec3(.84,.88,.95),a.b);
    vec3 c=alb*(uMoonCol*a.r*a.r*mix(1.75,2.7,uRise)+uSkyUp*a.g*a.g*1.35); float L=dist*.30; float ff=1.-exp(-L*uFog.x*.40-max(0.,-el+1.)*.020); c=mix(c,fogAt(d)*1.08,sat(ff)); 
    c=mix(c,fogAt(d)*1.15,smoothstep(2.,-9.,el)*.55); oC=vec4(sq(mix(sky,c,smoothstep(.15,.85,b.g)*step(el,24.5))),1.); }`,{uniforms:{uA:{value:a},uB:{value:b},uMid:{value:new THREE.Vector2(Math.cos(mid*Math.PI/180),Math.sin(mid*Math.PI/180))},uIV:{value:new THREE.Matrix4()}},depthWrite:false}));
  m.frustumCulled=false;m.renderOrder=50;m.onBeforeRender=(r,s,cam)=>{const e=m.material.uniforms.uIV.value;e.copy(cam.matrixWorld);e.elements[12]=e.elements[13]=e.elements[14]=0;e.multiply(cam.projectionMatrixInverse);m.material.uniformsNeedUpdate=true;};return m; }
