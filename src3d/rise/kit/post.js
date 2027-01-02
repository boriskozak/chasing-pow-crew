import * as THREE from 'three';
const VS=`out vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
// How big to draw. The scene gets the pixels its speed step allows, but never fewer than READ per CSS pixel: under that, trees and edges turn to blocks.
// The canvas itself stays as sharp as the screen (up to 2 million pixels) whatever the step, since the last pass is cheap.
export const READ=.8;
export function sizes(W,H,px){const D=devicePixelRatio||1,d=Math.min(D,Math.max(Math.sqrt(px/(W*H)),READ)),c=Math.max(d,Math.min(D,2,Math.sqrt(2e6/(W*H))));return{w:Math.round(W*d),h:Math.round(H*d),cw:Math.round(W*c),ch:Math.round(H*c)};}
export class Post{ constructor(r,squeezed=false){ this.r=r;const O=squeezed?'vec3 op(vec3 c){return c/max(1.-.5*max(c.r,max(c.g,c.b)),.02);}\n':'vec3 op(vec3 c){return c;}\n';this.cam=new THREE.Camera();const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));this.q=new THREE.Mesh(g);this.q.frustumCulled=false;this.sc=new THREE.Scene();this.sc.add(this.q);
   const M=(f,u,o={})=>new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:VS,fragmentShader:'precision highp float; in vec2 v; out vec4 oC;\n'+O+f,uniforms:u,depthTest:false,depthWrite:false,toneMapped:false,...o});
   this.dn=M(`uniform sampler2D t; uniform vec2 px; uniform float first,th; vec3 s(vec2 o){ vec3 c=texture(t,v+o*px).rgb; if(first>.5){ c=min(op(c),vec3(14.)); float l=max(c.r,max(c.g,c.b)); c*=max(l-th,0.)/max(l,.001); c/=1.+l*.12; } return c; } void main(){ oC=vec4((s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.25,1.); }`,{t:{value:null},px:{value:new THREE.Vector2()},first:{value:0},th:{value:2.1}});
   this.up=M(`uniform sampler2D t; uniform vec2 px; uniform float k; vec3 s(vec2 o){return texture(t,v+o*px).rgb;} void main(){ vec3 c=s(vec2(0))*4.+(s(vec2(1,0))+s(vec2(-1,0))+s(vec2(0,1))+s(vec2(0,-1)))*2.+s(vec2(1,1))+s(vec2(-1,1))+s(vec2(1,-1))+s(vec2(-1,-1)); oC=vec4(c/16.*k,1.); }`,{t:{value:null},px:{value:new THREE.Vector2()},k:{value:1}},{blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,transparent:true});
   this.fin=M(`uniform sampler2D t,b; uniform vec3 wb; uniform float T,ex,fade,bl,asp,big; uniform vec2 px;
    // the scene drawn small is blown up with a sharp curve instead of the browser's soft one, held between its neighbors so no halos
    vec3 up(vec2 uv,out vec3 n){ vec2 s=uv/px,c=floor(s-.5)+.5,f=s-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,m=(c+w2/w)*px,a=(c-1.)*px,z=(c+2.)*px;
      vec3 C=texture(t,m).rgb,A=texture(t,vec2(m.x,a.y)).rgb,B=texture(t,vec2(a.x,m.y)).rgb,D=texture(t,vec2(z.x,m.y)).rgb,E=texture(t,vec2(m.x,z.y)).rgb; float k=w.x*w.y,ka=w.x*w0.y,kb=w0.x*w.y,kd=w3.x*w.y,ke=w.x*w3.y; n=(A+B+D+E)*.25;
      vec3 r=(C*k+A*ka+B*kb+D*kd+E*ke)/(k+ka+kb+kd+ke); return clamp(r,min(C,min(min(A,B),min(D,E))),max(C,max(max(A,B),max(D,E)))); }

    vec3 aces(vec3 x){ x*=.72; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
    void main(){ vec3 c,n; if(big>1.04)c=up(v,n); else{ c=texture(t,v).rgb; n=(texture(t,v+vec2(px.x,0.)).rgb+texture(t,v-vec2(px.x,0.)).rgb+texture(t,v+vec2(0.,px.y)).rgb+texture(t,v-vec2(0.,px.y)).rgb)*.25; } c=op(c);n=op(n); c=max(c+clamp(c-n,-.08,.08)*.45,0.);
     c+=texture(b,v).rgb*bl; vec2 q=(v-.5)*vec2(min(asp,1.)*1.1+.25,1.); c*=1.-dot(q,q)*.85; c*=ex*wb;
     float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,1.10); c=aces(c); 
     // one grade: teal blue floor, clean warm top, a little more contrast
     l=dot(c,vec3(.2126,.7152,.0722)); c=mix(c,c*c*(3.-2.*c),.22); c+=vec3(-.004,.004,.016)*(1.-smoothstep(0.,.35,l)); c*=mix(vec3(1.),vec3(1.03,1.,.965),smoothstep(.45,1.,l)); c=max(c,0.);
     c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c)); float g=fract(sin(dot(gl_FragCoord.xy+T*61.,vec2(12.9898,78.233)))*43758.5453); c+=(g-.5)*.022*(1.-.6*l); oC=vec4(c*fade,1.); }`,{t:{value:null},b:{value:null},T:{value:0},ex:{value:1},wb:{value:new THREE.Vector3(1,1,1)},fade:{value:1},bl:{value:.55},asp:{value:1},big:{value:1},px:{value:new THREE.Vector2()}}); }
  size(w,h,levels,out=w){ this.fin.uniforms.big.value=out/w; if(this.w===w&&this.h===h&&this.m?.length===levels)return; for(const t of[this.rt,...(this.m||[])])t?.dispose();const f={type:THREE.UnsignedInt101111Type,format:THREE.RGBFormat},o={...f,depthBuffer:false};this.rt=new THREE.WebGLRenderTarget(w,h,{...f,samples:4});this.m=[];let a=w>>1,b=h>>1;for(let i=0;i<levels;i++){this.m.push(new THREE.WebGLRenderTarget(Math.max(a,2),Math.max(b,2),o));a>>=1;b>>=1;}this.w=w;this.h=h; }
  pass(m,t){this.q.material=m;this.r.setRenderTarget(t);this.r.render(this.sc,this.cam);}
  render(scene,cam,T){ const r=this.r;r.setRenderTarget(this.rt);r.clear();r.render(scene,cam);r.autoClear=false;let s=this.rt;this.m.forEach((t,i)=>{const u=this.dn.uniforms;u.t.value=s.texture;u.px.value.set(1/s.width,1/s.height);u.first.value=i?0:1;this.pass(this.dn,t);s=t;});for(let i=this.m.length-1;i>0;i--){const u=this.up.uniforms;u.t.value=this.m[i].texture;u.px.value.set(1/this.m[i].width,1/this.m[i].height);u.k.value=.95;this.pass(this.up,this.m[i-1]);}
   const u=this.fin.uniforms;u.t.value=this.rt.texture;u.b.value=this.m[0]?.texture;u.bl.value=this.m.length?.55:0;u.T.value=T%7;u.asp.value=this.w/this.h;u.px.value.set(1/this.w,1/this.h);this.pass(this.fin,null);r.autoClear=false; }
}
