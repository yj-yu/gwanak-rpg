#!/usr/bin/env python3
"""창밖 조각 찍기: python3 tools/room-view/shoot.py <server.cjs 포트> <조각 폴더>   자리 목록은 shots.json 에도 적는다(stitch.py 가 읽는다). README.md"""
import json,sys,math,os,time,urllib.request
from pathlib import Path
port,out=sys.argv[1],sys.argv[2]
ox,oz,AX,AZ=131.879276,321.363956,.728753064,.684776586
def world(lx,lz):return ox-lx*AX-lz*AZ, oz+lx*AZ-lz*AX   # 관정관 국소 좌표(+X 남서, +Z 북서) → 지도
W=1100;S=[]   # name 이름, eye 지도 자리, level 관정관 5번 문턱(1층 바닥)에서 잰 높이, az 방위, fov 화각, pitch 올려본 각(기본 -12)
# 본관 3A 창 앞, 8A 양쪽 창 밖, 1번 출입구, 5번 출입구
n=(math.sin(math.radians(46.8)),-math.cos(math.radians(46.8)))
ex,ez=131.8+n[0]*1.6,266.7+n[1]*1.6
for i,a in enumerate((-9.2,46.8,102.8)):S.append(dict(name=f"lib{i}",eye=[ex,0,ez],level=1.56,az=a,fov=62))
for i,a in enumerate((-9.2,46.8,102.8)):S.append(dict(name=f"lib{i+3}",eye=[ex,0,ez],level=1.56,az=a,fov=62,pitch=38))
p=world(0,-16.4);q=world(0,16.4);e=world(-85,0)
for i,a in enumerate((80.8,136.8,192.8)):S.append(dict(name=f"kjs{i}",eye=[p[0],0,p[1]],level=36.85,az=a,fov=62))
for i,a in enumerate((260.8,316.8,372.8)):S.append(dict(name=f"kjn{i}",eye=[q[0],0,q[1]],level=36.85,az=a,fov=62))
S.append(dict(name="kje0",eye=[e[0],0,e[1]],level=36.85,az=46.8,fov=62))
for i,(lx,lz) in enumerate(((0,75.5),(40,75.5))):
    q1=world(lx,lz);S.append(dict(name=f"gate{i}",eye=[q1[0],0,q1[1]],level=1.6,az=316.8,fov=74,pitch=2))
S.append(dict(name='five0',eye=[46.36,0,381.83],level=1.6,az=316.8,fov=74,pitch=2))
os.makedirs(out,exist_ok=True);(Path(__file__).resolve().parent/'shots.json').write_text(json.dumps(S))
last=None
# 낮 13:10, 밤 22:10
todo=[("day",790,W,S),("night",1330,700,[v for v in S if v["name"][:4] not in ("gate","five")])]
for t,m,w,L in todo:
    for v in L:
        name=t+'-'+v['name']
        if os.path.exists(f'{out}/{name}-w.png') and os.path.getmtime(f'{out}/{name}-w.png')>float(os.environ.get('AFTER','0')):continue
        key=(t,tuple(v['eye']));o=dict(v,name=name,min=m,w=w,wait=30000 if last is None else 7000 if key!=last else 400);last=key;t0=time.time()
        r=urllib.request.Request(f'http://127.0.0.1:{port}/shot',data=json.dumps(dict(out=out,w=w,h=w,cams=[o])).encode());print(urllib.request.urlopen(r,timeout=560).read().decode()[:260],round(time.time()-t0,1),flush=True)
