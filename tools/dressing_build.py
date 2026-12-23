#!/usr/bin/env python3
"""구역 단장 자료 합치기 (campus-dressing.js 가 읽는 dressing/*.json 만들기)
  python3 tools/dressing_build.py                     dressing/src/z*.json 을 검사하고 dressing/z*.json, dressing/index.json 을 만든다
  python3 tools/dressing_build.py --from /tmp/dress   먼저 그 폴더의 z*.json 을 dressing/src 로 가져온다
  python3 tools/dressing_build.py --check             검사만(파일을 쓰지 않음). 파일 이름을 더 적으면 그 파일만
검사(예전 check_dress.py): 형식과 이름, 나무와 생울타리가 건물 안이나 차도 위인지, 차와 소품이 건물 안인지, 옥상 설비가 건물 밖인지, 60KB 이하.
형식이 깨진 항목은 실패(exit 1). 자리가 잘못된 항목은 알리고 출력에서 뺀다(--strict 면 실패). 게임도 놓기 전에 다시 거른다.
압축(v2): 좌표는 0.1m 정수, 다각형과 줄은 [x0,z0,dx,dz,...] 차이값, 나무는 종별 [dx,dz,높이dm,...]. src, note 는 dressing/src 에만 남긴다."""
import json,sys,math,shutil,argparse
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent;OUT=ROOT/'dressing';SRC=OUT/'src'
SP=['zelkova','cherry','pine','maple','ginkgo','metasequoia','oak','fir','magnolia'];HS=['boxwood','azalea','yew','euonymus']
GT=['soil','ivy','leaf','gravel','mulch','paver','concrete','deck','worn','asphalt'];CK=['sedan','suv','hatch','van','truck','bus','compact']
WT=['stone','concrete','block'];FT=['greenmesh','rail','guardrail'];RB=['green','grey','white','gravel','metal','brown'];RI=['hvac','tank','stair','solar','duct','fan','skylight']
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
    for P,d,a,b,c,e in B:
        if a<=x<=b and c<=z<=e and inp(x,z,P):return d or '?'
def sd(x,z,p,q):
    dx,dz=q[0]-p[0],q[1]-p[1];l=dx*dx+dz*dz;t=0 if l==0 else max(0,min(1,((x-p[0])*dx+(z-p[1])*dz)/l));return math.hypot(x-p[0]-t*dx,z-p[1]-t*dz)
SEG=[(p[i],p[i+1],WD[r['t']]) for r in D['r'] if r['t'] in WD and not r.get('tu') for p in [r['p']] for i in range(len(p)-1)]
def road(x,z,pad=0):
    return any(sd(x,z,a,b)<w+pad for a,b,w in SEG if min(a[0],b[0])-9<=x<=max(a[0],b[0])+9 and min(a[1],b[1])-9<=z<=max(a[1],b[1])+9)
DS={b['d'] for b in D['b']}
num=lambda *v:all(isinstance(q,(int,float)) and not isinstance(q,bool) and math.isfinite(q) for q in v)
poly=lambda P,n:isinstance(P,list) and len(P)>=n and all(isinstance(q,list) and len(q)==2 and num(*q) for q in P)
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
    keep('trees',lambda t:t[0] in SP and num(*t[1:4]) and 2<=t[3]<=25,lambda t:'건물 안' if bld(t[1],t[2]) else '차도 위' if road(t[1],t[2],.3) else None)
    keep('groves',lambda g:g['sp'] and set(g['sp'])<=set(SP) and poly(g['p'],3) and g.get('gap',4)>=3 and num(*g.get('h',[8,12])),none)
    keep('hedges',lambda h:h['sp'] in HS and poly(h['p'],2),lambda h:next((f'{"건물 안" if bld(*p) else "차도 위"} {p}' for p in h['p'] if bld(*p) or road(*p)),None))
    keep('shrubs',lambda h:h['sp'] in HS and poly(h['p'],3),none);keep('ground',lambda h:h['t'] in GT and poly(h['p'],3),none)
    keep('cars',lambda c:c[3] in CK and num(*c[:3]),lambda c:'건물 안' if bld(c[0],c[1]) else None)
    keep('carRows',lambda c:num(*c['a'],*c['b'],c['yaw']) and len(c['a'])==2 and len(c['b'])==2 and c['n']>0,none)
    keep('walls',lambda w:w['t'] in WT and .2<=w['h']<=5 and poly(w['p'],2),none);keep('fences',lambda w:w['t'] in FT and poly(w['p'],2),none)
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
def pack(J):
    T={}
    for s,x,z,h in sorted(J['trees'],key=lambda t:(t[0],t[1],t[2])):T.setdefault(s,[]).append((i10(x),i10(z),i10(h)))
    for s,l in T.items():
        a=b=0;o=[]
        for x,z,h in l:o+=[x-a,z-b,h];a,b=x,z
        T[s]=o
    o={'v':2,'zone':J['zone'],'trees':T,
     'groves':[[[SP.index(s) for s in g['sp']],[round(m*100) for m in g.get('mix',[1/len(g['sp'])]*len(g['sp']))],i10(g.get('h',[8,12])[0]),i10(g.get('h',[8,12])[1]),i10(g.get('gap',4.5)),flat(g['p'])] for g in J['groves']],
     'hedges':[[HS.index(h['sp']),i10(h.get('h',.7)),i10(h.get('w',.8)),flat(h['p'])] for h in J['hedges']],
     'shrubs':[[HS.index(h['sp']),i10(h.get('gap',1.2)),i10(h.get('h',0)),flat(h['p'])] for h in J['shrubs']],
     'ground':[[GT.index(g['t']),flat(g['p'])] for g in J['ground']],
     'cars':[[i10(c[0]),i10(c[1]),round(c[2]),CK.index(c[3])] for c in J['cars']],
     'carRows':[[i10(c['a'][0]),i10(c['a'][1]),i10(c['b'][0]),i10(c['b'][1]),round(c['yaw']),int(c['n']),round(c.get('fill',.7)*100)] for c in J['carRows']],
     'walls':[[WT.index(w['t']),i10(w['h']),flat(w['p'])] for w in J['walls']],'fences':[[FT.index(w['t']),i10(w.get('h',1.2)),flat(w['p'])] for w in J['fences']],
     'roofs':{d:[RB.index(r['base']) if r['base'] else -1,[[RI.index(i[0])]+[i10(v) for v in i[1:6]]+[round(i[6])] for i in r['items']],[flat(g) for g in r['garden']]] for d,r in J['roofs'].items()},
     'props':[[PT.index(p[0]),i10(p[1]),i10(p[2]),round(p[3])] for p in J['props']]}
    return {k:v for k,v in o.items() if v or k in('v','zone')}
def bounds(J):
    P=[(t[1],t[2]) for t in J['trees']]+[(c[0],c[1]) for c in J['cars']]+[tuple(c[k]) for c in J['carRows'] for k in'ab']+[(p[1],p[2]) for p in J['props']]
    P+=[tuple(q) for k in('groves','hedges','shrubs','ground','walls','fences') for g in J[k] for q in g['p']]+[(i[1],i[2]) for r in J['roofs'].values() for i in r['items']]
    P+=[tuple(q) for d in J['roofs'] for b in D['b'] if b['d']==d for q in b['p']]
    return [math.floor(min(p[0] for p in P)),math.floor(min(p[1] for p in P)),math.ceil(max(p[0] for p in P)),math.ceil(max(p[1] for p in P))] if P else None
def main():
    ap=argparse.ArgumentParser();ap.add_argument('files',nargs='*');ap.add_argument('--from',dest='src');ap.add_argument('--check',action='store_true');ap.add_argument('--strict',action='store_true');a=ap.parse_args()
    SRC.mkdir(parents=True,exist_ok=True)
    files=[Path(f) for f in a.files] or sorted(Path(a.src).glob('z*.json') if a.src else SRC.glob('z*.json'))
    if not files:sys.exit('자료 없음: '+str(a.src or SRC))
    bad=0;zones=[];seen=set();roofs={};made={}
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
        bb=bounds(J)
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
    print(f'dressing/ {len(made)}개 구역, {tot/1024:.0f}KB');sys.exit(bool(bad))
if __name__=='__main__':main()
