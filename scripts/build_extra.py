import json,re,unicodedata,statistics
from _paths import DATA, WORK, PRODS, arg
cat=json.load(open(WORK/'sipsa_full.json'))
sip=json.load(open(DATA/'sipsa.json'))
men=json.load(open(DATA/'sipsa-mensual.json'))
raw=json.load(open(WORK/'mensual.json'))
used={h['sipsaName'] for v in sip['productos'].values() for h in v.values()}
CATG=['Hortalizas','Frutas','Tubérculos y Raíces','Granos y Legumbres','Huevos y Lácteos','Carnes y Pollo','Pescados','Procesados']
PREF={'bogota':['Bogotá, D.C., Corabastos'],'medellin':['Medellín, Central Mayorista de Antioquia'],'cali':['Cali, Cavasa','Cali, Santa Elena'],'barranquilla':['Barranquilla, Granabastos','Barranquilla, Barranquillita'],'bucaramanga':['Bucaramanga, Centroabastos'],'pereira':['Pereira, Mercasa','Pereira, La 41-Impala']}
PFX={'bogota':'Bogotá','medellin':'Medellín','cali':'Cali','barranquilla':'Barranquilla','bucaramanga':'Bucaramanga','pereira':'Pereira'}
HUB={h:PREF[h]+[x for x in cat['mk'] if x.startswith(PFX[h]) and x not in PREF[h]] for h in PREF}
idx={}; nat={}
for mi,pi,mn,mx,md,t in cat['rows']:
  p=cat['pr'][pi]; m=cat['mk'][mi]
  nat.setdefault(p,[]).append(md)
  if t!='n.d.': idx[(m,p)]=(mn,mx,md,t)
def slug(s): return re.sub(r'[^a-z0-9]+','-',unicodedata.normalize('NFD',s).encode('ascii','ignore').decode().lower()).strip('-')
POR_UNIDAD=re.compile(r'^(Huevo|Aceite vegetal mezcla$|Jugo de frutas$|Vinagre$)')
extra=[];skip=[]
for pi,p in enumerate(cat['pr']):
  if p in used: continue
  if POR_UNIDAD.match(p): skip.append(p); continue
  pid='sipsa-'+slug(p)
  hubs={}
  for h,mks in HUB.items():
    hit=next(((mk,idx[(mk,p)]) for mk in mks if (mk,p) in idx),None)
    if hit: mk,(mn,mx,md,t)=hit; hubs[h]={'market':mk,'min':mn,'max':mx,'med':md,'tend':t,'sipsaName':p}
  base=hubs['bogota']['med'] if 'bogota' in hubs else round(statistics.median(nat[p]))
  extra.append({'id':pid,'name':p,'category':CATG[cat['g'][pi]],'base':base,'mercados':len(nat[p])})
  if hubs: sip['productos'][pid]=hubs
  # serie mensual si el nombre coincide exacto
  if p in raw: men['productos'][pid]={'nombre':p,'ciudades':{h:raw[p][h] for h in PFX if h in raw[p]}}
json.dump(sip,open(DATA/'sipsa.json','w'),ensure_ascii=False)
json.dump(men,open(DATA/'sipsa-mensual.json','w'),ensure_ascii=False)
json.dump(extra,open(DATA/'sipsa-extra.json','w'),ensure_ascii=False)
print(len(extra),'extra; omitidos',skip); print(sum(1 for e in extra if e['id'] in sip['productos']),'con hubs')
