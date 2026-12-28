#!/usr/bin/env python3
"""강좌 목록을 열별로 눌러 담는다(첫 화면 크기를 줄이려고, 2026-12-26). 한 줄씩 쓰던 옛 모양 763KB(gzip 125KB)가 1/3 로 준다.
  python3 tools/pack_courses.py <옛 모양.json> [courses-v2.json]     tools/build_courses.py 가 부르거나 따로 돌린다
푸는 쪽은 index.html 의 courseRows(차례로 옛 모양의 줄을 돌려준다). 줄의 뜻은 f 에 적힌 순서 그대로다.
모양 v2: n 처음 나온 순서의 과목 이름, ni 이름 고르기(0 새 이름, 1 앞줄과 같음, 그 밖은 번호+2), cd 강좌번호 앞부분(앞줄과 같으면 빈 줄), sc 분반,
  k 이름표로 바꾼 칸 {칸 번호:[값들,번호들](값이 열 가지 이하면 번호를 한 자리씩 이어 붙인 문자열)}, v 숫자 칸 {칸 번호:값들}, tn 줄마다 수업 수(한 자리이면 이어 붙인 문자열), td 요일, ts 시작 분, tl 길이 분, r '동/호' 이름들, tr 그 번호"""
import json,sys,gzip
from collections import Counter
def room_table(col):
    # 한 건물의 강의실을 붙여 두면 동 번호가 압축 사전에 남는다.
    u=sorted(set(col))
    ix={v:i for i,v in enumerate(u)}
    return u,[ix[v] for v in col]
def compact(nums):
    return ''.join(map(str,nums)) if max(nums,default=0)<10 else nums
def column(col):
    # 큰 이름표에서 짧은 번호를 자주 쓰는 값에 배정한다. 같은 횟수면 첫 등장 순서를 지킨다.
    counts=Counter(col)
    u=list(counts)
    if len(u)>10:u.sort(key=counts.get,reverse=True)
    ix={v:i for i,v in enumerate(u)}
    return u,compact([ix[v] for v in col])
def pack(D):
    c=D['c'];n=[];ix={};ni=[];last=None
    for r in c:
        if r[0]==last:ni.append(1)
        elif r[0] in ix:ni.append(ix[r[0]]+2)
        else:ix[r[0]]=len(n);n.append(r[0]);ni.append(0)
        last=r[0]
    cd=[];last=None
    for r in c:
        a=r[1][:-5];assert r[1][-5]=='(' and r[1][-1]==')' and r[1][-4:-1].isdigit(),r[1];cd.append('' if a==last else a);last=a
    S=[q for r in c for q in r[11]];u,tr=room_table([q[3]+'/'+q[4] for q in S])
    return {**{k:D[k] for k in ('sem','src','f')},'v2':1,'n':n,'ni':ni,'cd':'\n'.join(cd),'sc':[int(r[1][-4:-1]) for r in c],'k':{i:column([r[i] for r in c]) for i in (2,3,4,5,6,7,10)},'v':{i:[r[i] for r in c] for i in (8,9)},
        'tn':compact([len(r[11]) for r in c]),'td':[q[0] for q in S],'ts':[q[1] for q in S],'tl':[q[2]-q[1] for q in S],'r':u,'tr':tr}
def rows(P):
    cd=P['cd'].split('\n');t=0;name=code=None;fresh=0;o=[]
    for i,k in enumerate(P['ni']):
        if k==0:name=P['n'][fresh];fresh+=1
        elif k>1:name=P['n'][k-2]
        code=cd[i] or code;r=[name,f"{code}({P['sc'][i]:03d})"]+[None]*9+[[]]
        for j,(u,ix) in P['k'].items():r[int(j)]=u[int(ix[i])]
        for j,v in P['v'].items():r[int(j)]=v[i]
        for _ in range(int(P['tn'][i])):b,h=P['r'][P['tr'][t]].split('/',1);r[11].append([P['td'][t],P['ts'][t],P['ts'][t]+P['tl'][t],b,h]);t+=1
        o.append(r)
    return o
if __name__=='__main__':
    src=sys.argv[1];D=json.load(open(src,encoding='utf-8'));P=pack(D);assert rows(P)==D['c'],'풀면 처음과 달라짐'
    b=json.dumps(P,ensure_ascii=False,separators=(',',':')).encode();open(sys.argv[2] if len(sys.argv)>2 else 'courses-v2.json','wb').write(b);print(f"{len(D['c'])}강좌, {len(b)//1024}KB, gzip {len(gzip.compress(b,9))//1024}KB")
