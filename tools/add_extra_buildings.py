"""tools/extra_buildings.json 의 건물을 campus.json(b 배열)에 덧붙인다. 같은 동번호(d 또는 al)가 이미 있으면 건너뛴다.
python3 tools/add_extra_buildings.py [campus.json]   (build_campus.py 도 끝에서 merge() 를 부른다)"""
import json,os,sys
HERE=os.path.dirname(os.path.abspath(__file__))
def merge(out,extra_path=os.path.join(HERE,'extra_buildings.json'),only=None):
  ex=json.load(open(extra_path,encoding='utf-8'))
  have=set()
  for b in out['b']:
    if b.get('d'):have.add(b['d'])
    for a in b.get('al') or []:have.add(a)
  added=[]
  for e in ex['b']:
    if e['d'] in have or (only is not None and e['d'] not in only):continue
    b={k:v for k,v in e.items() if not k.startswith('_')}
    if 'c' not in b:  # A surveyed collision outline may have a pre-existing game entrance anchor.
      p=b['p'];b['c']=[round(sum(q[0] for q in p)/len(p),1),round(sum(q[1] for q in p)/len(p),1)]
    b={k:b.get(k) for k in ['n','d','al','en','fl','h','hs','p','c','k','in','mat','col','rcol']}
    if e.get('shelterType'):b['shelterType']=e['shelterType']
    out['b'].append(b);added.append(b['d'])
  return added

def write_campus(campus, path):
  # Whole metres occur throughout the DEM and footprint coordinates. Omit
  # redundant decimals while preserving signed zero and all survey precision.
  def compact(value):
    if isinstance(value, float) and value != 0 and value.is_integer():
      return int(value)
    if isinstance(value, (list, tuple)):
      return [compact(item) for item in value]
    if isinstance(value, dict):
      return {key: compact(item) for key, item in value.items()}
    return value

  with open(path, 'w', encoding='utf-8') as output:
    json.dump(compact(campus), output, ensure_ascii=False, separators=(',', ':'))

if __name__=='__main__':
  fn=sys.argv[1] if len(sys.argv)>1 else 'campus.json'
  c=json.load(open(fn,encoding='utf-8'))
  a=merge(c)
  DROP={'위험물저장고'}  # 위치가 실제와 맞지 않아 뺀 건물
  c['b']=[b for b in c['b'] if b.get('n') not in DROP]
  write_campus(c, fn)
  print('added',a)
