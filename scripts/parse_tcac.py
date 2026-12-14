import pdfplumber,json,re,collections
from _paths import DATA, WORK, PRODS, arg
F=arg(1,'tabla-de-composicion-alimentos-colombianos-2015.pdf')
pdf=pdfplumber.open(F)
RANGES={'proximal':(115,158),'minerales':(159,194),'liposolubles':(195,202),'hidrosolubles':(203,226)}
NUM=re.compile(r'^-?\d+(,\d+)?$')
foods=collections.defaultdict(dict); names={}; grupos={}
for tabla,(a,b) in RANGES.items():
  for pn in range(a,b+1):
    pg=pdf.pages[pn-1]; ws=pg.extract_words(keep_blank_chars=False)
    # header: words containing 'promedio'
    hdr_end=max([w['bottom'] for w in ws if w['text'] in('promedio','calificación','identificación','Identificación')] or [0])
    if not hdr_end: continue
    H=[w for w in ws if w['bottom']<=hdr_end+1]
    proms=[w for w in H if w['text']=='promedio']
    cols=[]
    for pw in proms:
      cx=(pw['x0']+pw['x1'])/2
      above=[w for w in H if w['bottom']<pw['top']+1 and pw['x0']-4<=(w['x0']+w['x1'])/2<=pw['x1']+4 and w['text'] not in('promedio','desviación','calificación')]
      above.sort(key=lambda w:w['top'])
      label=' '.join(w['text'] for w in above).strip()
      cols.append((cx,label))
    idw=[w for w in H if w['text'].lower() in('identificación','número','núm.')]
    nomw=[w for w in H if w['text'].upper()=='NOMBRE']
    nw=[w for w in H if w['text'] in('n','N')]
    kc=[w for w in H if w['text']=='(kcal)']
    if kc: cols.append(((kc[0]['x0']+kc[0]['x1'])/2,'Energia kcal'))
    if not idw or not nomw or not cols: continue
    idx0=min(w['x0'] for w in idw)-8; idx1=max(w['x1'] for w in idw)+4
    nx0=nomw[0]['x0']-58; nx1=(nw[0]['x0']-3) if nw else nomw[0]['x1']+120
    body=[w for w in ws if w['top']>hdr_end+1]
    rows=[w for w in body if idx0<=w['x0']<=idx1 and re.fullmatch(r'\d{1,3}',w['text'])]
    for r in rows:
      rt=r['top']; num=int(r['text'])
      line=[w for w in body if abs(w['top']-rt)<1.5]
      nm=[w for w in body if abs(w['top']-rt)<9.5 and nx0<=w['x0']<nx1 and not (abs(w['top']-rt)>=1.5 and NUM.match(w['text']))]
      nm.sort(key=lambda w:(round(w['top']),w['x0']))
      name=' '.join(w['text'] for w in nm)
      # group col words before name: take from line words between idx1 and nx0
      for cx,label in cols:
        hit=[w for w in line if abs((w['x0']+w['x1'])/2-cx)<14 and NUM.match(w['text'])]
        if hit: foods[num][f'{tabla}:{label}']=float(hit[0]['text'].replace(',','.'))
      if tabla=='proximal' and (num not in names or len(name)>len(names[num])): names[num]=name
      elif num not in names: names[num]=name
print(len(foods))
out={n:{'nombre':names.get(n,''),**v} for n,v in foods.items()}
json.dump(out,open(WORK/'tcac.json','w'),ensure_ascii=False,indent=0)
labels=collections.Counter(k for v in foods.values() for k in v)
print(labels.most_common(40))
for n in (14,272,321):
  print(n,out.get(n))
