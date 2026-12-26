#!/usr/bin/env python3
"""실내 표면 결 만들기(rooms-look.js 의 c.surf 가 읽는다): tex/in/<이름>.webp(색), <이름>-n.webp(빨강 초록 = 기울기, 파랑 = 거칠기)
  python3 tools/indoor_tex.py [이름 ...]    원본은 ambientCG 의 CC0 재질(1K)을 캐시 폴더로 받는다(GWIN_CACHE, 기본 /tmp/itex/zip). 무늬를 그려 넣은 것(비닐 타일, 도장, 천장판)은 원본 없음
끝에 rooms-look.js 의 SURF 표에 넣을 줄을 찍는다: 이름:[가로 m, 세로 m, 평균 밝기, 거칠기, 기울기 세기, 색 바꾸기]"""
import os,sys,subprocess,zipfile,math
from pathlib import Path
import numpy as np,cv2
ROOT=Path(__file__).resolve().parent.parent;OUT=ROOT/'tex'/'in';CACHE=Path(os.environ.get('GWIN_CACHE','/tmp/itex/zip'));OUT.mkdir(parents=True,exist_ok=True)
lin=lambda a:np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
srgb=lambda a:np.where(a<=.0031308,a*12.92,1.055*np.clip(a,1e-8,None)**(1/2.4)-.055)
LUM=np.array([.2126,.7152,.0722],np.float32)
def src(a,px,py=None):
    d=CACHE/a
    if not d.exists():
        z=CACHE/(a+'.zip');CACHE.mkdir(parents=True,exist_ok=True);subprocess.run(['curl','-sL','-m','120','-o',str(z),f'https://ambientcg.com/get?file={a}_1K-JPG.zip'],check=True);d.mkdir();zipfile.ZipFile(z).extractall(d)
    def g(k,c):
        im=cv2.imread(str(d/f'{a}_1K-JPG_{k}.jpg'),cv2.IMREAD_COLOR if c else cv2.IMREAD_GRAYSCALE);im=cv2.resize(im,(px,py or px),interpolation=cv2.INTER_AREA);return (im[:,:,::-1] if c else im).astype(np.float32)/255
    return lin(g('Color',1)).astype(np.float32),(g('NormalGL',1)[:,:,:2]*2-1),g('Roughness',0)
def noise(h,w,cell,seed):
    """이어지는 값 소음 0~1"""
    r=np.random.default_rng(seed);gh,gw=max(1,round(h/cell)),max(1,round(w/cell));g=r.random((gh,gw)).astype(np.float32);g=np.pad(g,((2,2),(2,2)),'wrap');b=cv2.resize(g,(round((gw+4)*w/gw),round((gh+4)*h/gh)),interpolation=cv2.INTER_CUBIC);y,x=round(2*h/gh),round(2*w/gw);return np.clip(b[y:y+h,x:x+w],0,1)
def fbm(h,w,cell,seed,n=4):
    o=np.zeros((h,w),np.float32);a=1;s=0
    for k in range(n):o+=noise(h,w,cell/2**k,seed+k)*a;s+=a;a*=.55
    return o/s
def slope(H,mm):
    """높이(mm)를 기울기 그림으로. mm 는 한 점의 크기"""
    dx=(np.roll(H,-1,1)-np.roll(H,1,1))/(2*mm);dy=(np.roll(H,-1,0)-np.roll(H,1,0))/(2*mm);l=np.sqrt(dx*dx+dy*dy+1);return np.stack([-dx/l,dy/l],-1).astype(np.float32)
def grid(h,w,nx,ny,joint,mm,shift=0,soft=1.):
    """nx x ny 판의 줄눈: 0 줄눈, 1 판. shift 는 줄마다 어긋남(칸 비율). 판 번호도"""
    x=(np.arange(w)+.5)/w*nx;y=(np.arange(h)+.5)/h*ny;X,Y=np.meshgrid(x,y);r=np.floor(Y);X=X+shift*(r%2);cx=np.floor(X)%nx;pw,ph=w/nx*mm,h/ny*mm
    d=np.minimum(np.minimum(X-np.floor(X),1-(X-np.floor(X)))*pw,np.minimum(Y-r,1-(Y-r))*ph);return np.clip((d-joint/2)/(mm*soft)+.5,0,1).astype(np.float32),(cx+r*nx).astype(int)
def tones(ids,amp,seed):
    r=np.random.default_rng(seed);t=1+(r.random(ids.max()+1)-.5)*2*amp;return t[ids].astype(np.float32)[...,None]
def gray(c,k=1.):
    l=(c@LUM)[...,None];return c*(1-k)+l*k
S={}
def surf(name,size,normal=1.,tint=0,q=84,qn=84):
    def deco(f):S[name]=(size,normal,tint,q,qn,f);return f
    return deco
@surf('terrazzo',(.9,.9),.25)
def f():
    c,n,r=src('Terrazzo013',1024);c=gray(c,.35)*np.array([.93,.92,.88]);return c,n*.3,.24+.10*fbm(1024,1024,300,3)
@surf('vinyl',(1.8,1.8),.25,1)
def f():
    P=1024;m,i=grid(P,P,4,4,.7,1800/P);v=fbm(P,P,90,5,5);w=np.abs(fbm(P,P,140,9,5)-.5)*2;c=np.ones((P,P,3),np.float32)*np.array([.66,.62,.54]);k=.93+.16*(v-.5)*2-.10*np.clip(1-w*9,0,1);k*=1-.05*(noise(P,P,3,11)>.86)
    return c*k[...,None]*tones(i,.03,2)*(.72+.28*m[...,None]),slope(m*.15,1800/P),.30+.12*fbm(P,P,240,12)+.25*(1-m)
@surf('deco-oak',(.912,1.828),.5)
def f():
    W,H=512,1024;c=np.zeros((H,W,3),np.float32);h=np.ones((H,W),np.float32);r=np.random.default_rng(7);A=[src(a,1024)[0] for a in('Wood048','Wood049')];pw=W/6;L=H//2
    for i in range(6):
        x0,x1=round(i*pw),round((i+1)*pw);o=int(H*((i*.37)%1))
        for j in range(2):
            t=A[int(r.random()<.3)];ph=round(152/800*1024);y=int(r.integers(0,1024-ph));p=np.roll(t[y:y+ph],int(r.integers(0,1024)),1);p=cv2.resize(p,(L,x1-x0),interpolation=cv2.INTER_AREA);p=p[:,::-1] if r.random()<.5 else p;p=np.rot90(p).copy()
            p=p/(p.mean((0,1))+1e-6)*np.array([.36,.225,.118]);p=np.clip(1+(p/p.mean((0,1))-1)*.75,0,3)*p.mean((0,1))*(1+(r.random()-.5)*.30);y0=(o+j*L)%H;ys=(np.arange(L)+y0)%H;c[ys,x0:x1]=p;h[ys[0],x0:x1]=0
        h[:,x0]=0
    c*=(.45+.55*h[...,None]);return c,slope(cv2.GaussianBlur(h,(3,3),.6)*.35,1.78),.40+.10*fbm(H,W,200,3)
@surf('oak',(1.8,1.8),.6)
def f():
    c,n,r=src('WoodFloor051',1024);return c*np.array([.94,.96,.98]),n,.30+(r-r.mean())*.8
@surf('maple',(1.8,1.8),.5)
def f():
    c,n,r=src('WoodFloor062',1024);return c,n,.24+(r-r.mean())*.8
@surf('carpet',(.6,.6),1.,1,80)
def f():
    c,n,r=src('Carpet012',512);return gray(c)/gray(c).mean()*.30,n,np.full((512,512),.97)
@surf('carpet-tile',(1.0,1.0),1.,1,80)
def f():
    P=1024;c,n,r=src('Carpet012',P);c=gray(c)/gray(c).mean()*.30;s=1+.16*(noise(P,1,6,3)-.5)*2;m,i=grid(P,P,2,2,1.2,1000/P);X=c.copy();N=n.copy();H=P//2;line=(1+.20*(noise(H,1,5,8)[:,:1]-.5)*2)[...,None]
    for a,b in((0,0),(1,1)):X[a*H:(a+1)*H,b*H:(b+1)*H]*=line
    for a,b in((0,1),(1,0)):X[a*H:(a+1)*H,b*H:(b+1)*H]*=line.transpose(1,0,2)
    return X*(.80+.20*m[...,None])*tones(i,.04,4),N,np.full((P,P),.97)
@surf('porcelain',(1.2,1.2),.4,1)
def f():
    P=768;m,i=grid(P,P,2,2,3,1200/P);v=fbm(P,P,120,21,5);c=np.array([.55,.53,.49])*(.92+.16*v[...,None])*(1+.06*(noise(P,P,2.2,4)[...,None]-.5));c=c*tones(i,.02,6);g=np.array([.33,.32,.30]);return c*m[...,None]+g*(1-m[...,None]),slope(m*.6,1200/P),.20*m+.7*(1-m)+.06*v
@surf('marble',(1.8,1.8),.3,1)
def f():
    P=1024;c,n,r=src('Marble012',P);m,i=grid(P,P,2,2,2,1800/P);return c*(.55+.45*m[...,None])*tones(i,.02,3),slope(m*.4,1800/P),.14*m+.6*(1-m)+.05*fbm(P,P,200,5)
@surf('granite',(1.2,1.2),.4,1)
def f():
    P=1024;c,n,r=src('Granite002A',P);m,i=grid(P,P,2,2,3,1200/P);return gray(c,.5)*.80*(.45+.55*m[...,None])*tones(i,.035,9),slope(m*.6,1200/P)+n*.15,.30*m+.8*(1-m)+.1*(r-r.mean())
@surf('conc',(1.8,1.8),.5,1)
def f():
    c,n,r=src('Concrete034',768);return gray(c,.6)/c.mean()*.34,n,np.clip(.62+(r-r.mean()),.3,1)
@surf('conc-form',(1.8,1.8),.8,1)
def f():
    P=1024;mm=1800/P;c,n,r=src('Concrete042A',P);c=gray(c,.75);c=c/c.mean()*.30;m,i=grid(P,P,1,2,3,mm,0,1.5);h=m*1.2;y,x=np.mgrid[0:P,0:P]*mm;hole=np.zeros((P,P),np.float32)
    for hx in(300,900,1500):
        for hy in(225,675,1125,1575):d=np.hypot(x-hx,y-hy);hole=np.maximum(hole,np.clip((13-d)/mm+.5,0,1))
    c=c*(.62+.38*m[...,None])*tones(i,.05,8)*(1-.42*hole[...,None]);return c,n+slope(h-hole*5,mm),np.clip(.70+(r-r.mean())*.6,.4,1)
@surf('epoxy',(2.4,2.4),.2,1,80)
def f():
    P=256;v=fbm(P,P,80,31);return np.ones((P,P,3),np.float32)*.45*(.95+.10*v[...,None]),slope(fbm(P,P,26,7)*.5,2400/P),.15+.10*v
@surf('rubber',(.75,.75),.6,1)
def f():
    c,n,r=src('Rubber001',512);return gray(c)/c.mean()*.16*.6+.16*.4,n,np.full((512,512),.82)
@surf('tile-white',(1.,1.),.8,1)
def f():
    c,n,r=src('Tiles107',512);return c,n,np.clip(r,.1,1)
@surf('tile-pool',(1.,1.),.8,1)
def f():
    c,n,r=src('Tiles132A',512);return c,n,np.clip(r,.1,1)
@surf('paint',(.6,.6),.5,1,80,80)
def f():
    P=256;h=fbm(P,P,7,41,3);return np.ones((P,P,3),np.float32)*.76*(.985+.03*fbm(P,P,60,43)[...,None]),slope(h*.22,600/P),.72+.08*h
@surf('plaster',(1.2,1.2),.7,1)
def f():
    c,n,r=src('Plaster001',512);return gray(c,.5)/c.mean()*.62,n,np.clip(r,.6,1)
@surf('brick',(1.25,1.25),1.,1)
def f():
    c,n,r=src('Bricks051',1024);return c*np.array([.86,.80,.80]),n,np.clip(r,.5,1)
@surf('brick-white',(1.05,1.05),1.,1)
def f():
    c,n,r=src('Bricks060',768);return c,n,np.clip(r,.45,1)
def veneer(P,k):
    c,n,r=src('Wood058',P//k);return np.concatenate([c if j%2==0 else c[:,::-1] for j in range(k)],1)
@surf('wood-panel',(1.2,1.2),.5,1)
def f():
    P=1024;mm=1200/P;c,n,r=src('Wood058',512);w=P//3+1;t=cv2.resize(c,(w,w),interpolation=cv2.INTER_AREA);rows=np.concatenate([np.concatenate([t if j%2==0 else t[:,::-1] for j in range(3)],1)[:, :P]]*3,0)[:P];m,i=grid(P,P,1,1,4,mm);return rows*(.25+.75*m[...,None]),slope(m*2,mm),.42+.10*fbm(P,P,200,5)
@surf('wood-slat',(.4,.4),1.,1)
def f():
    P=512;mm=400/P;c,n,r=src('Wood058',P);x=(np.arange(P)+.5)*mm;u=x%50;h=np.clip(np.minimum(u-1,31-u)/1.2,0,1);h=np.tile(h.astype(np.float32),(P,1));t=1+(np.random.default_rng(3).random(8)-.5)*.16;c=c*np.repeat(t,64)[None,:,None]*(.035+.965*h[...,None]);return c,slope(h*3,mm)*.9,.45*h+.95*(1-h)
@surf('wood-perf',(.512,.512),1.,1)
def f():
    P=512;mm=1.;c,n,r=src('Wood058',P);x=np.arange(P)+.5;u=np.abs((x%32)-16);h=np.tile(np.clip((u-1.6)/1.,0,1).astype(np.float32),(P,1));return c*(.10+.90*h[...,None]),slope(h*2.5,mm),.45*h+.95*(1-h)
@surf('felt',(.8,.8),.6,1,80)
def f():
    c,n,r=src('Fabric034',512);return gray(c)/c.mean()*.40,n,np.full((512,512),.96)
@surf('fabric',(.35,.35),.9,1,80)
def f():
    c,n,r=src('Fabric030',512);return gray(c)/c.mean()*.36,n,np.full((512,512),.92)
@surf('stone',(1.2,1.2),.4,1)
def f():
    P=1024;c,n,r=src('Travertine009',P);m,i=grid(P,P,1,2,3,1200/P);return c*(.5+.5*m[...,None])*tones(i,.04,5),slope(m*.8,1200/P)+n*.3,.34*m+.8*(1-m)
@surf('ceil-tile',(.6,.6),.8,1)
def f():
    P=768;mm=600/P;m,i=grid(P,P,2,1,1.6,mm,0,1.6);r=np.random.default_rng(5);h=np.zeros((P,P),np.float32)
    for _ in range(1500):x,y=r.integers(0,P,2);cv2.circle(h,(int(x),int(y)),int(r.integers(0,3)),1,-1,cv2.LINE_AA)
    for _ in range(420):
        x,y=r.random(2)*P;a=r.normal(0,.9);p=[(x,y)]
        for k in range(int(r.integers(2,6))):a+=r.normal(0,.6);x+=math.cos(a)*r.uniform(3,8);y+=math.sin(a)*r.uniform(3,8);p.append((x,y))
        cv2.polylines(h,[np.array(p,np.float32).astype(np.int32)],False,1.,int(r.integers(1,3)),cv2.LINE_AA)
    h=h*np.clip(m*1.0,0,1)*(cv2.GaussianBlur(m,(0,0),5)>.96);k=.80*(1-.45*h)*(.60+.40*m)*(.985+.03*fbm(P,P,200,3));return np.ones((P,P,3),np.float32)*np.array([1,.99,.965])*k[...,None],slope(cv2.GaussianBlur(m,(0,0),1.2)*1.2-cv2.GaussianBlur(h,(0,0),.7)*.9,mm),np.full((P,P),.94)
@surf('ceil-600',(2.4,2.4),.8,1)
def f():
    P=1024;mm=2400/P;m,i=grid(P,P,4,4,24,mm);g=np.random.default_rng(6);c0,n0,_=src('OfficeCeiling001',1024);s=noise(P,P,1.6,7);h=(s>.80).astype(np.float32);k=.78*(1-.26*h*m)*(.985+.03*fbm(P,P,300,4))*(.97+.03*m);e=np.abs(m-.5)<.45;k=k*(1-.45*e);bar=np.array([.82,.82,.81]);c=np.ones((P,P,3),np.float32)*k[...,None];c=c*m[...,None]+bar*(1-m[...,None])*(1-.35*e[...,None]);return c,slope(-m*4,mm)*.4,.92*m+.45*(1-m)
@surf('ceil-metal',(1.2,1.2),.6,1)
def f():
    P=512;mm=1200/P;m,i=grid(P,P,2,2,3,mm);y,x=np.mgrid[0:P,0:P]*mm;d=((np.sin(x/6*math.pi)*np.sin(y/6*math.pi))>.55).astype(np.float32)*(m>.99);return np.ones((P,P,3),np.float32)*.74*((1-.10*d)*(.55+.45*m))[...,None],slope(m*1.5,mm),np.full((P,P),.42)
def main():
    want=sys.argv[1:] or list(S);rows=[];tot=0
    for k in want:
        size,normal,tint,q,qn,f=S[k];c,n,r=f();h,w=c.shape[:2];r=np.broadcast_to(np.asarray(r,np.float32),(h,w));n=np.clip(np.asarray(n,np.float32),-1,1)
        a=(srgb(np.clip(c,0,1))*255+.5).astype(np.uint8);b=np.dstack([n*.5+.5,np.clip(r,0,1)]);b=(b*255+.5).astype(np.uint8)
        cv2.imwrite(str(OUT/f'{k}.webp'),a[:,:,::-1],[cv2.IMWRITE_WEBP_QUALITY,q]);cv2.imwrite(str(OUT/f'{k}-n.webp'),b[:,:,::-1],[cv2.IMWRITE_WEBP_QUALITY,qn])
        z=(OUT/f'{k}.webp').stat().st_size+(OUT/f'{k}-n.webp').stat().st_size;tot+=z;L=float((np.clip(c,0,1)@LUM).mean());rows.append(f'"{k}":[{size[0]},{size[1]},{L:.3f},{float(r.mean()):.2f},{normal},{tint}]');print(f'{k:12s} {w}x{h} {z//1024}KB 밝기 {L:.2f}')
    print('합계',tot//1024,'KB');print(',\n'.join(rows))
if __name__=='__main__':main()
