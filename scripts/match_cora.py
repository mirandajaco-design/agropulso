import json,re,unicodedata
from _paths import DATA, WORK, PRODS, arg
rows=json.load(open(WORK/'cora_rows.json'))
P=json.load(open(PRODS))
sip=json.load(open(DATA/'sipsa.json'))['productos']
def norm(s): return [w for w in re.sub(r'[^a-z0-9 ]',' ',unicodedata.normalize('NFD',s).encode('ascii','ignore').decode().lower()).split() if w not in('de','del','y','la','el','con','sin','o','fresco','fresca','entero','entera','primera','nacional','importado','importada')]
for r in rows: r['t']=norm(r['n'])
res={}
for pid,name,sn,var,fb in P:
  q=norm(sn or name)
  if not q: continue
  best=None
  for r in rows:
    if r['t'][0]!=q[0]: continue
    common=len(set(q)&set(r['t'])); extra=len(set(r['t'])-set(q)); miss=len(set(q)-set(r['t']))
    sc=common*3-extra-miss*1.5
    if best is None or sc>best[0]: best=(sc,r)
  if best and best[0]>=2.5: res[pid]=(sn or name,best[1])
for pid,(q,r) in res.items():
  b=(sip.get(pid,{}).get('bogota') or {}).get('med')
  print(f"{pid[:26]:26} {q[:28]:28} <- {r['n'][:26]:26} {r['pres']:12} {r['cant']:>3} pu={r['pu']:>7} sipsa={b}")
print(len(res))
json.dump({k:v[1]['n'] for k,v in res.items()},open(WORK/'cora_match_auto.json','w'),ensure_ascii=False)
