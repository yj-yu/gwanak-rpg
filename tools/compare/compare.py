#!/usr/bin/env python3
"""로드뷰와 게임을 같은 자리에서 견준다. serve.sh 가 떠 있어야 한다
  python3 tools/compare/compare.py <작업 폴더> <이름> <x> <z> <방위> [--fov 90] [--h 2.3] [--min 780] [--pitch 0] [--out 폴더] [--size 912x612]
  python3 tools/compare/compare.py <작업 폴더> --list 파일.json      [["이름",x,z,방위],...]
카카오 로드뷰의 zoom 0 은 세로 시야 90도, 카메라 높이 2.3m 라 값이 그대로 맞는다. 로드뷰는 눈으로만 보고 저장소에 넣지 않는다.
작업 폴더의 dressing/src 가 바뀌었으면 서버에 넣고 단장만 다시 지은 뒤 찍는다. 길 폭, 길바닥, 건물처럼 처음에 한 번 짓는 것은 서버를 갈아탄 뒤 보인다"""
import sys,json,fcntl,time,urllib.request,os,subprocess,hashlib,glob,shutil,argparse
CMP=os.environ.get('CMP','/tmp/cmp');A=argparse.ArgumentParser();A.add_argument('wt');A.add_argument('pos',nargs='*');A.add_argument('--list');A.add_argument('--fov',type=float,default=90);A.add_argument('--h',type=float,default=2.3);A.add_argument('--min',type=int,default=780);A.add_argument('--pitch',type=float,default=0);A.add_argument('--out');A.add_argument('--size',default='912x612')
a=A.parse_args();wt=os.path.realpath(a.wt);out=a.out or CMP+'/out/'+os.path.basename(wt);os.makedirs(out,exist_ok=True);w,h=map(int,a.size.split('x'))
L=json.load(open(a.list)) if a.list else [[a.pos[0]]+[float(v) for v in a.pos[1:4]]]
PORT=0
def post(path,body,t=600):
    r=urllib.request.Request(f'http://127.0.0.1:{PORT}{path}',data=body.encode(),method='POST');return urllib.request.urlopen(r,timeout=t).read().decode()
FAST="let L=document.getElementById('loading'),mk=0;if(!L){L=document.createElement('div');L.id='loading';document.body.appendChild(L);mk=1;}L.style.display='none';L.hidden=false;let n=0;g.renderer.setSize(120,75,false);g.renderer.render=function(a,b){if(a===g.scene&&n++%20)return;return window.__realRender.apply(g.renderer,arguments);};"
BACK="L.hidden=true;if(mk)L.remove();g.renderer.render=window.__realRender;"
WAIT="const t0=performance.now(),away=b=>Math.hypot(Math.max(b.bb[0]-x,0,x-b.bb[2]),Math.max(b.bb[1]-z,0,z-b.bb[3]));let q=0,bq=0,w=0;while(performance.now()-t0<150000){await new Promise(r=>setTimeout(r,250));bq=window.BuildQueue?.pending||0;w=(D?.zones||[]).filter(b=>b.state!=='ready'&&b.state!=='error'&&away(b)<150).length;if(!bq&&!w){if(++q>=9)break;}else q=0;}"
PREP='(async()=>{const g=window.__g,[x,z]=%s,D=window.CampusDressing;Object.assign(g.P,{x,z,route:[],mt:null});g.t=28*1440+%d;const y=Roads.surfaceH(x,z)+2.3;window.streetReviewCamera={eye:[x,y,z],lookAt:[x+1,y,z],fov:60,aspect:1.5};'+FAST+WAIT+BACK+'return {s:Math.round((performance.now()-t0)/1000),bq,w};})()'
RELOAD='(async()=>{const g=window.__g,D=window.CampusDressing;const run=async f=>{const t=await (await fetch(f+"?r="+Date.now())).text();const s=document.createElement("script");s.textContent=t;document.head.appendChild(s);s.remove();};await run("survey-data.js");await run("survey.js");'+FAST+'await D.rebuild();'+BACK+'return D.zones.length;})()'
def sync():
    # 이 폴더가 서버의 브랜치와 다르게 고친 구역 파일만 모아 둔 곳에 넣는다
    ch=subprocess.run(['git','-C',wt,'diff','--name-only',subprocess.run(['git','-C',wt,'merge-base','HEAD',open(CMP+'/branch').read().strip()],capture_output=True,text=True).stdout.strip(),'--','dressing/src'],capture_output=True,text=True).stdout.split()
    ch+=subprocess.run(['git','-C',wt,'ls-files','-o','--exclude-standard','dressing/src'],capture_output=True,text=True).stdout.split()
    sw=open(CMP+'/wt').read().strip();os.makedirs(CMP+'/src',exist_ok=True);dirty=False
    for f in set(ch):
        s=os.path.join(wt,f)
        if not f.endswith('.json') or not os.path.exists(s):continue
        b=open(s,'rb').read();n=os.path.basename(f);t=os.path.join(sw,f)
        json.loads(b);open(CMP+'/src/'+n,'wb').write(b)
        if not os.path.exists(t) or open(t,'rb').read()!=b:open(t,'wb').write(b);dirty=True
    if dirty:
        r=subprocess.run(['python3','tools/dressing_build.py'],cwd=sw,capture_output=True,text=True)
        if r.returncode:print('자료 오류:\n'+(r.stdout+r.stderr)[-1500:]);sys.exit(1)
        print('단장 다시 지음, 구역',post('/eval',RELOAD))
lock=open(CMP+'/lock','a')
for p in L:
    n,x,z,yaw=p[:4]
    while os.path.exists(CMP+'/swap') or os.path.exists(CMP+'/hold'):time.sleep(3)# 서버를 갈아타려는 동안은 줄에 서지 않는다
    for tryn in range(200):
        fcntl.flock(lock,fcntl.LOCK_EX)
        if os.path.exists(CMP+'/port'):break
        fcntl.flock(lock,fcntl.LOCK_UN);time.sleep(10)
    PORT=int(open(CMP+'/port').read());t=time.time()
    try:
        sync();q=json.loads(post('/eval',PREP.replace('%s',json.dumps([x,z]),1).replace('%d',str(a.min),1)))
        c={'name':n,'site':[x,z],'yaw':yaw,'height':a.h,'fov':a.fov,'pitch':a.pitch,'frames':2}
        r=json.loads(post('/shot',json.dumps({'out':out,'w':w,'h':h,'min':a.min,'wait':500,'cams':[c]})))
        print(r[0][0],r[0][1],f"{time.time()-t:.0f}초",'' if not q['bq'] else q,flush=True)
    except SystemExit:raise
    except Exception as e:print(n,'실패',str(e)[:300],flush=True)
    finally:fcntl.flock(lock,fcntl.LOCK_UN)
