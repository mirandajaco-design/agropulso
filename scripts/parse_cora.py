import re,json,unicodedata
from _paths import DATA, WORK, PRODS, arg
L=open(WORK/'bd.txt').read().splitlines()
R=re.compile(r'^(?P<n>\S.*?)\s{2,}(?P<pres>\S.*?)\s{2,}(?P<cant>\d+)\s+(?P<uni>\S.*?)\s{2,}\$(?P<ex>[\d,]+)\s+\$(?P<pr>[\d,]+)\s+\$(?P<pu>[\d,]+)\s+(?P<var>\S.*)$')
rows=[]
for l in L:
  m=R.match(l.strip())
  if m:
    d=m.groupdict()
    for k in ('ex','pr','pu'): d[k]=int(d[k].replace(',',''))
    d['cant']=int(d['cant']); d['n']=d['n'].strip(); d['pres']=d['pres'].strip(); d['var']=d['var'].strip()
    rows.append(d)
print(len(rows)); print(sorted(set(r['pres'] for r in rows)))
json.dump(rows,open(WORK/'cora_rows.json','w'),ensure_ascii=False)
