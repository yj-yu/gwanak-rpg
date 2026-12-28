#!/usr/bin/env python3
"""구역 단장 자료 합치기 (campus-dressing.js 가 읽는 dressing/*.json 만들기)
  python3 tools/dressing_build.py                     dressing/src/z*.json 을 검사하고 dressing/z*.json, dressing/index.json 을 만든다
  python3 tools/dressing_build.py --from /tmp/dress   먼저 그 폴더의 z*.json 을 dressing/src 로 가져온다
  python3 tools/dressing_build.py --check             검사만(파일을 쓰지 않음). 파일 이름을 더 적으면 그 파일만
검사(예전 check_dress.py): 형식과 이름, 나무와 생울타리가 건물 안이나 차도 위인지, 차와 소품이 건물 안인지, 옥상 설비가 건물 밖인지, 60KB 이하.
형식이 깨진 항목은 실패(exit 1). 자리가 잘못된 항목은 알리고 출력에서 뺀다(--strict 면 실패). 게임도 놓기 전에 다시 거른다.
로드뷰 답사(2026-12-26)로 늘어난 것: fences 와 walls 의 종류, cut(실물에 없어 뺄 것), walks(보도와 보행로 포장), roads(잰 길 폭, 보도 쪽, 찻길 바닥), tables 와 humps(고원식 횡단보도와 과속방지턱), marks 와 bays 와 lines(중앙선과 가장자리 선, 길가 평행 주차 칸, 따로 긋는 선), kit(부품 하나씩). 형식은 project/memory/gwanak-dressing.md
  cut 과 walks 는 구역을 읽기 전에 알아야 하므로 모두 모아 survey-data.js(window.SurveyData)로 굽는다.
압축(v2): 좌표는 0.1m 정수, 다각형과 줄은 [x0,z0,dx,dz,...] 차이값, 나무는 종별 [dx,dz,높이dm,...]. src, note 는 dressing/src 에만 남긴다."""
import json,sys,math,shutil,argparse,gzip,struct,re
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent;OUT=ROOT/'dressing';SRC=OUT/'src'
SP=['zelkova','cherry','pine','maple','ginkgo','metasequoia','oak','fir','magnolia','plane','buckeye','crape','willow','juniper'];HS=['boxwood','azalea','yew','euonymus']
GT=['soil','ivy','leaf','gravel','mulch','paver','concrete','deck','worn','asphalt'];CK=['sedan','suv','hatch','van','truck','bus','compact','bigbus']
WT=['stone','concrete','block','rubble','form','liner','brick','gabion','boulder','render','diamond','gyeonchi']  # 끝에만 덧붙인다. stone 은 네모 화강석 켜쌓기, gyeonchi 는 견치돌 골쌓기(항공사진으로 읽은 옛 stone 포함)
FT=['greenmesh','rail','guardrail','link','iron','bal','flat','ssbar','ssbal','glass','timber','rope','cable','open','design','panel','slat','ring','twobar','balr','hoop','loop']  # 끝에만 덧붙인다(구운 자료가 번호로 적혀 있다)
TOP=['auto','granite','conc','tile','none'];CUT=['fence','rail','wall','hedge','shrub','tree','stone','prop']
ST=['granite','conc','deck','stone'];RL=['none','ssbar','ssbal','hand','bal','timber']
WK=['mix','redbrick','grey','light','granite','asphalt','concrete','deck','soil','gravel','block','band','sett','dot']
MKC=['none','yellow','double','ydash','wdash','white'];MKS=['none','yellow','white','yellow2'];LC=['yellow','white','blue','red','pink','green']  # 노면 선(marks, bays, lines)의 이름. 끝에만 덧붙인다
FIN=['red','block','band','sett']  # 찻길 바닥(roads 의 finish): 붉은 미끄럼 방지, 블록, 검은 띠 줄무늬, 잔돌
RB=['green','grey','white','gravel','metal','brown'];RI=['hvac','tank','stair','solar','duct','fan','skylight']
PT=['pole','sign','bin','manhole','bollard','vent','box','cone','bench','bikerack']
WD={'service':2.6,'secondary':6,'primary':8,'trunk':8,'tertiary':4.5,'residential':3,'secondary_link':3,'living_street':3,'unclassified':3}
D=json.loads((ROOT/'campus.json').read_text(encoding='utf-8'))
def inp(x,z,P):
    c=False;j=len(P)-1
    for i in range(len(P)):
        if (P[i][1]>z)!=(P[j][1]>z) and x<(P[j][0]-P[i][0])*(z-P[i][1])/(P[j][1]-P[i][1])+P[i][0]:c=not c
        j=i
    return c
B=[(b['p'],b['d'] or b['n'],min(p[0] for p in b['p']),max(p[0] for p in b['p']),min(p[1] for p in b['p']),max(p[1] for p in b['p'])) for b in D['b']]
def bld(x,z):
    for i,(P,d,a,b,c,e) in enumerate(B):
        if i in GONE:continue
        if a<=x<=b and c<=z<=e and inp(x,z,P):return d or '?'
def sd(x,z,p,q):
    dx,dz=q[0]-p[0],q[1]-p[1];l=dx*dx+dz*dz;t=0 if l==0 else max(0,min(1,((x-p[0])*dx+(z-p[1])*dz)/l));return math.hypot(x-p[0]-t*dx,z-p[1]-t*dz)
def seen_roads():
    o={}
    for f in SRC.glob('z*.json'):
        try:
            for q in json.loads(f.read_text(encoding='utf-8')).get('roads',[]):
                if 'half' in q:o[q['r']]=q  # 바닥(finish)만 적은 항목은 폭을 바꾸지 않는다
        except Exception:pass
    return o
WIDTH=seen_roads()
GONE={q['b'] for f in SRC.glob('z*.json') for q in json.loads(f.read_text(encoding='utf-8')).get('gone',[])}  # 지도에는 있지만 실물에 없는 건물
SEG=[(p[i],p[i+1],WIDTH[k]['half'] if k in WIDTH else WD[r['t']]) for k,r in enumerate(D['r']) if r['t'] in WD and not r.get('tu') for p in [WIDTH.get(k,{}).get('p') or r['p']] for i in range(len(p)-1)]
def road(x,z,pad=0):
    return any(sd(x,z,a,b)<w+pad for a,b,w in SEG if min(a[0],b[0])-9<=x<=max(a[0],b[0])+9 and min(a[1],b[1])-9<=z<=max(a[1],b[1])+9)
def curb(t):
    """본 가로수(끝에 1)가 잰 오차로 차도 가장자리에 걸리면 턱 뒤로 1.6m 까지 밀어 준다"""
    x,z=t[1],t[2];m=min(((sd(x,z,a,b)-w,a,b,w) for a,b,w in SEG if min(a[0],b[0])-9<=x<=max(a[0],b[0])+9 and min(a[1],b[1])-9<=z<=max(a[1],b[1])+9),default=None)
    if not m or not -1.2<m[0]<.35:return t
    _,a,b,w=m;dx,dz=b[0]-a[0],b[1]-a[1];l=dx*dx+dz*dz or 1;k=max(0,min(1,((x-a[0])*dx+(z-a[1])*dz)/l));px,pz=a[0]+dx*k,a[1]+dz*k;d=math.hypot(x-px,z-pz) or 1
    return [t[0],round(px+(x-px)/d*(w+.45),1),round(pz+(z-pz)/d*(w+.45),1),*t[3:]]
DS={b['d'] for b in D['b']}
def parts():
    o={}
    for f in ('street','street-util','yard','yard-green','yard-booth','yard-ride','yard-moto','rail','facade','nature','street-more','street-stop'):
        q=ROOT/'kit'/(f+'.kit.gz')
        if not q.exists():continue
        b=gzip.decompress(q.read_bytes());n=struct.unpack('<I',b[4:8])[0]
        for x in json.loads(b[8:8+n])['parts']:o.setdefault(x['id'],f)
    for sp in HS:o[sp]='green'  # 관목 한 그루(종 이름)
    return o
PARTS=parts()
col=lambda c:c is None or isinstance(c,str) and re.fullmatch('#[0-9a-fA-F]{6}',c) is not None
num=lambda *v:all(isinstance(q,(int,float)) and not isinstance(q,bool) and math.isfinite(q) for q in v)
poly=lambda P,n:isinstance(P,list) and len(P)>=n and all(isinstance(q,list) and len(q)==2 and num(*q) for q in P)
def joints():
    n={}
    # 찻길끼리 만나는 점만 묶는다. 계단이나 보행로만 붙은 점은 옮겨도 되고, 그때 생기는 틈은 ground 로 잇는다
    for r in D['r']:
        if r['t'] in WD:
            for q in r['p']:k=(round(q[0]*2),round(q[1]*2));n[k]=n.get(k,0)+1
    return n
JOINT=joints()
def moved(q):
    """옮긴 중심선이 갈림길과 양 끝을 그대로 지나는지. 어긋나면 이유를 돌려준다"""
    o=D['r'][q['r']]['p'];k=lambda c:(round(c[0]*2),round(c[1]*2));have={k(c) for c in q['p']}
    miss=[c for i,c in enumerate(o) if (i in (0,len(o)-1) or JOINT.get(k(c),0)>1) and k(c) not in have]
    return f'갈림길 점이 빠짐 r{q["r"]} {miss[:4]}' if miss else None
def check(J,size):
    """형식 오류 목록, 뺄 항목 목록을 돌려준다. 뺄 항목은 J 에서 지운다"""
    err=[];drop=[]
    def need(c,m):
        if not c:err.append(m)
        return c
    def keep(key,fmt,bad):
        out=[]
        for v in J.get(key,[]):
            try:ok=fmt(v)
            except Exception:ok=False
            if not need(ok,f'{key} 형식 {str(v)[:90]}'):continue
            why=bad(v)
            if why:drop.append(f'{key}: {why} {str(v)[:80]}')
            else:out.append(v)
        J[key]=out
    none=lambda v:None
    need(J.get('zone') and J.get('src'),'zone, src 필요');need(size<60000,'60KB 이하로')
    J['trees']=[curb(t) if isinstance(t,list) and len(t)>4 and num(*t[1:4]) else t for t in J.get('trees',[])]
    keep('trees',lambda t:t[0] in SP and num(*t[1:4]) and 2<=t[3]<=25 and t[4:] in ([],[1]),lambda t:'건물 안' if bld(t[1],t[2]) else '차도 위' if road(t[1],t[2],.3) else None)
    keep('groves',lambda g:g['sp'] and set(g['sp'])<=set(SP) and poly(g['p'],3) and g.get('gap',4)>=3 and num(*g.get('h',[8,12])),none)
    keep('hedges',lambda h:h['sp'] in HS and poly(h['p'],2),lambda h:(lambda l:f'{"건물 안" if bld(*l[0]) else "차도 위"} {l[0]}' if len(l)*2>len(h['p']) else None)([p for p in h['p'] if bld(*p) or road(*p)]))
    keep('shrubs',lambda h:h['sp'] in HS and poly(h['p'],3) and ('bed' not in h or h['bed']==[] or poly(h['bed'],3)),none);keep('ground',lambda h:h['t'] in GT and poly(h['p'],3),none)
    keep('cars',lambda c:c[3] in CK and num(*c[:3]),lambda c:'건물 안' if bld(c[0],c[1]) else None)
    keep('carRows',lambda c:num(*c['a'],*c['b'],c['yaw']) and len(c['a'])==2 and len(c['b'])==2 and c['n']>0,none)
    fence=lambda w:w['t'] in FT and .15<=w.get('h',1.1)<=6 and col(w.get('c')) and 0<=w.get('base',0)<=2
    # 끝 한두 점만 건물에 걸린 줄은 게임이 그 자리만 비우므로 둔다. 절반 넘게 들어가면 뺀다
    def most(P,bad):
        l=[q for q in P if bad(q)];return l[0] if len(l)*2>len(P) else None
    line=lambda w:(lambda q:f'건물 안 {bld(*q)} {q}' if q else None)(most(w['p'],lambda q:bld(*q)))
    keep('walls',lambda w:w['t'] in WT and .15<=w['h']<=12 and poly(w['p'],2) and col(w.get('c')) and w.get('top','auto') in TOP and (not w.get('fence') or fence(w['fence'])),none)
    keep('fences',lambda w:poly(w['p'],2) and fence(w),line)
    keep('cut',lambda c:c['k'] and set(c['k'])<=set(CUT) and poly(c['p'],2) and .5<=c.get('w',3)<=20,none)
    keep('stairs',lambda s:s['t'] in ST and poly([s['a'],s['b']],2) and .6<=s['w']<=30 and 0<=s.get('n',0)<=80 and s.get('rail','none') in RL and .8<=math.dist(s['a'],s['b'])<=40,lambda s:'건물 안' if bld(*s['a']) and bld(*s['b']) else None)
    keep('roads',lambda q:isinstance(q['r'],int) and 0<=q['r']<len(D['r']) and D['r'][q['r']]['t'] in WD and (1.5<=q['half']<=12 if 'half' in q else 'finish' in q) and (q['finish'] in FIN and q.get('side') in (None,'left','right') and ('a' in q)==('b' in q) and all(len(q[k])==2 and num(*q[k]) for k in 'ab' if k in q) if 'finish' in q else not(q.keys()&{'side','a','b'})) and all(0<=q.get(k,0)<=8 for k in ('left','right')) and 0<=q.get('lanes',0)<=8 and 0<=q.get('parking',0)<=3 and (not q.get('p') or poly(q['p'],2)),lambda q:moved(q) if q.get('p') else None)
    on=lambda q:None if road(*q['p'],-.3) else '찻길 밖'
    keep('tables',lambda q:num(*q['p']) and len(q['p'])==2 and 1.5<=q.get('w',4)<=9 and isinstance(q.get('red',False),bool) and .5<=q.get('ramp',.85)<=2.5,on)
    keep('humps',lambda q:num(*q['p']) and len(q['p'])==2 and isinstance(q.get('striped',True),bool) and 2<=q.get('w',4)<=14,on)
    ab=lambda q:('a' in q)==('b' in q) and all(isinstance(q[k],list) and len(q[k])==2 and num(*q[k]) for k in 'ab' if k in q)
    way=lambda q:isinstance(q.get('r'),int) and 0<=q['r']<len(D['r']) and D['r'][q['r']]['t'] in WD
    keep('marks',lambda q:way(q) and ab(q) and any(k in q for k in ('centre','left','right','lanes')) and isinstance(q.get('lanes',1),int) and 1<=q.get('lanes',1)<=8 and q.get('centre','none') in MKC and all(q.get(k,'none') in MKS for k in ('left','right')),none)
    keep('bays',lambda q:way(q) and ab(q) and q['side'] in ('left','right') and 1.6<=q.get('w',2.1)<=6 and 0<=q.get('len',5.5)<=9 and q.get('c','white') in LC,none)
    keep('bare',lambda q:way(q) and ab(q) and q['side'] in ('left','right'),none)
    keep('skip',lambda q:isinstance(q['r'],int) and D['r'][q['r']]['t'] in ('footway','path','pedestrian','steps','cycleway','track') and q['seg'] and all(isinstance(k,int) and 0<=k<len(D['r'][q['r']]['p'])-1 for k in q['seg']),none)
    keep('lines',lambda q:poly(q['p'],2) and q.get('c','white') in LC and .05<=q.get('w',.15)<=1 and 0<=q.get('dash',0)<=10 and 0<=q.get('gap',0)<=12,none)
    keep('ways',lambda q:isinstance(q['r'],int) and D['r'][q['r']]['t'] in ('footway','path','pedestrian','steps','cycleway','track') and ('w' in q or 'p' in q) and .8<=q.get('w',2)<=30 and ('p' not in q or poly(q['p'],2) and need(not moved(q),moved(q))),none)
    keep('gone',lambda q:isinstance(q['b'],int) and 0<=q['b']<len(D['b']) and not D['b'][q['b']]['d'] and q.get('why'),none)
    keep('gaps',lambda q:poly(q['p'],2) and 1<=q.get('w',3)<=12,none)
    keep('drains',lambda q:isinstance(q['r'],int) and D['r'][q['r']]['t'] in WD and q['side'] in ('left','right') and .25<=q.get('w',.5)<=.9 and all(len(q[k])==2 for k in 'ab' if k in q),none)
    keep('walks',lambda w:w['t'] in WK and poly(w['p'],2) and .8<=w.get('w',2.5)<=30,none)
    def support(v,p):
        if v=='pads':
            return p[0] in ('sign-bldg','board-big','bench-back','board-long') and p[4].get('s',1)==1
        # Lowered sidewalk height above ground, in whole centimetres.
        return v in ('road','curb','ground') or type(v) is int and 5<=v<=20
    def part(p):return isinstance(p,list) and 4<=len(p)<=5 and p[0] in PARTS and num(*p[1:4]) and (len(p)<5 or isinstance(p[4],dict) and col(p[4].get('c')) and num(p[4].get('s',1)) and
        ('foot' not in p[4] or PARTS[p[0]]!='green' and support(p[4]['foot'],p)))
    for p in J.get('kit',[]):
        if isinstance(p,list) and p and p[0] not in PARTS:err.append(f'kit 부품 이름 없음 {p[0]}')
    J['kit']=[p for p in J.get('kit',[]) if not(isinstance(p,list) and p and p[0] not in PARTS)]
    keep('kit',part,lambda p:'건물 안' if bld(p[1],p[2]) else '차도 위' if road(p[1],p[2],-.4) and not re.match('chevron|delineator|cone|drum|barrier|barricade|work-|road-stud|refl|gate-|pay-|bollard|speedbump|manhole|valve|gully|trench|tactile|sign-|mirror|sandbag|wheelstop|guard-|stand-nopark|guide-|stop-pole|banner-(?:post|span|gate)',p[0]) else None)
    keep('props',lambda p:p[0] in PT and len(p)==4 and num(*p[1:]),lambda p:'건물 안' if bld(p[1],p[2]) else None)
    R={}
    for d,r in J.get('roofs',{}).items():
        if not need(d in DS,f'roof 동 번호 없음 {d}') or not need(r.get('base') in RB+[None],f'roof base {d}'):continue
        J2={'items':r.get('items',[])};ok=[]
        for i in J2['items']:
            if not need(isinstance(i,list) and len(i)==7 and i[0] in RI and num(*i[1:]),f'roof item {d} {i}'):continue
            if bld(i[1],i[2]) is None:drop.append(f'roofs {d}: 건물 밖 {i}')
            else:ok.append(i)
        R[d]={'base':r.get('base'),'items':ok,'garden':[g for g in r.get('garden',[]) if need(poly(g,3),f'garden {d}')]}
    J['roofs']=R
    return err,drop
i10=lambda v:int(round(v*10))
def flat(P):
    out=[];a=b=0
    for x,z in P:x,z=i10(x),i10(z);out+=[x-a,z-b];a,b=x,z
    return out
rgb=lambda c:int(c[1:],16) if c else -1
def tail(*v):
    v=list(v)
    while v and v[-1] in (0,-1):v.pop()
    return v
def kit(L):
    o={}
    for p in L:
        e=p[4] if len(p)>4 else {}
        o.setdefault(PARTS[p[0]],{}).setdefault(p[0],[]).append([i10(p[1]),i10(p[2]),round(p[3])]+tail(round(e.get('s',1)*100) if e.get('s',1)!=1 else 0,rgb(e.get('c')),e.get('foot',0)))
    return o
def twins(roads):
    """답사한 길의 보도와 겹쳐 따로 적힌 보행로. 그 보도 띠 안을 나란히 지나는 길이가 8할을 넘으면 통째로, 아니면 겹친 토막 번호만"""
    L=[];o=[];part=[]
    for q in roads:
        if 'half' not in q:continue
        P=q.get('p') or D['r'][q['r']]['p']
        for a,b in zip(P,P[1:]):
            l=math.dist(a,b)
            if l>.01:L.append((a,b,l,q,q['half']+4.5))
    def beside(x,z,u,v):
        m=None;e=1e9
        for a,b,l,q,r in L:
            if not(min(a[0],b[0])-r<x<max(a[0],b[0])+r and min(a[1],b[1])-r<z<max(a[1],b[1])+r):continue
            dx,dz=(b[0]-a[0])/l,(b[1]-a[1])/l;t=max(0,min(l,(x-a[0])*dx+(z-a[1])*dz));d=math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)
            if abs(dx*u+dz*v)<.82:continue
            w=q.get('right' if (x-a[0])*-dz+(z-a[1])*dx>0 else 'left',2.8)
            if w and q['half']-1<d<q['half']+w+1.4 and d<e:m,e=q,d
        return m is not None
    for i,w in enumerate(D['r']):
        if w['t'] not in ('footway','path','pedestrian') or w.get('tu') or len(w['p'])<2:continue
        S=[]
        for a,b in zip(w['p'],w['p'][1:]):
            l=math.dist(a,b) or 1;n=max(1,int(l/3));u,v=(b[0]-a[0])/l,(b[1]-a[1])/l
            S.append((sum(beside(a[0]+u*l*(k+.5)/n,a[1]+v*l*(k+.5)/n,u,v) for k in range(n))/n,l))
        T=sum(l for _,l in S);H=sum(f*l for f,l in S)
        if T>12 and H/T>.8:o.append(i)
        else:
            k=[j for j,(f,l) in enumerate(S) if f>.8]
            if sum(S[j][1] for j in k)>=15:part.append([i,k])
    return o,part
def kerb(q,centre=False):
    """격자 측구: 길 번호와 쪽으로 적은 것을 턱 선으로 바꾼다. a, b 가 있으면 그 사이만. centre 면 길 가운데 선"""
    w=WIDTH.get(q['r'],{});P=w.get('p') or D['r'][q['r']]['p'];h=0 if centre else w.get('half') or WD[D['r'][q['r']]['t']];s=1 if q.get('side')=='right' else -1;S=[0]
    for a,b in zip(P,P[1:]):S.append(S[-1]+math.dist(a,b))
    def along(c):
        m=(1e9,0)
        for k,(a,b) in enumerate(zip(P,P[1:])):
            dx,dz=b[0]-a[0],b[1]-a[1];t=max(0,min(1,((c[0]-a[0])*dx+(c[1]-a[1])*dz)/((dx*dx+dz*dz) or 1)));d=math.hypot(c[0]-a[0]-dx*t,c[1]-a[1]-dz*t)
            if d<m[0]:m=(d,S[k]+t*math.hypot(dx,dz))
        return m[1]
    lo,hi=sorted((along(q['a']) if 'a' in q else 0,along(q['b']) if 'b' in q else S[-1]));o=[]
    for t in sorted({lo,hi,*[x for x in S if lo<x<hi]}):
        k=next((k for k in range(1,len(S)) if S[k]>=t-1e-6),len(S)-1);a,b=P[k-1],P[k];l=S[k]-S[k-1] or 1;f=(t-S[k-1])/l
        n=[0,0]
        for i in {k,min(k+1,len(P)-1)} if t>=S[k]-.01 else {k}:
            u,v=P[i-1],P[i];d=math.dist(u,v) or 1;n[0]-=(v[1]-u[1])/d;n[1]+=(v[0]-u[0])/d
        d=math.hypot(*n) or 1;o.append((a[0]+(b[0]-a[0])*f+n[0]/d*s*h,a[1]+(b[1]-a[1])*f+n[1]/d*s*h))
    return o
def part(q):return [flat(kerb(q,True))] if 'a' in q else []
def mark(q):return [q['r'],MKC.index(q['centre'])+1 if 'centre' in q else 0,*(MKS.index(q[k])+1 if k in q else 0 for k in ('left','right')),*(part(q) or ([0] if 'lanes' in q else [])),*([q['lanes']] if 'lanes' in q else [])]
def bay(q):return [q['r'],2 if q['side']=='right' else 1,i10(q.get('w',2.1)),i10(q.get('len',5.5)),LC.index(q.get('c','white')),*part(q)]
def ink(q):return [LC.index(q.get('c','white')),round(q.get('w',.15)*100),i10(q.get('dash',0)),i10(q.get('gap',0)),flat(q['p'])]
def lane(q):
    """길 한 줄: [번호, 반폭, 왼쪽, 오른쪽, 차로, 주차, 바닥, 바닥 쪽, 바닥 토막의 가운데 선]. 반폭 0 은 바닥만 적은 것"""
    o=[q['r'],i10(q.get('half',0)),i10(q['left']) if 'left' in q else -1,i10(q['right']) if 'right' in q else -1];f=q.get('finish')
    part=[flat(kerb(q,True))] if f and 'a' in q else []
    return o+tail(q.get('lanes',0),i10(q.get('parking',0)),FIN.index(f)+1 if f else 0,{None:0,'left':1,'right':2}[q.get('side')],*part)
# 답사로 놓은 등의 머리 자리(부품 기준 오른쪽, 앞, 높이 m). streetscape.js 가 여기에 밤 불빛을 켜고, 둘레 16m 에는 규칙 가로등을 세우지 않는다
HEAD={'lamp-twin':((-.72,0,5.72),(.72,0,5.72)),'lamp-y':((-1.5,0,6.72),(1.5,0,6.72)),'lamp-disc':((0,0,3.2),),'lamp-globe1':((0,0,2.7),),'lamp-globe2':((-.52,0,3.6),(.52,0,3.6)),'lamp-globe4':((0,0,3.9),),'lamp-bell':((0,0,4.08),),'light-cross':((0,1.1,4.2),),'lamp-8m':((0,1.72,7.71),),'lamp-6m':((0,1.05,5.78),)}
def heads(J):
    o=[]
    for p in J.get('kit',[]):
        k=p[4].get('s',1) if len(p)>4 else 1;q=math.radians(p[3])
        for r,f,h in HEAD.get(p[0],()):o+=[i10(p[1]+(f*math.sin(q)-r*math.cos(q))*k),i10(p[2]-(f*math.cos(q)+r*math.sin(q))*k),i10(h*k)]
    return o
def survey(all):
    # 뺄 것: [종류 비트, 폭 dm, 줄], 포장: [종류, 폭 dm, 줄]
    c=[[sum(1<<CUT.index(k) for k in set(q['k'])),i10(q.get('w',3)),flat(q['p'])] for J in all for q in J.get('cut',[])]
    # 답사한 구역에 적은 울타리와 담 자리에는 규칙으로 세운 것이 겹치지 않게 한다
    seen=[J for J in all if J.get('survey') or J.get('cut') or J.get('walks') or J.get('kit')]
    c+=[[3,24,flat(q['p'])] for J in seen for q in J['fences']]+[[7,26,flat(q['p'])] for J in seen for q in J['walls']]
    w=[[WK.index(q['t']),i10(q.get('w',2.5)),flat(q['p'])] for J in all for q in J.get('walks',[])]
    hide,skip=twins([q for J in all for q in J.get('roads',[])]);drop={r:set(k) for r,k in skip}
    for J in all:
        for q in J.get('skip',[]):drop.setdefault(q['r'],set()).update(q['seg'])
    for r in [r for r,k in drop.items() if len(k)>=len(D['r'][r]['p'])-1]:hide.append(r);del drop[r]
    skip=[[r,sorted(k)] for r,k in sorted(drop.items()) if r not in hide]
    return ('/* 로드뷰 답사로 적은 뺄 것과 보도 포장. tools/dressing_build.py 생성물이라 손대지 않는다(자료는 dressing/src). 읽는 쪽은 survey.js */\n'
      'window.SurveyData='+json.dumps({'k':CUT,'t':WK,'cut':c,'walks':w,'lamps':[v for J in all for v in heads(J)],'roads':[lane(q) for J in all for q in J.get('roads',[])],'paths':[[q['r'],flat(q['p'])] for J in all for q in J.get('roads',[])+J.get('ways',[]) if q.get('p')],'hide':hide,'skip':skip,'ways':[[q['r'],q['w']] for J in all for q in J.get('ways',[]) if 'w' in q],'lots':[flat(q['p']) for J in all for q in J.get('ground',[]) if q['t']=='asphalt'],'drains':[[i10(q.get('w',.5)),28,flat(kerb(q))] for J in all for q in J.get('drains',[])],'gaps':[[1,i10(q.get('w',3)),flat(q['p'])] for J in all for q in J.get('gaps',[])],'gone':[q['b'] for J in all for q in J.get('gone',[])],**{k:v for k,v in (('marks',[mark(q) for J in all for q in J.get('marks',[])]),('bays',[bay(q) for J in all for q in J.get('bays',[])]),('lines',[ink(q) for J in all for q in J.get('lines',[])]),('bare',[[q['r'],2 if q['side']=='right' else 1,*part(q)] for J in all for q in J.get('bare',[])])) if v},
      'tables':[[i10(q['p'][0]),i10(q['p'][1]),i10(q.get('w',0)),int(q.get('red',False))]+tail(i10(q.get('ramp',0))) for J in all for q in J.get('tables',[])],'humps':[[i10(q['p'][0]),i10(q['p'][1])]+tail(int(q.get('striped',True)),i10(q.get('w',0))) for J in all for q in J.get('humps',[])]},separators=(',',':'))+';\n')
GRATE=[]
def undrain(J):
    """턱 앞 격자 측구 줄(drains)과 같은 자리에 낱개로 적은 측구 부품은 뺀다"""
    if not GRATE:GRATE.extend((a,b) for f in sorted(SRC.glob('z*.json')) for q in json.loads(f.read_text(encoding='utf-8')).get('drains',[]) for P in [kerb(q)] for a,b in zip(P,P[1:]))
    J['kit']=[p for p in J['kit'] if not(p[0] in ('gutter-u','trench-1m') and any(sd(p[1],p[2],a,b)<3 for a,b in GRATE))]
def pack(J):
    def rows(l):
        T={}
        for t in sorted(l,key=lambda t:(t[0],t[1],t[2])):T.setdefault(t[0],[]).append((i10(t[1]),i10(t[2]),i10(t[3])))
        for s,l in T.items():
            a=b=0;o=[]
            for x,z,h in l:o+=[x-a,z-b,h];a,b=x,z
            T[s]=o
        return T
    o={'v':2,'zone':J['zone'],'trees':rows(t for t in J['trees'] if not t[4:]),'seenTrees':rows(t for t in J['trees'] if t[4:]),
     'groves':[[[SP.index(s) for s in g['sp']],[round(m*100) for m in g.get('mix',[1/len(g['sp'])]*len(g['sp']))],i10(g.get('h',[8,12])[0]),i10(g.get('h',[8,12])[1]),i10(g.get('gap',4.5)),flat(g['p'])] for g in J['groves']],
     'hedges':[[HS.index(h['sp']),i10(h.get('h',.7)),i10(h.get('w',.8)),flat(h['p'])] for h in J['hedges']],
     'shrubs':[[HS.index(h['sp']),i10(h.get('gap',1.2)),i10(h.get('h',0)),flat(h['p'])]+([flat(h['bed'])] if 'bed' in h else []) for h in J['shrubs']],
     'ground':[[GT.index(g['t']),flat(g['p'])] for g in J['ground']],
     'cars':[[i10(c[0]),i10(c[1]),round(c[2]),CK.index(c[3])] for c in J['cars']],
     'carRows':[[i10(c['a'][0]),i10(c['a'][1]),i10(c['b'][0]),i10(c['b'][1]),round(c['yaw']),int(c['n']),round(c.get('fill',.7)*100)] for c in J['carRows']],
     'walls':[[WT.index(w['t']),i10(w['h']),flat(w['p'])]+tail(rgb(w.get('c')),TOP.index(w.get('top','auto')),[FT.index(w['fence']['t']),i10(w['fence'].get('h',1.1)),rgb(w['fence'].get('c'))] if w.get('fence') else 0,int(w.get('stay',0))) for w in J['walls']],
     'fences':[[FT.index(w['t']),i10(w.get('h',1.2)),flat(w['p'])]+tail(rgb(w.get('c')),i10(w.get('base',0)),int(w.get('stay',0))) for w in J['fences']],
     'stairs':[[ST.index(s['t']),i10(s['a'][0]),i10(s['a'][1]),i10(s['b'][0]),i10(s['b'][1]),i10(s['w']),s.get('n',0),RL.index(s.get('rail','none')),1 if s.get('side',True) else 0] for s in J['stairs']],
     'kit':kit(J['kit']),'survey':1 if J.get('survey') or J['cut'] or J['walks'] or J['kit'] else 0,
     'roofs':{d:[RB.index(r['base']) if r['base'] else -1,[[RI.index(i[0])]+[i10(v) for v in i[1:6]]+[round(i[6])] for i in r['items']],[flat(g) for g in r['garden']]] for d,r in J['roofs'].items()},
     'props':[[PT.index(p[0]),i10(p[1]),i10(p[2]),round(p[3])] for p in J['props']]}
    return {k:v for k,v in o.items() if v or k in('v','zone')}
def bounds(J):
    P=[(t[1],t[2]) for t in J['trees']]+[(c[0],c[1]) for c in J['cars']]+[tuple(c[k]) for c in J['carRows'] for k in'ab']+[(p[1],p[2]) for p in J['props']]
    P+=[tuple(q) for k in('groves','hedges','shrubs','ground','walls','fences') for g in J[k] for q in g['p']]+[(p[1],p[2]) for p in J.get('kit',[])]+[(i[1],i[2]) for r in J['roofs'].values() for i in r['items']]
    P+=[tuple(q) for d in J['roofs'] for b in D['b'] if b['d']==d for q in b['p']]
    return [math.floor(min(p[0] for p in P)),math.floor(min(p[1] for p in P)),math.ceil(max(p[0] for p in P)),math.ceil(max(p[1] for p in P))] if P else None
def main():
    ap=argparse.ArgumentParser();ap.add_argument('files',nargs='*');ap.add_argument('--from',dest='src');ap.add_argument('--check',action='store_true');ap.add_argument('--strict',action='store_true');a=ap.parse_args()
    SRC.mkdir(parents=True,exist_ok=True)
    files=[Path(f) for f in a.files] or sorted(Path(a.src).glob('z*.json') if a.src else SRC.glob('z*.json'))
    if not files:sys.exit('자료 없음: '+str(a.src or SRC))
    bad=0;zones=[];seen=set();roofs={};made={};good=[]
    for f in files:
        raw=f.read_text(encoding='utf-8')
        try:J=json.loads(raw)
        except Exception as e:print('실패',f.name,'JSON',e);bad+=1;continue
        err,drop=check(J,len(raw.encode()))
        # 구역 경계에서 두 번 적은 나무(1.5m 안)와 옥상(먼저 적은 구역 우선)은 하나만
        keep=[]
        for t in J['trees']:
            k=(round(t[1]/1.5),round(t[2]/1.5))
            if k in seen:drop.append(f'trees: 겹침 {t}')
            else:seen.add(k);keep.append(t)
        J['trees']=keep
        for d in list(J['roofs']):
            if d in roofs:drop.append(f'roofs: {d}동은 {roofs[d]} 에 이미 있음');del J['roofs'][d]
            else:roofs[d]=J.get('zone')
        n={k:len(v) for k,v in J.items() if isinstance(v,(list,dict)) and v}
        print(('실패 ' if err else '통과 ')+f.name,n);[print('  오류',m) for m in err[:20]];[print('  뺌',m) for m in drop[:12]]
        if err or (a.strict and drop):bad+=1;continue
        undrain(J);good.append(J);bb=bounds(J)
        if bb:
            zones.append({'id':J['zone'],'f':J['zone']+'.json','bb':bb,'n':n});made[J['zone']]=(json.dumps(pack(J),ensure_ascii=False,separators=(',',':')),raw)
    if bad:print(f'{bad}개 파일 실패')
    if a.check:sys.exit(bool(bad))
    if a.files and not a.src:sys.exit('파일을 골라 만들 수는 없다. dressing/src 에 넣고 다시')
    for z in OUT.glob('*.json'):z.unlink()
    tot=0
    for k,(txt,raw) in made.items():
        (OUT/(k+'.json')).write_text(txt,encoding='utf-8');tot+=len(txt.encode())
        if a.src:(SRC/(k+'.json')).write_text(raw,encoding='utf-8')
    (OUT/'index.json').write_text(json.dumps({'v':2,'zones':zones},ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    js=survey(good);(ROOT/'survey-data.js').write_text(js,encoding='utf-8');print(f'survey-data.js {len(js.encode())/1024:.1f}KB')
    print(f'dressing/ {len(made)}개 구역, {tot/1024:.0f}KB');sys.exit(bool(bad))
if __name__=='__main__':main()
