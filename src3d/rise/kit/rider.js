// The rider: a real body's proportions under simulated clothes. The cloth keeps its exact draped shape in three poses
// (standing, carving, deepest crouch) and blends between them before the bones move it, so it never collapses at a joint.
import * as THREE from 'three'; import {COMMON,SHADOW,mat} from './glsl.js'; import {Pose,BONES} from './pose.js';
const V3=THREE.Vector3;
const SK=`uniform vec4 uB[${BONES*3}]; uniform vec3 uMn,uMx,uKey; in vec4 aBI,aBW,aDS,aDD;
mat3x4 bones(){ mat3x4 m=mat3x4(0.); for(int i=0;i<4;i++){ int b=int(aBI[i]+.5)*3; float w=aBW[i]; m[0]+=uB[b]*w; m[1]+=uB[b+1]*w; m[2]+=uB[b+2]*w; } return m; }
uniform vec2 uBld;
vec4 shape(vec3 q){ vec3 p=mix(uMn,uMx,q); float k=smoothstep(.18,.55,p.y)*smoothstep(1.62,1.46,p.y); p.xz*=mix(vec2(1.),uBld,k); return vec4(p+(aDS.xyz*uKey.x+aDD.xyz*uKey.y)*uKey.z,1.); }`;
export class Rider{
  static body(j,buf){ const g=new THREE.BufferGeometry(),v=j.views,T={uint16:Uint16Array,int16:Int16Array,int8:Int8Array,uint8:Uint8Array},G=k=>new T[v[k][2]](buf,v[k][0],v[k][1]),A=(n,k,s,nm=true)=>g.setAttribute(n,new THREE.BufferAttribute(G(k),s,nm));
    A('position','pos',4);{const w=G('pos'),k=new Uint8Array(w.length/4);for(let i=0;i<k.length;i++)k[i]=w[i*4+3]>>8;g.setAttribute('aTk',new THREE.BufferAttribute(k,1,true));}
    A('aN0','nor',4);A('aNS','nS',4);A('aND','nD',4);A('aDS','dS',4);A('aDD','dD',4);A('uv','uv',2);A('aBI','bi',4,false);A('aBW','bw',4);g.setIndex(new THREE.BufferAttribute(G('idx'),1));
 return g; }
  constructor(j,g,tx,look){
    this.ps=new Pose(j.joints);this.uB={value:this.ps.B};this.root=new Float64Array(12);
    const un={uB:this.uB,uKey:{value:new V3(0,0,j.ds)},uMn:{value:new V3(...j.min)},uMx:{value:new V3(...j.max)},uN:{value:tx.n},uC:{value:tx.c},uX:{value:tx.x},uLm:{value:new V3()},uM:{value:tx.m},uBld:{value:new THREE.Vector2(...look.build)},uK:{value:look.k}};this.un=un;
    this.mesh=new THREE.Mesh(g,mat(SK+`in float aTk; in vec4 aN0,aNS,aND; out vec3 wp,vN; out vec2 vu; out float vA; void main(){ mat3x4 m=bones(); wp=shape(position.xyz)*m; float k=1.-uKey.x-uKey.y; vec4 n=aN0*k+aNS*uKey.x+aND*uKey.y; vN=vec4(n.xyz,0.)*m; vA=n.w; vu=uv; vec4 cp=viewMatrix*vec4(wp,1.); gl_Position=projectionMatrix*cp; cp.z-=aTk*.05; cp=projectionMatrix*cp; gl_Position.z=cp.z/cp.w*gl_Position.w; }`,
     COMMON+SHADOW+`in vec3 wp,vN; in vec2 vu; in float vA; uniform sampler2D uN,uC,uX,uM; uniform vec3 uLm,uK[5];
     void main(){ vec3 N0=normalize(vN); float bk=gl_FrontFacing?1.:0.; N0*=bk*2.-1.; vec3 n=texture(uN,vu).rgb; vec3 col=texture(uC,vu).rgb; col*=col; { vec3 m1=texture(uM,vec2(vu.x*.5,vu.y)).rgb; vec2 m2=texture(uM,vec2(vu.x*.5+.5,vu.y)).rg; float l=dot(col,vec3(.3,.6,.1)),s=m1.r+m1.g+m1.b+m2.r+m2.g; col=(col*max(0.,1.-s)+uK[0]*(l/.262)*m1.r+uK[1]*(l/.0363)*m1.g+uK[2]*(l/.139)*m1.b+uK[3]*(l/.52)*m2.r+uK[4]*(l/.46)*m2.g)/max(1.,s); } col*=mix(.22,1.,bk); vec2 x=texture(uX,vu).rg; float ao=n.b*vA; vec2 q=n.xy*2.-1.;
      vec3 dp1=dFdx(wp),dp2=dFdy(wp); vec2 d1=dFdx(vu),d2=dFdy(vu); vec3 a=cross(dp2,N0),b=cross(N0,dp1); vec3 T=a*d1.x+b*d2.x,B=a*d1.y+b*d2.y; float im=1./sqrt(max(max(dot(T,T),dot(B,B)),1e-20)); vec3 N=normalize(N0*max(.35,sqrt(max(0.,1.-dot(q,q))))+(T*q.x+B*q.y)*im*1.05);
      float gr=texture(uNoise,vu*9.).b,g2=texture(uNoise,vu*2.7+.3).r; float snow=smoothstep(.38,1.0,x.y*1.05+(gr-.5)*.5)*.6; snow=max(snow,step(.45,x.x)*smoothstep(.34,1.0,x.y*1.5+(g2-.5)*1.5+(gr-.5)*.8+(1.-n.b)*.6+.02)*.62); // powder rubbed into the cloth, thickest in the folds
 col=mix(col,vec3(.80,.85,.92),snow); float ro=mix(x.x,.75,snow);
      vec3 V=normalize(cameraPosition-wp); vec3 Ns=normalize(mix(N0,N,.85)); float nl=dot(Ns,uMoon),nv=sat(dot(N,V)); float sh=riderShadow(wp+N0*.018,.0042)*uLm.x; float wr=mix(.18,.35,snow); float d=sat((nl+wr)/(1.+wr));
      vec3 H=normalize(V+uMoon); float nh=sat(dot(N,H)),al=ro*ro,dn=nh*nh*(al*al-1.)+1.; float D=al*al/(3.14*dn*dn+1e-5); float F=.04+.96*pow(1.-sat(dot(V,H)),5.); float sp=min(D*F*.25/max(.25,nv*.8+.2),6.);
      vec3 c=col*(uMoonCol*d*sh*1.5+ambient(N)*uLm.y*(.35+.65*ao)*2.6); c+=uMoonCol*sp*sat(nl*4.)*sh; float fr=pow(1.-nv,3.);
      c+=(col*.5+.25)*fr*ao*(uSkyUp*1.3+uMoonCol*sh*mix(.9,2.6,uRise)*sat(dot(N,uMoon)*.8+.5)); c+=col*(.4+.6*ao)*mix(uMoonCol*vec3(.70,.82,1.),uSkyUp*1.1,uRise)*(.15+.30*sat(.6-N.y*.6)+.16*sat(dot(N,V)))*(.35+.65*uLm.x); 
      vec3 p0=uL0-wp,p1=uL1-wp; float r0=dot(p0,p0),r1=dot(p1,p1); vec3 l0=p0/sqrt(r0),l1=p1/sqrt(r1); float e0=9./(r0+2.2),e1=9./(r1+2.2); vec3 lam=uLampCol*(sat(dot(N,l0)*.85+.15)*e0+sat(dot(N,l1)*.85+.15)*e1); c+=lam*(col*ao+fr*.3); vec3 H0=normalize(V+l0); c+=uLampCol*e0*pow(sat(dot(N,H0)),mix(90.,8.,ro))*.35*(1.-ro*.6);
      float cloth=step(.45,ro); c+=uLampCol*uLm.z*col*ao*.25; oC=vec4(sq(fog(c,wp)),1.); }`,{uniforms:un,side:THREE.DoubleSide}));this.mesh.frustumCulled=false;
    this.depth=new THREE.Mesh(g,mat(SK+`void main(){ gl_Position=projectionMatrix*viewMatrix*vec4(shape(position.xyz)*bones(),1.); }`,`precision highp float; void main(){ oC=vec4(1.); }`,{uniforms:un,side:THREE.DoubleSide}));this.depth.frustumCulled=false;
  }
  // pos, fwd, up place the board; s says how the body rides it (src/pose.js). Nothing is allocated here.
  pose(pos,fwd,up,s,k=1){ const R=this.root,fx=fwd.x,fy=fwd.y,fz=fwd.z;let x=fy*up.z-fz*up.y,y=fz*up.x-fx*up.z,z=fx*up.y-fy*up.x;const l=1/Math.sqrt(x*x+y*y+z*z);x*=l;y*=l;z*=l;
    R[0]=x;R[4]=y;R[8]=z;R[1]=y*fz-z*fy;R[5]=z*fx-x*fz;R[9]=x*fy-y*fx;R[2]=-fx;R[6]=-fy;R[10]=-fz;R[3]=pos.x;R[7]=pos.y;R[11]=pos.z;if(k!==1)for(let i=0;i<12;i++)if(i%4<3)R[i]*=k;this.ps.solve(s,R);this.un.uKey.value.x=this.ps.key[0];this.un.uKey.value.y=this.ps.key[1]; }
}
