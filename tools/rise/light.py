"""python3 light.py <out of dump.mjs> <picture.webp>: where the low sun and the sky reach, for every half metre of the run.
red: sun, soft where the shade is thrown from far. green: sky. Needs numpy, numba, Pillow."""
import sys,json,math,numpy as np
from numba import njit,prange
from PIL import Image
D,OUT=sys.argv[1:3];m=json.load(open(D+'/meta.json'));W,HH,HALF,S0,S1=m['W'],m['H'],m['half'],m['s0'],m['s1'];M=np.array(m['sun'])
fr=np.fromfile(D+'/frame.f64').reshape(HH,3);hm=np.fromfile(D+'/hm.f32','<f4').reshape(HH,W);T=np.fromfile(D+'/trees.f32','<f4').reshape(-1,9).astype(float);far=np.fromfile(D+'/far.f32','<f4').reshape(512,32)
T=T[np.abs(T[:,7])<HALF+75];x0,z0=T[:,0].min()-8,T[:,2].min()-8;gx,gz=int((T[:,0].max()-x0)/4)+3,int((T[:,2].max()-z0)/4)+3
c=((T[:,2]-z0)/4).astype(int)*gx+((T[:,0]-x0)/4).astype(int);k=np.argsort(c,kind='stable');T=T[k];st=np.zeros(gx*gz+1,np.int64);np.add.at(st,c[k]+1,1);st=np.cumsum(st)
r=np.random.default_rng(5);NB=r.random((1024,1024))
@njit(fastmath=True)
def occ(px,py,pz,dx,dy,dz,tmax,soft):
    hl=math.sqrt(dx*dx+dz*dz);v=1.;ux,uz=dx/hl,dz/hl;n=int(tmax*hl/3.)+1
    for lat in range(-1,2):
        last=-1
        for i in range(n):
            f=i*3.;X=px+ux*f-uz*lat*3.6;Z=pz+uz*f+ux*lat*3.6;a=int(math.floor((X-x0)/4.));b=int(math.floor((Z-z0)/4.))
            if a<0 or b<0 or a>=gx or b>=gz: continue
            c=b*gx+a
            if c==last: continue
            last=c
            for k in range(st[c],st[c+1]):
                tx,ty,tz,th,tr=T[k,0],T[k,1],T[k,2],T[k,3],T[k,4];along=(tx-px)*ux+(tz-pz)*uz;side=-(tx-px)*uz+(tz-pz)*ux
                if int(round(side/3.6))!=lat or along<-.5 or along>tmax*hl: continue
                t=max(along,0.)/hl;y=(py+dy*t-ty)/th
                if y>1.02 or y<-.05: continue
                wob=NB[int(abs((py+dy*t)*7+side*3))%1024,int(abs(k*37+along*2))%1024];saw=(y*th*1.55)%1.;q=tr*max(0.,1-max(y,.10))**.82*(1.08-.30*saw)+wob*.10
                if y<.07: q=.14
                e=(abs(side)-q)/(.07+t*soft)
                if e<1: w=min(1.,max(0.,(1-e)*.5));w=w*w*(3-2*w);v*=1-w*.97
    return v
@njit(parallel=True,fastmath=True)
def light(hm,fr):
    o=np.zeros((HH,W,2),np.float32);P=(S1-S0)/HH
    for j in prange(HH):
        ca,sa=math.cos(fr[j,2]),math.sin(fr[j,2])
        for i in range(W):
            d=(2*(i+.5)/W-1)*HALF;x=fr[j,0]-ca*d;z=fr[j,1]+sa*d;y=hm[j,i]+.03
            v=occ(x,y,z,M[0],M[1],M[2],78.,.018);t=.6
            for k in range(13):
                X=x+M[0]*t;Y=y+M[1]*t;Z=z+M[2]*t;jj=j+int(round((M[0]*sa+M[2]*ca)*t/P))
                if jj<0 or jj>=HH: break
                cc,cs=math.cos(fr[jj,2]),math.sin(fr[jj,2]);dd=-(X-fr[jj,0])*cc+(Z-fr[jj,1])*cs;u=(dd/HALF+1)*.5*W-.5
                if u<0 or u>=W-1: break
                ii=int(u);f=u-ii;g=(hm[jj,ii]*(1-f)+hm[jj,ii+1]*f-Y)/(.06+t*.03)
                if g>-1: v*=1-min(1.,max(0.,(g+1)*.5))*.9
                t*=1.34
            a=1.;ci,cj=int((x-x0)/4.),int((z-z0)/4.)
            for b in range(max(0,cj-1),min(gz,cj+2)):
                for c in range(max(0,ci-1),min(gx,ci+2)):
                    for k in range(st[b*gx+c],st[b*gx+c+1]): r=math.sqrt((T[k,0]-x)**2+(T[k,2]-z)**2)/(T[k,4]*1.25);a*=1-.62*math.exp(-r*r*1.3)-.25*math.exp(-r*r*9)
            o[j,i,0]=v;o[j,i,1]=a
    return o
lm=light(hm.astype(np.float64),fr);up=np.asarray(Image.fromarray(far).resize((W,HH),Image.BICUBIC));lm[...,0]*=np.clip(up,0,1);print(m['id'],'sun',lm[...,0].mean().round(3),'sky',lm[...,1].mean().round(3))
im=np.dstack([lm[...,0],lm[...,1],0*lm[...,0]]);Image.fromarray((np.clip(im,0,1)*255+.5).astype(np.uint8)).save(OUT,quality=int(sys.argv[3]) if len(sys.argv)>3 else 70,method=6)
