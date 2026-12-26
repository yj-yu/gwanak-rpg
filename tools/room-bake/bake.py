#!/usr/bin/env python3
"""실내 빛 굽기: python3 tools/room-bake/bake.py <동[@층][:갈래]> [...] [--rays 1.0] [--keep]
  갈래는 여러 동이 같이 쓰는 방에만: 302:lecture, 220:lab, 14:general
  방을 띄워 모양과 빛깔, 창(c.window), 등(c.lamp), 해(def.sun)를 뽑고(dump.cjs) C 로 짠 광선 추적(bake.c)으로 빛을 구해 room-light/<방 id>.bin.gz 와 index.json 에 적는다. 방 하나에 30초~3분(CPU 둘).
  방의 배치, 색, 창, 등을 고치면 다시 구워야 한다. 게임은 rooms-look.js 가 읽는다. 밝기는 방마다 평균을 맞추고, 어두운 방은 def.bright(0.5~1.3)로 낮춘다. 방 한가운데가 벽이나 덩어리 속이면 def.bake={env:[x,y,z]} 로 반사 그림을 찍을 자리를 준다. 천장이 def.h 보다 높은 방은 def.bake.h 로 굽는 높이를 따로 준다.
파일: 'RLT1', JSON 길이, JSON, 격자 둘(RGBA8: 색의 제곱근 / 치우친 쪽), 지도 그림(webp), 둘레 그림(webp)"""
import sys,os,json,struct,subprocess,gzip,hashlib,math,argparse,tempfile,fcntl
from pathlib import Path
import numpy as np,cv2
HERE=Path(__file__).resolve().parent;ROOT=HERE.parent.parent;OUT=ROOT/'room-light';OUT.mkdir(exist_ok=True)
SKY,LAMP,SUN=1.0,1.7,3.2   # 창밖 하늘, 켜진 등(i 1), 해(i 1)의 세기 비율. 등은 바닥 500룩스 남짓, 창가는 그 두세 배가 되게 맞췄다
def binary():
    s=HERE/'bake.c';b=Path(tempfile.gettempdir())/('gw-roombake-'+hashlib.sha1(s.read_bytes()).hexdigest()[:8])  # 폴더마다 bake.c 가 다를 수 있어 내용으로 이름을 가른다
    if not b.exists():subprocess.run(['gcc','-O3','-march=native','-ffast-math','-o',str(b),str(s),'-lm','-lpthread'],check=True)
    return str(b)
def shelf(sizes,W):
    """지도들을 폭 W 안에 선반처럼 채운다"""
    x=y=h=0;o={}
    for k,(w,q) in sorted(sizes.items(),key=lambda t:-t[1][1]):
        if x+w>W:x=0;y+=h+2;h=0
        o[k]=(x,y,w,q);x+=w+2;h=max(h,q)
    return o,y+h
def bake(where,rays,keep):
    tmp=Path(tempfile.mkdtemp(prefix='roombake-'));geo=tmp/'room.bin'
    subprocess.run(['node',str(HERE/'dump.cjs'),str(ROOT),where,str(geo)],check=True,timeout=600)
    J=json.loads(Path(str(geo)+'.json').read_text());x0,y0,z0,x1,y1,z1=J['box'];X,H,Z=x1-x0,y1-y0,z1-z0;q=J['bake']
    sf=max(q.get('floor',.04),math.sqrt(X*Z/620000));sc=max(.10,sf*2);sw=max(.06,math.sqrt(2*(X+Z)*H/260000))
    lim=lambda v:max(4,min(2046,int(round(v))))
    S={0:(lim(X/sf),lim(Z/sf)),1:(lim(X/sc),lim(Z/sc)),2:(lim(Z/sw),lim(H/sw)),3:(lim(Z/sw),lim(H/sw)),4:(lim(X/sw),lim(H/sw)),5:(lim(X/sw),lim(H/sw))}
    g=max(.42,math.sqrt(X*Z/3400));n=[max(3,math.ceil(X/g)+1),max(4,min(11,math.ceil(H/.5)+1)),max(3,math.ceil(Z/g)+1)];d=[X/(n[0]-1),H/(n[1]-1),Z/(n[2]-1)];o=[x0,y0,z0]
    L=['box '+' '.join(map(str,J['box']))]+[f'map {k} {w} {h}' for k,(w,h) in S.items()]+['grid '+' '.join(map(str,n+o+d)),'rays '+' '.join(str(max(8,int(v*rays))) for v in (56,40,40,240))]
    def rect(kind,p,u,v,nn,w,h,c):L.append(f'light {kind} '+' '.join(f'{t:.5f}' for t in (*p,*u,*v,*nn,w,h,*c)))
    for w in J['windows']:
        s,c=math.sin(w['ry']),math.cos(w['ry']);k=SKY*w['sky'];rect(0,(w['x']+s*.03,w['y'],w['z']+c*.03),(c,0,-s),(0,1,0),(s,0,c),w['w'],w['h'],(k,k,k))
    for l in J['lamps']:
        s,c=math.sin(l['ry']),math.cos(l['ry']);k=LAMP*l['i'];dn=-1 if l['down'] else 1;rect(1,(l['x'],l['y']+dn*.02,l['z']),(c,0,-s),(s,0,c),(0,dn,0),l['w'],l['d'],[k*v for v in l['c']])
    for l in J['lights']:rect(2,(l['x'],l['y'],l['z']),(1,0,0),(0,1,0),(0,0,1),0,0,[6*l['i']*v for v in l['c']])
    if J['sun']:L.append('sun '+' '.join(f'{v:.5f}' for v in J['sun']['dir']+[SUN*J['sun'].get('i',3)*t for t in (1,.95,.86)]))
    if q.get('env'):L.append('env '+' '.join(map(str,q['env'])))  # 반사 그림을 찍는 자리(방 한가운데가 벽 속일 때)
    lv=J['level']
    if lv:L.append(f"level {lv['nx']} {lv['nz']} {lv['s']} "+' '.join(map(str,lv['h'])))
    if not(J['windows'] or J['lamps'] or J['lights']):raise SystemExit('빛이 하나도 없다: c.window 나 c.lamp 를 넣어야 한다')
    (tmp/'spec.txt').write_text('\n'.join(L));res=tmp/'out.bin';subprocess.run([binary(),str(geo),str(tmp/'spec.txt'),str(res),str(os.cpu_count() or 2)],check=True)
    b=res.read_bytes();p=0
    def take(shape,t=np.float32):
        nonlocal p
        c=int(np.prod(shape));a=np.frombuffer(b,t,c,p).reshape(shape).copy();p+=a.nbytes;return a
    M={}
    for k,(w,h) in S.items():
        D,U,I,ok=take((h,w,3)),take((h,w,3)),take((h,w,3)),take((h,w),np.uint8)
        # 되비친 빛은 부드러우므로 더 고른다. 창과 등 빛(D)은 벽과 천장에서는 넓게, 바닥에서는 가구 밑 그늘을 지키며 고르고, 햇빛(U)은 가장자리를 지킨다
        soft=lambda a,r,s,g:np.exp(cv2.bilateralFilter(np.log(a+.004).astype(np.float32),r,s,g))-.004
        I=soft(cv2.GaussianBlur(I,(0,0),1.3),13,.30,3.2);D=soft(soft(D,7,.45,1.8),9,.22,2.6) if k==0 else soft(cv2.GaussianBlur(soft(D,9,.7,2.6),(0,0),1.1),15,.35,4.5);U=soft(U,5,.6,1.1);B=np.clip(D+U+I,0,None)
        m=ok.astype(np.float32);
        if (ok==0).any() and ok.any():# 가구 속에 든 칸은 바깥 이웃의 밝기로 메워 가장자리가 검게 번지지 않게
            F=B*m[...,None];W=m.copy()
            for r in (1.5,3,6,12,24,48):
                f=cv2.GaussianBlur(F,(0,0),r);w_=cv2.GaussianBlur(W,(0,0),r);hole=(W<.5)&(w_>.02);F[hole]=f[hole]/w_[hole][:,None];W[hole]=1
            B=np.where(W[...,None]>.5,F,B)
        M[k]=(B,ok)
    N=n[0]*n[1]*n[2];gd=take((n[2],n[1],n[0],6));gi=take((n[2],n[1],n[0],6));go=take((n[2],n[1],n[0]),np.uint8);env=take((64,128,3));G=gd+gi
    if (go==0).any():
        F=G*go[...,None];W=go.astype(np.float32)
        for _ in range(8):
            f=np.zeros_like(F);w=np.zeros_like(W)
            for ax in range(3):
                for s in (1,-1):
                    r=np.roll(F,s,ax);e=np.roll(W,s,ax);i=[slice(None)]*3;i[ax]=0 if s>0 else -1;e[tuple(i)]=0;f+=r*e[...,None];w+=e
            hole=(W<.5)&(w>0);
            if not hole.any():break
            F[hole]=f[hole]/w[hole][:,None];W[hole]=1
        G=F
    lum=np.array([.2126,.7152,.0722],np.float32)
    # 밝기 맞추기: 바닥과 벽 평균 B 를 목표로
    a=sum((M[k][0]@lum)[M[k][1]>0].mean()*w for k,w in ((0,.45),(2,.12),(3,.12),(4,.12),(5,.12),(1,.07)) if (M[k][1]>0).any());k=float(q.get('target',.66)/max(a,1e-6))
    top=lambda v:float(np.percentile(v,99.7))*1.25
    pos,ah=shelf({i:S[i] for i in S},max(1024,min(2048,max(w for w,h in S.values())+0)));aw=max(x+w for x,y,w,h in pos.values());A=np.zeros((ah,aw,3),np.float32);sA=min(9.,max(top(M[i][0])*k for i in M));rise=0;al=np.full((ah,aw),255,np.uint8)
    for i,(x,y,w,h) in pos.items():A[y:y+h,x:x+w]=M[i][0]*k
    if lv and max(lv['h'])>.02:
        rise=max(lv['h'])/.7;x,y,w,h=pos[0];HH=np.array(lv['h'],np.float32).reshape(lv['nz'],lv['nx']);iy=np.clip(np.round(np.linspace(0,Z,h)/lv['s']).astype(int),0,lv['nz']-1);ix=np.clip(np.round(np.linspace(0,X,w)/lv['s']).astype(int),0,lv['nx']-1);al[y:y+h,x:x+w]=np.round(255*(1-HH[iy][:,ix]/rise)).astype(np.uint8)
    enc=lambda v,s:(np.sqrt(np.clip(v/s,0,1))*255+.5).astype(np.uint8)
    im=enc(A,sA)[:,:,::-1];im=np.dstack([im,al]) if rise else im;_,atlas=cv2.imencode('.webp',im,[cv2.IMWRITE_WEBP_QUALITY,90]);atlas=atlas.tobytes()
    C=np.clip(G[...,:3],0,None)*k;sG=top(C);l0=np.maximum(G[...,:3]@lum,1e-6);R=np.clip(G[...,3:]/l0[...,None],-1,1);g0=np.dstack([enc(C,sG).reshape(-1,3),]).reshape(-1,3);g0=np.concatenate([g0,np.full((N,1),255,np.uint8)],1);g1=np.concatenate([np.round((R.reshape(-1,3)*.5+.5)*255).astype(np.uint8),np.full((N,1),255,np.uint8)],1)
    env=env*k;sE=max(1.5,min(8.,top(env)));_,ev=cv2.imencode('.webp',enc(env,sE)[:,:,::-1],[cv2.IMWRITE_WEBP_QUALITY,92]);ev=ev.tobytes()
    head=json.dumps({'v':1,'box':[round(v,3) for v in J['box']],'grid':{'n':n,'o':[round(v,4) for v in o],'d':[round(v,5) for v in d],'s':round(sG,4)},'atlas':{'w':aw,'h':ah,'s':round(sA,4),'rise':round(rise,4),'maps':[list(pos[i]) for i in range(6)],'bytes':len(atlas)},'env':{'bytes':len(ev),'s':round(sE,4)}},separators=(',',':')).encode()
    head+=b' '*((4-len(head)%4)%4);raw=b'RLT1'+struct.pack('<I',len(head))+head+g0.tobytes()+g1.tobytes()+atlas+ev;z=gzip.compress(raw,9,mtime=0);f=OUT/(J['id']+'.bin.gz');f.write_bytes(z)
    ix=OUT/'index.json';I=json.loads(ix.read_text()) if ix.exists() else {};I[J['id']]=hashlib.sha1(z).hexdigest()[:8];ix.write_text(json.dumps(dict(sorted(I.items())),indent=0)+'\n')
    print(f"{J['id']}: {len(z)//1024}KB, 지도 {aw}x{ah}, 격자 {n}, 밝기 배율 {k:.3f}, 못 쓴 칸 바닥 {100*(M[0][1]==0).mean():.0f}% 격자 {100*(go==0).mean():.0f}%")
    if keep:print(tmp)
    else:
        for t in tmp.iterdir():t.unlink()
        tmp.rmdir()
if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('rooms',nargs='+');ap.add_argument('--rays',type=float,default=1.);ap.add_argument('--keep',action='store_true');a=ap.parse_args()
    for w in a.rooms:
        with open(Path(tempfile.gettempdir())/'gw-roombake.lock','w') as lock:# 여럿이 한꺼번에 굽지 않게 한 방씩 차례로
            fcntl.flock(lock,fcntl.LOCK_EX);bake(w,a.rays,a.keep)
