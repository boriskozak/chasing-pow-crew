// How the rider stands, as plain numbers: 15 bones of 12 floats (rows of a 3x4 matrix), nothing allocated per frame.
// Body space: the bind body faces +x with its left side toward -z. Board space: +x is the toe side, -z is travel.
// 0 hips 1 waist 2 chest 3 head | 4 upper 5 fore 6 hand (front) | 7 8 9 (back) | 10 thigh 11 shin (front) | 12 13 (back) | 14 board and boots
export const BONES=15;
const sin=Math.sin,cos=Math.cos,sq=Math.sqrt,mix=(a,b,t)=>a+(b-a)*t,cl=(x,a=0,b=1)=>x<a?a:x>b?b:x;
export const BOOT=[[0,.118,-.27,.30],[0,.118,.27,-.16]]; // ankle joints over the board and how far each foot points out
export class Pose{
  constructor(J){ this.J=J;this.B=new Float32Array(BONES*12);this.L=new Float64Array(BONES*12);this.r=new Float64Array(9);this.a=new Float64Array(3);this.f0=new Float64Array(9);this.f1=new Float64Array(9);this.P0=new Float64Array(3);this.P1=new Float64Array(3);this.P2=new Float64Array(3);this.pl=new Float64Array(3);this.k=new Float64Array(3);this.key=new Float32Array(3); }
  // rotation = turn about y, then side lean about x, then bend about z
  rot(y,x,z){ const r=this.r,cy=cos(y),sy=sin(y),cx=cos(x),sx=sin(x),cz=cos(z),sz=sin(z);
    r[0]=cy*cz+sy*sx*sz;r[1]=-cy*sz+sy*sx*cz;r[2]=sy*cx; r[3]=cx*sz;r[4]=cx*cz;r[5]=-sx; r[6]=-sy*cz+cy*sx*sz;r[7]=sy*sz+cy*sx*cz;r[8]=cy*cx; }
  // bone i turns by r about its joint j, which sits at (x,y,z) in board space
  put(i,j,x,y,z){ const L=this.L,r=this.r,o=i*12;for(let k=0;k<3;k++){const a=r[k*3],b=r[k*3+1],c=r[k*3+2];L[o+k*4]=a;L[o+k*4+1]=b;L[o+k*4+2]=c;L[o+k*4+3]=(k==0?x:k==1?y:z)-a*j[0]-b*j[1]-c*j[2];} }
  at(i,j,out){ const L=this.L,o=i*12;for(let k=0;k<3;k++)out[k]=L[o+k*4]*j[0]+L[o+k*4+1]*j[1]+L[o+k*4+2]*j[2]+L[o+k*4+3];return out; }
  frame(F,ax,ay,az,px,py,pz){ let l=1/sq(ax*ax+ay*ay+az*az);ax*=l;ay*=l;az*=l;const d=px*ax+py*ay+pz*az;px-=d*ax;py-=d*ay;pz-=d*az;l=1/sq(px*px+py*py+pz*pz+1e-12);px*=l;py*=l;pz*=l;F[0]=ax;F[1]=ay;F[2]=az;F[3]=px;F[4]=py;F[5]=pz;F[6]=ay*pz-az*py;F[7]=az*px-ax*pz;F[8]=ax*py-ay*px; }
  seg(i,j0,j1,p0,p1,bp,pl){ const A=this.f0,B=this.f1,r=this.r;this.frame(A,j1[0]-j0[0],j1[1]-j0[1],j1[2]-j0[2],bp[0],bp[1],bp[2]);this.frame(B,p1[0]-p0[0],p1[1]-p0[1],p1[2]-p0[2],pl[0],pl[1],pl[2]);
    for(let a=0;a<3;a++)for(let b=0;b<3;b++)r[a*3+b]=B[a]*A[b]+B[3+a]*A[3+b]+B[6+a]*A[6+b];this.put(i,j0,p0[0],p0[1],p0[2]); }
  // two bones from h to e, the middle joint pushed toward pl; bp is that direction in the bind body
  reach(i,par,h,k,e,ex,ey,ez,bp){ const H=this.at(par,h,this.P0),K=this.P1,E=this.P2,pl=this.pl,l1=Math.hypot(k[0]-h[0],k[1]-h[1],k[2]-h[2]),l2=Math.hypot(e[0]-k[0],e[1]-k[1],e[2]-k[2]);
    let x=ex-H[0],y=ey-H[1],z=ez-H[2],d=sq(x*x+y*y+z*z);const L=cl(d,.2,(l1+l2)*.995);x/=d;y/=d;z/=d;E[0]=H[0]+x*L;E[1]=H[1]+y*L;E[2]=H[2]+z*L;const q=pl[0]*x+pl[1]*y+pl[2]*z;let a=pl[0]-q*x,b=pl[1]-q*y,c=pl[2]-q*z;const n=1/sq(a*a+b*b+c*c+1e-9);a*=n;b*=n;c*=n;
    const u=(l1*l1+L*L-l2*l2)/(2*l1*L),v=sq(Math.max(0,1-u*u));K[0]=H[0]+l1*(x*u+a*v);K[1]=H[1]+l1*(y*u+b*v);K[2]=H[2]+l1*(z*u+c*v);pl[0]=a;pl[1]=b;pl[2]=c;this.seg(i,h,k,H,K,bp,pl);this.seg(i+1,k,e,K,E,bp,pl); }
  // s: edge (-1 heel .. 1 toe), crouch 0..1, pitch, twist, arm, sw, look, air, br, m. root: 12 floats, rows of the board's place in the world
  solve(s,root){ const J=this.J,a=this.a,c=cl(s.crouch),te=cl(s.edge),he=cl(-s.edge),air=s.air||0,pl=this.pl;
    const yaw=.16+.10*c+s.twist*.30,bend=mix(.10,.52,c)-.10*he+.06*te,side=-s.pitch*.10;
    this.rot(yaw,side,-bend);this.put(0,J.pel,mix(-.045,-.175,c)-.05*he+.06*te,.945-.405*c-.02*te,.012*s.pitch-.015-.02*c);
    this.at(0,J.sp,a);this.rot(yaw+.20+s.twist*.30,side*1.3,-bend-mix(.07,.13,c)+.07*he-.03*te);this.put(1,J.sp,a[0],a[1],a[2]);
    this.at(1,J.ch,a);const cy=yaw+.42+s.twist*.55+.05*s.sw;this.rot(cy,side*1.5,-bend-mix(.12,.20,c)+.16*he-.05*te-.01*s.br);this.put(2,J.ch,a[0],a[1],a[2]);
    this.at(2,J.nk2,a);this.rot(1.34+s.look,0,-.10-.10*c);this.put(3,J.nk2,a[0]+.004,a[1]-.022,a[2]);
    const g=.010*s.br,am=s.arm||0;this.at(2,J.shF,a);pl[0]=-.35;pl[1]=-.9;pl[2]=-.15;
    this.reach(4,2,J.shF,J.elF,J.haF,a[0]+mix(.12,.17,c)+.10*te-.06*he,a[1]+mix(-.34,-.26,c)+.14*am+.16*air-.16*te+.08*he+g,a[2]-mix(.30,.38,c)-.05*am,EL);
    this.at(2,J.shB,a);pl[0]=-.75;pl[1]=-.55;pl[2]=.25;
    this.reach(7,2,J.shB,J.elB,J.haB,a[0]+mix(.17,.10,c)+.08*he-.12*te,a[1]+mix(-.36,-.24,c)+.20*am+.22*air+.14*te-.06*he-g,a[2]+mix(.27,.38,c)+.04*am,EL);
    for(let i=0;i<2;i++){const f=i?4:3;this.seg(i?9:6,i?J.haB:J.haF,i?J.fiB:J.fiF,this.at(i?8:5,i?J.haB:J.haF,this.P0),this.at(i?8:5,i?J.fiB:J.fiF,this.P1),UP,i?PB:PF);}
    for(let i=0;i<2;i++){const b=BOOT[i],t=b[3];pl[0]=cos(t)*(1-.0*c);pl[1]=.25;pl[2]=-sin(t)+(i?.10:-.10)*(1-c);this.reach(i?12:10,0,i?J.hipB:J.hipF,i?J.kneeB:J.kneeF,i?J.ankB:J.ankF,b[0]-.03,b[1],b[2],FW);}
    this.rot(0,0,0);this.put(14,ZERO,0,0,0);
    const L=this.L,B=this.B,R=root;for(let i=0;i<BONES;i++){const o=i*12;for(let r=0;r<3;r++){const x=R[r*4],y=R[r*4+1],z=R[r*4+2];for(let k=0;k<4;k++)B[o+r*4+k]=x*L[o+k]+y*L[o+4+k]+z*L[o+8+k];B[o+r*4+3]+=R[r*4+3];}}
    // how much of each simulated shape of the clothes: 0 standing, .5 carving, 1 deep
    this.key[0]=cl(1-c*2);this.key[1]=cl(c*2-1);return B; }
}
const EL=[-1,-.25,0],UP=[.35,.94,0],PF=[.2,.95,-.1],PB=[.2,.95,.1],FW=[1,0,0],ZERO=[0,0,0];
