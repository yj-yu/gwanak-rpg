#!/usr/bin/env python3
"""단장(campus-dressing.js) 텍스처 만들기: python3 tools/dressing_tex.py <ambientCG 압축을 푼 폴더>
폴더 안에 x_<이름>/<이름>_1K-JPG_Color.jpg(잎은 _Opacity.jpg 도)가 있어야 한다. 이름과 출처는 tex/SOURCES.md '캠퍼스 단장'.
  tex/dress-ground.webp  1024x1024, 256px 이음매 없는 타일 16칸(왼쪽 위부터 LAYERS 순서). 게임이 칸마다 잘라 텍스처 배열로 올린다.
  tex/dress-leaf.webp    1024x768 알파. 1줄 잎 뭉치 카드(회양목, 철쭉, 주목, 사철), 2줄 이음매 없는 잎 면, 3줄 철쭉 꽃 카드, 꽃 면, 겨울 가지 카드, 가지 면"""
import sys,math,random
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
SRC=Path(sys.argv[1]);ROOT=Path(__file__).resolve().parent.parent;TEX=ROOT/'tex';N=256
LAYERS=['soil','ivy','leaf','gravel','mulch','paver','concrete','deck','worn','asphalt','stone','block','wallcon','louver','solar','roof']
def col(n,crop=None):
    im=Image.open(SRC/f'x_{n}'/f'{n}_1K-JPG_Color.jpg').convert('RGB')
    if crop:im=im.crop(crop)
    return im.resize((N,N),Image.Resampling.LANCZOS)
def grade(im,sat=1,mean=None,con=1,tint=(1,1,1)):
    a=np.asarray(im).astype(np.float32)/255;l=a@np.array([.3,.59,.11],np.float32);a=l[...,None]+(a-l[...,None])*sat
    m=a.mean((0,1),keepdims=True);a=m+(a-m)*con
    if mean is not None:a=a*(mean/float((a@np.array([.3,.59,.11])).mean()))
    return Image.fromarray((np.clip(a*np.array(tint),0,1)*255).astype(np.uint8))
def cutouts(n):
    """잎 사진 한 장에서 잎을 하나씩 잘라 낸다(불투명 덩어리마다)"""
    c=Image.open(SRC/f'x_{n}'/f'{n}_1K-JPG_Color.jpg').convert('RGB');o=Image.open(SRC/f'x_{n}'/f'{n}_1K-JPG_Opacity.jpg').convert('L')
    small=np.asarray(o.resize((128,128)))>100;seen=np.zeros_like(small);out=[]
    for j in range(128):
        for i in range(128):
            if not small[j,i] or seen[j,i]:continue
            st=[(j,i)];seen[j,i]=1;pts=[]
            while st:
                y,x=st.pop();pts.append((y,x))
                for y2,x2 in((y+1,x),(y-1,x),(y,x+1),(y,x-1)):
                    if 0<=y2<128 and 0<=x2<128 and small[y2,x2] and not seen[y2,x2]:seen[y2,x2]=1;st.append((y2,x2))
            if len(pts)<60:continue
            ys=[p[0] for p in pts];xs=[p[1] for p in pts];k=c.width/128
            b=[int(max(0,(min(xs)-1)*k)),int(max(0,(min(ys)-1)*k)),int(min(c.width,(max(xs)+2)*k)),int(min(c.height,(max(ys)+2)*k))]
            r=c.crop(b).convert('RGBA');r.putalpha(o.crop(b));out.append(r)
    return out
def recolor(leaf,base,v):
    """잎맥 명암만 남기고 종 색을 입힌다"""
    a=np.asarray(leaf).astype(np.float32);l=a[...,:3]@np.array([.3,.59,.11],np.float32);m=l[a[...,3]>128].mean() if (a[...,3]>128).any() else 128
    k=np.clip(l/m,.5,1.6)[...,None];a[...,:3]=np.clip(np.array(base)*v*(.35+.65*k),0,255);return Image.fromarray(a.astype(np.uint8),'RGBA')
def wrap_paste(img,l,x,y):
    W,H=img.size
    for dx in(-W,0,W):
        for dy in(-H,0,H):
            p=(int(x-l.width/2)+dx,int(y-l.height/2)+dy)
            if p[0]<W and p[1]<H and p[0]+l.width>0 and p[1]+l.height>0:
                t=Image.new('RGBA',img.size);t.paste(l,p);img.alpha_composite(t)
def soft_paste(img,l,x,y):
    t=Image.new('RGBA',img.size);t.paste(l,(int(x-l.width/2),int(y-l.height/2)));img.alpha_composite(t)
def needle(L,rng):
    im=Image.new('RGBA',(L,max(4,L//5)));d=ImageDraw.Draw(im);h=im.height
    d.polygon([(0,h/2),(L*.25,h*.12),(L*.8,h*.2),(L-1,h/2),(L*.8,h*.8),(L*.25,h*.88)],fill=(150,150,150,255));d.line([(0,h/2),(L,h/2)],fill=(205,205,205,255));return im
def build_leaves():
    ov=cutouts('LeafSet009');rng=random.Random(20261224);S=512
    # 종: 잎 길이(px, 512 기준), 폭 비, 색(RGB), 카드 잎 수
    SP=[('boxwood',34,.62,(104,132,62),300),('azalea',50,.45,(92,124,62),190),('yew',46,0,(58,92,54),420),('euonymus',62,.62,(84,118,58),150)]
    def leafimg(sp,shade):
        n,L,w,c,_=sp;L=int(L*rng.uniform(.75,1.15));j=[rng.uniform(.9,1.1),rng.uniform(.95,1.06),rng.uniform(.85,1.1)];cc=[c[i]*j[i] for i in range(3)]
        if n=='yew':l=needle(L,rng)
        else:
            l=rng.choice(ov);l=l.rotate(-90 if l.height>l.width else 0,expand=True);l=l.resize((L,max(4,int(L*w))),Image.Resampling.LANCZOS)
        return recolor(l,cc,shade).rotate(rng.uniform(0,360),expand=True,resample=Image.Resampling.BICUBIC)
    def card(sp,flowers=0):
        im=Image.new('RGBA',(S,S));d=ImageDraw.Draw(im);cx,cy=S/2,S*.58;tips=[]
        for k in range(15):
            a=-math.pi/2+(k-7)/7*2.0+rng.uniform(-.12,.12);r=S*rng.uniform(.30,.44)*(1 if abs(k-7)<6 else .8);tx,ty=cx+math.cos(a)*r,cy+math.sin(a)*r*.98
            d.line([(cx+math.cos(a)*20,cy+math.sin(a)*20),(tx,ty)],fill=(74,62,44,255),width=5);tips.append((tx,ty,a))
        for q in range(sp[4]):
            t=q/sp[4];tx,ty,a=rng.choice(tips);u=rng.random()**.6
            x=cx+(tx-cx)*u+rng.gauss(0,24);y=cy+(ty-cy)*u+rng.gauss(0,24)
            if not(26<x<S-26 and 26<y<S-26):continue
            soft_paste(im,leafimg(sp,.50+.62*t+.10*(1-y/S)),x,y)
        for q in range(flowers):
            tx,ty,a=rng.choice(tips);u=rng.uniform(.55,1.02);soft_paste(im,flower(),cx+(tx-cx)*u+rng.gauss(0,16),cy+(ty-cy)*u+rng.gauss(0,16))
        return im
    def flower():
        R=rng.randint(17,24);im=Image.new('RGBA',(R*2+2,R*2+2));d=ImageDraw.Draw(im);b=rng.choice([(196,98,142),(206,116,156),(182,84,126),(216,152,178)]);a0=rng.random()*6
        for k in range(5):
            a=a0+k*2*math.pi/5;x,y=R+math.cos(a)*R*.52,R+math.sin(a)*R*.52;v=rng.uniform(.86,1.08);d.ellipse([x-R*.46,y-R*.46,x+R*.46,y+R*.46],fill=tuple(int(min(255,c*v)) for c in b)+(255,))
        d.ellipse([R-R*.2,R-R*.2,R+R*.2,R+R*.2],fill=(150,46,92,255));return im
    def mass(sp,flowers=0):
        im=Image.new('RGBA',(S,S),tuple(int(c*.30) for c in sp[3])+(255,))
        n=int(S*S/(sp[1]**2*(.5 if sp[2] else .22))*3.4)
        for q in range(n):wrap_paste(im,leafimg(sp,.34+.72*q/n),rng.random()*S,rng.random()*S)
        for q in range(flowers):wrap_paste(im,flower(),rng.random()*S,rng.random()*S)
        return im
    def twig(full):
        im=Image.new('RGBA',(S,S),(46,40,32,255) if full else (0,0,0,0));d=ImageDraw.Draw(im)
        def br(x,y,a,l,w,dep):
            x2,y2=x+math.cos(a)*l,y+math.sin(a)*l;v=rng.uniform(.8,1.2);d.line([(x,y),(x2,y2)],fill=(int(112*v),int(92*v),int(74*v),255),width=max(2,int(w)))
            if dep:
                for k in range(3):br(x+(x2-x)*rng.uniform(.4,1),y+(y2-y)*rng.uniform(.4,1),a+rng.uniform(-.75,.75),l*.68,w*.66,dep-1)
        if full:
            for k in range(60):br(rng.random()*S,rng.random()*S,rng.uniform(-2.6,-.5),70,5,2)
        else:
            for k in range(9):br(S/2,S*.62,-math.pi/2+(k-4)/4*1.5,S*.16,8,3)
        for q in range(70 if full else 46):
            x,y=(rng.random()*S,rng.random()*S) if full else (S/2+rng.gauss(0,S*.17),S*.44+rng.gauss(0,S*.08));l=recolor(rng.choice(ov).resize((26,14)),(126,78,52),rng.uniform(.7,1.1)).rotate(rng.uniform(0,360),expand=True)
            (wrap_paste if full else soft_paste)(im,l,x,y)
        return im
    A=Image.new('RGBA',(1024,768))
    def put(im,cx,cy,opaque):
        if not opaque:
            # 투명한 곳에도 잎 색을 채워 밉맵 가장자리가 검게 번지지 않게
            a=np.asarray(im).astype(np.float32);al=a[...,3:]/255;m=(a[...,:3]*al).sum((0,1))/max(1,al.sum());b=im.filter(ImageFilter.GaussianBlur(10));ba=np.asarray(b).astype(np.float32);bg=np.where(ba[...,3:]>4,ba[...,:3],m*.8)
            a[...,:3]=a[...,:3]*al+bg*(1-al);im=Image.fromarray(a.astype(np.uint8),'RGBA')
        A.paste(im.resize((N,N),Image.Resampling.LANCZOS),(cx*N,cy*N))
    for i,sp in enumerate(SP):put(card(sp),i,0,False);put(mass(sp),i,1,True)
    put(card(SP[1],58),0,2,False);put(mass(SP[1],110),1,2,True);put(twig(False),2,2,False);put(twig(True),3,2,True)
    A.save(TEX/'dress-leaf.webp',quality=82,method=6,exact=True)
def build_ground():
    rng=random.Random(7);ims={}
    ims['soil']=grade(col('Ground106'),.75,.44,.9);ims['mulch']=grade(col('Ground048'),.8,.27);ims['gravel']=grade(col('Gravel023'),.7,.60,.9)
    def scatter(base,names,n,size,tone,sat):
        im=Image.open(SRC/f'x_{base}'/f'{base}_1K-JPG_Color.jpg').convert('RGBA').resize((768,768),Image.Resampling.LANCZOS);L=[l for k in names for l in cutouts(k)]
        for q in range(n):
            l=rng.choice(L);s=rng.uniform(*size)/max(l.size);l=l.resize((max(3,int(l.width*s)),max(3,int(l.height*s))),Image.Resampling.LANCZOS)
            a=np.asarray(l).astype(np.float32);v=rng.uniform(*tone)*(.65+.35*q/n);g=a[...,:3].mean(-1,keepdims=True);a[...,:3]=np.clip((g+(a[...,:3]-g)*sat)*v,0,255);wrap_paste(im,Image.fromarray(a.astype(np.uint8),'RGBA').rotate(rng.uniform(0,360),expand=True,resample=Image.Resampling.BICUBIC),rng.random()*768,rng.random()*768)
        return im.convert('RGB').resize((N,N),Image.Resampling.LANCZOS)
    ims['leaf']=grade(scatter('Ground023',['LeafSet030'],170,(60,105),(.6,1.0),.6),.8,.33);ims['ivy']=grade(scatter('Ground048',['LeafSet017'],420,(56,96),(.55,1.05),.9),.9,.26)
    ims['paver']=grade(col('PavingStones099'),.5,.52);ims['concrete']=grade(col('Concrete034'),.6,.62);ims['deck']=grade(col('Planks012'),.7,.36);ims['worn']=grade(col('Ground013'),.75,.42)
    a=Image.open(TEX/'asphalt.jpg').convert('RGB');ims['asphalt']=grade(a.resize((N,N),Image.Resampling.LANCZOS),.6,.36)
    ims['stone']=grade(col('Bricks089'),.45,.44,1.05);ims['block']=grade(col('Bricks066'),.4,.55);ims['wallcon']=grade(col('Concrete036'),.35,.56,.7)
    y,x=np.mgrid[0:N,0:N].astype(np.float32);r=np.random.default_rng(3)
    # 실외기 살: 16px 간격 가로 살, 칸 테두리
    s=(y%16)/16;v=.52+.34*np.clip(1-np.abs(s-.35)*2.6,0,1)-.22*(s>.72);v=np.where((x<8)|(x>N-9)|(y<8)|(y>N-9),.74,v)+r.normal(0,.012,(N,N));ims['louver']=Image.fromarray((np.clip(np.stack([v,v*1.005,v*.99],-1),0,1)*255).astype(np.uint8))
    # 태양광: 6x4 칸 셀, 은색 틀, 가는 전극선
    cx,cy=x%42.67,y%64;c=np.full((N,N,3),[.055,.085,.17],np.float32);c+=((cx%10.6)<1)[...,None]*.07;c=np.where(((cx<1.6)|(cy<1.6))[...,None],np.array([.42,.45,.5],np.float32),c);c=np.where(((x<5)|(x>N-6)|(y<5)|(y>N-6))[...,None],np.array([.72,.74,.76],np.float32),c);ims['solar']=Image.fromarray((np.clip(c+r.normal(0,.006,(N,N,1)),0,1)*255).astype(np.uint8))
    # 옥상 도막: 콘크리트 얼룩을 밝게, 재질 색은 정점색으로 곱한다
    ims['roof']=grade(col('Concrete036'),.0,.80,.45)
    A=Image.new('RGB',(1024,1024))
    for i,k in enumerate(LAYERS):A.paste(ims[k],(i%4*N,i//4*N))
    A.save(TEX/'dress-ground.webp',quality=80,method=6)
build_ground();build_leaves()
for f in('dress-ground.webp','dress-leaf.webp'):print(f,(TEX/f).stat().st_size)
