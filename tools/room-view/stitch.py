#!/usr/bin/env python3
"""창밖 그림 잇기: python3 tools/room-view/stitch.py <조각 폴더> [이름 ...]
조각은 캠퍼스에서 창 밖 자리마다 찍은 정사각 그림이다. 같은 자리, 같은 순간을 하늘 검정(-b)과 회색(-w)으로 두 번 찍어, 두 장의 차이로 하늘을 비운다.
결과 tex/view/<이름>-day.webp(투명한 하늘), <이름>-night.webp. 방위와 고도가 고른 격자(정거원통)이고 kwanjeong-vista.js 의 VIEWS 와 같은 범위를 쓴다. 자리와 각도는 shots.json"""
import sys,json,math
from pathlib import Path
import numpy as np,cv2
from PIL import Image
HERE=Path(__file__).resolve().parent;OUT=HERE.parent.parent/'tex'/'view'
# 이름: (방위 시작, 폭, 고도 아래, 위, 낮 그림 폭, 밤 그림 폭, [(조각 이름 앞부분, 이 조각을 쓰는 방위 범위)])
VIEWS={'3a':(-40,174,-42,64,2048,768,[('lib',None)]),
       '8a':(40,360,-42,18,4096,1536,[('kje',(40,54)),('kjs',(54,226.8)),('kjn',(226.8,400))])}   # 옥상정원도 8a 그림을 쓴다
def group(shots,key):return [s for s in shots if s['name'].rstrip('0123456789')==key]
def layer(src,shots,t,az,el):
    """한 자리에서 찍은 조각들을 방위, 고도 격자로 편다. 돌려주는 것: 색(하늘 뺀 값에 투명도를 곱한 것), 투명도, 무게"""
    ce=np.cos(el);d=np.stack([np.sin(az)*ce,np.sin(el),-np.cos(az)*ce],-1);C=np.zeros(d.shape,np.float32);A=np.zeros(d.shape[:2],np.float32);W=np.zeros(d.shape[:2],np.float32)
    for s in shots:
        b,w=(cv2.imread(str(src/f"{t}-{s['name']}-{k}.png")) for k in 'bw')
        if b is None or w is None:print('없음',t,s['name']);continue
        b=b.astype(np.float32);w=w.astype(np.float32);n=b.shape[0];a=1-np.clip((w-b).max(2)/BG[t],0,1)
        y,p=math.radians(s['az']),math.radians(s.get('pitch',-12));f=np.array([math.cos(p)*math.sin(y),math.sin(p),-math.cos(p)*math.cos(y)]);r=np.array([math.cos(y),0,math.sin(y)]);u=np.cross(r,f)
        z=d@f;k=1/math.tan(math.radians(s['fov']/2));X=np.where(z>.05,(d@r)/np.maximum(z,.05)*k,9);Y=np.where(z>.05,(d@u)/np.maximum(z,.05)*k,9);e=np.clip((1-np.maximum(np.abs(X),np.abs(Y)))/.16,0,1);e=e*e*(3-2*e)
        mx,my=((X+1)/2*n-.5).astype(np.float32),((1-Y)/2*n-.5).astype(np.float32);S=lambda im:cv2.remap(cv2.GaussianBlur(im,(0,0),SOFT) if SOFT else im,mx,my,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
        C+=S(b)*e[...,None];A+=S(a)*e;W+=e
    return C/np.maximum(W,1e-4)[...,None],A/np.maximum(W,1e-4),W
def spread(rgb,m):
    """빈 곳(하늘, 안 찍힌 곳)을 둘레 색으로 메워 가장자리에 검은 띠가 없게"""
    F=rgb*m[...,None];K=m.copy()
    for r in (1.2,2.5,5,10,20,40,80,160):
        f=cv2.GaussianBlur(F,(0,0),r);k=cv2.GaussianBlur(K,(0,0),r);h=(K<.5)&(k>.01);F[h]=f[h]/k[h][:,None];K[h]=1
    return np.where(K[...,None]>.5,F/np.maximum(K,.5)[...,None],0)
if __name__=='__main__':
    src=Path(sys.argv[1]);shots=json.loads((HERE/'shots.json').read_text());OUT.mkdir(exist_ok=True)
    BG={}
    for t in ('day','night'):
        v=[]
        for s in shots:
            b,w=(cv2.imread(str(src/f"{t}-{s['name']}-{k}.png")) for k in 'bw')
            if b is not None and w is not None:q=(w.astype(int)-b).max(2);v.append(np.percentile(q[q>q.max()*.8],50) if q.max()>60 else 0)
        BG[t]=float(np.median([x for x in v if x])) if any(v) else 1
    print('하늘 두 장의 밝기 차이',BG)
    for name in sys.argv[2:] or VIEWS:
        u0,span,e0,e1,wd,wn,parts=VIEWS[name]
        for t,w in (('day',wd),('night',wn)):
            h=int(round(w*(e1-e0)/span));SOFT=max(0,(1100 if t=='day' else 700)/62/(w/span)*.42-.35)
            U,V=np.meshgrid(u0+(np.arange(w)+.5)*span/w,e1-(np.arange(h)+.5)*(e1-e0)/h);az,el=np.radians(U),np.radians(V);C=np.zeros((h,w,3),np.float32);A=np.zeros((h,w),np.float32);K=np.zeros((h,w),np.float32)
            for key,rng in parts:
                g=group(shots,key)
                if not g:continue
                c,a,k=layer(src,g,t,az,el);k=np.clip(k,0,1)
                if rng:k=k*np.clip(np.minimum(U-rng[0],rng[1]-U)/.6+.5,0,1)
                C+=c*k[...,None];A+=a*k;K+=k
            a=A/np.maximum(K,1e-4);rgb=C/np.maximum(K,1e-4)[...,None]/np.maximum(a,.05)[...,None]
            if t=='day':solid=a
            land=cv2.resize(solid,(w,h),interpolation=cv2.INTER_AREA) if t=='night' else a   # 밤 그림도 낮 하늘 자리를 하늘로 본다(별이나 불빛 점이 번지지 않게)
            rgb=np.clip(spread(np.clip(rgb,0,255),((land>.35)&(K>.2)).astype(np.float32)),0,255)
            if span<360:  # 양끝 모서리의 안 찍힌 쐐기는 옆 칸을 늘려 메운다
                ok=K>.3;first=np.argmax(ok,1);last=w-1-np.argmax(ok[:,::-1],1);x=np.clip(np.arange(w)[None,:],first[:,None],last[:,None]);row=np.arange(h)[:,None];rgb=rgb[row,x];a=a[row,x];K=np.where(ok.any(1)[:,None],1,K)
            j=int(np.argmin(np.abs(V[:,0]-2)));gap=np.flatnonzero(K[j]<.35)  # 두 자리 사이에 안 찍힌 좁은 틈(관정관 남서 끝 방향)은 양옆을 이어 메운다
            if 0<gap.size<w*.05 and gap[0]>2 and gap[-1]<w-3:
                g0,g1=gap[0]-3,gap[-1]+3;x=np.arange(g0,g1+1);L,R=np.clip(2*g0-x,0,w-1),np.clip(2*g1-x,0,w-1);q=np.clip((x-(g0+g1)/2)/14+.5,0,1)[None,:]  # 양옆을 거울처럼 접어 가운데에서 섞는다
                c0,a0=rgb.copy(),a.copy();rgb[:,x]=c0[:,L]*(1-q[...,None])+c0[:,R]*q[...,None];a[:,x]=np.clip((a0[:,L]*(1-q)+a0[:,R]*q-.5)*6+.5,0,1);K[:,x]=1
            a=np.where(K>.02,a,0);a=np.clip((a-.06)/.88,0,1);low=el<math.radians(-6);a=np.where(low&(K<.2),1,a)
            im=Image.fromarray(np.dstack([rgb[...,::-1],a*255]).astype(np.uint8),'RGBA') if t=='day' else Image.fromarray(rgb[...,::-1].astype(np.uint8))
            f=OUT/f'{name}-{t}.webp';im.save(f,quality=80 if t=='day' else 74,method=6,**({'alpha_quality':80,'exact':True} if t=='day' else {}));print(f.name,im.size,f.stat().st_size//1024,'KB')
