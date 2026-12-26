import pandas as pd,re,json,collections
d=pd.read_excel('snu/courses_2026-1.xls',header=2,dtype=str).fillna('')
camp=json.load(open('campus_new.json'))
have=set()
for b in camp['b']:
  if b['d']:have.add(b['d'])
  for a in b.get('al') or []:have.add(a)
DAY={'월':0,'화':1,'수':2,'목':3,'금':4,'토':5}
def room(x):
  x=re.sub(r'\(.*','',x.strip())
  if not x or x[0] in '#*':return None
  p=x.split('-')
  if len(p)>=3 and re.fullmatch(r'\d{1,2}',p[1]):return p[0]+'-'+p[1],'-'.join(p[2:])
  if len(p)>=2:return p[0],'-'.join(p[1:])
  return None
out=[];miss=collections.Counter()
for _,r in d.iterrows():
  ts=[t.strip() for t in r['수업교시'].split('/') if t.strip()]
  rs=[x for x in r['강의실(동-호)(#연건, *평창)'].split('/')]
  slots=[]
  for i,t in enumerate(ts):
    m=re.match(r'(.)\((\d+):(\d+)~(\d+):(\d+)\)',t)
    if not m or m.group(1) not in DAY:continue
    rm=room(rs[i] if i<len(rs) else (rs[0] if rs else ''))
    if not rm:continue
    bd,ro=rm
    if bd not in have:
      if '-' in bd and bd.split('-')[0] in have:bd=bd.split('-')[0]
      else:miss[bd]+=1;continue
    slots.append([DAY[m.group(1)],int(m.group(2))*60+int(m.group(3)),int(m.group(4))*60+int(m.group(5)),bd,ro])
  if not slots:continue
  slots.sort(key=lambda x:(x[0],x[1]));m=[]
  for x in slots:
    if m and m[-1][0]==x[0] and m[-1][3]==x[3] and m[-1][4]==x[4] and x[1]-m[-1][2]<=15:m[-1][2]=max(m[-1][2],x[2])
    else:m.append(x)
  slots=m
  cap=re.match(r'\d+',r['정원']);cap=int(cap.group()) if cap else 0
  try:en=int(r['수강신청인원'])
  except:en=0
  yr=re.match(r'\d',r['학년']);yr=int(yr.group()) if yr else 0
  sub=r['부제명'].strip()
  out.append([r['교과목명'].strip()+(' ('+sub+')' if sub else ''),r['교과목번호']+'('+r['강좌번호']+')',r['개설대학'],r['개설학과'],r['교과구분'],yr,r['이수과정'],int(float(r['학점'] or 0)),cap,en,r['강의언어'],slots])
json.dump({'sem':'2026학년도 1학기','src':'서울대학교 수강신청 사이트 강좌검색(sugang.snu.ac.kr), 담당교수 정보는 제외','f':['name','code','college','dept','cat','year','level','credit','cap','enrolled','lang','slots'],'c':out},open('/tmp/courses-rows.json','w'),ensure_ascii=False,separators=(',',':'))
import subprocess,sys,pathlib;subprocess.run([sys.executable,str(pathlib.Path(__file__).with_name('pack_courses.py')),'/tmp/courses-rows.json','courses-v2.json'],check=True)  # 열별로 눌러 담기(첫 화면 크기)
import os;print(len(out),os.path.getsize('courses-v2.json'));print(miss.most_common(20))
