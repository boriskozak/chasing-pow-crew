# packs the race's pictures: smaller copies of the shared kit's, and the sheet that says which part of the rider is jacket, pants, helmet or board.
# usage: python3 tools/rise/assets.py <kit assets folder> <docs/img/rise>
import sys,os,gzip,numpy as np; from PIL import Image
K,O=sys.argv[1:3]
for n,q,sz in [('bough',80,0),('bough_a',75,0),('noise',74,0),('rider_c',80,0),('rider_n',78,0),('rider_x',72,0),('snow_near',74,0),('snow_slope',70,0),('rise/pano_a',76,0),('rise/pano_b',76,0)]:
    im=Image.open(f'{K}/{n}.webp').convert('RGB'); im.save(f'{O}/{os.path.basename(n)}.webp',quality=q,method=6); print(n,im.size,os.path.getsize(f'{K}/{n}.webp')//1024,'->',os.path.getsize(f'{O}/{os.path.basename(n)}.webp')//1024)
b=open(f'{K}/rider.bin','rb').read(); b=gzip.decompress(b) if b[:2]==b'\x1f\x8b' else b; open(f'{O}/rider.bin','wb').write(gzip.compress(b,9,mtime=0)); print('rider.bin',os.path.getsize(f'{O}/rider.bin')//1024)
open(f'{O}/rider.json','w').write(open(f'{K}/rider.json').read())
c=np.asarray(Image.open(f'{K}/rider_c.webp').convert('RGB')).astype(float)/255; x=np.asarray(Image.open(f'{K}/rider_x.webp').convert('RGB')).astype(float)/255
H,W,_=c.shape; r,g,bl=c[...,0],c[...,1],c[...,2]; mx=c.max(2); mn=c.min(2); sat=(mx-mn)/(mx+1e-3); on=mx>.08
v,u=np.mgrid[0:H,0:W]; v=v/H;u=u/W
top=(u<.30)&(v>.943); base=(u<.268)&(v>.79)&(v<.856); brd=top|base
org=on&(r>bl*1.8)&(r>.45)&~brd; nav=on&(bl>r*1.18)&(mx<.5)&~brd; rough=x[...,0]
pan=on&~org&~nav&~brd&(mx>.34)&(mx<.62)&(r>=bl*1.06)&(r<bl*1.5); hel=on&~brd&(mn>.62)
race=(top&(r>bl*1.8)&(r>.4))|(base&on)
def grow(m): # fill the gutters so shrinking never mixes in black
    m=m.astype(float); w=on.astype(float); a=m*w
    for _ in range(4):
        s=sum(np.roll(a,d,(0,1)) for d in [(1,0),(-1,0),(0,1),(0,-1)]); t=sum(np.roll(w,d,(0,1)) for d in [(1,0),(-1,0),(0,1),(0,-1)]); f=(w<.5)&(t>.5); a=np.where(f,s/np.maximum(t,1),a); w=np.where(f,1.,w)
    return a
L=.3*r*r+.6*g*g+.1*bl*bl
for n,m in [('jacket',org),('second',nav),('pants',pan),('helmet',hel),('race',race)]: print(n,round(m.mean(),3),'mean light',round(float(L[m].mean()),4))
A=np.dstack([grow(org),grow(nav),grow(pan)]);B=np.dstack([grow(hel),grow(race),0*A[...,0]])
im=Image.new('RGB',(1024,512)); im.paste(Image.fromarray((A*255).astype('uint8')).resize((512,512),Image.BOX),(0,0)); im.paste(Image.fromarray((B*255).astype('uint8')).resize((512,512),Image.BOX),(512,0)); im.save(f'{O}/rider_m.webp',quality=82,method=6); print('rider_m',os.path.getsize(f'{O}/rider_m.webp')//1024)
