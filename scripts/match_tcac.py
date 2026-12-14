import json,re,unicodedata
from _paths import DATA, WORK, PRODS, arg
T=json.load(open(WORK/'tcac.json'))
def clean(k): return re.sub(r'^(Tabla del?|alimentos|proximal de|proximal|contenido de|contenido|vitaminas|hidrosolubles|minerales|Tabla de)\s+','',re.sub(r'^(Tabla del?|alimentos|proximal de|proximal|contenido de|contenido|vitaminas|hidrosolubles|minerales|Tabla de)\s+','',k))
TC={}
for n,v in T.items():
  e={'nombre':v['nombre']}
  for k,x in v.items():
    if k=='nombre': continue
    e[clean(k.split(':',1)[1])]=x
  TC[int(n)]=e
def norm(s): return [w for w in re.sub(r'[^a-z0-9 ]',' ',unicodedata.normalize('NFD',s).encode('ascii','ignore').decode().lower()).split() if w not in ('de','del','y','con','sin','en','la','el','los','las','tipo','importado','importada','nacional','fresco','fresca','entero','entera')]
GOOD=('crudo','cruda','maduro','madura','pulpa','fresco','fresca','hojas','grano','seco','seca')
BAD=('cocido','cocida','frito','frita','jugo','enlatado','deshidratado','harina','sopa','asado','asada','dulce','mermelada','nectar','salsa','almibar','compota','pure','encurtido','precocido','hervido','hervida','horneado','sudado','polvo','bocadillo','concentrado','refresco','preparado','apanado','ahumado')
SYN={'ahuyama':['ahuyama','zapallo'],'patilla':['patilla','sandia'],'habichuela':['habichuela'],'arveja':['arveja'],'platano':['platano'],'frijol':['frijol'],'cebolla':['cebolla'],'pimenton':['pimenton'],'tomate':['tomate']}
def best(q):
  qt=norm(q)
  if not qt: return None
  head=qt[0]
  cands=[]
  for n,e in TC.items():
    if 'Energia kcal' not in e and 'Proteína' not in e: continue
    nt=norm(e['nombre'])
    if not nt or nt[0]!=head: continue
    sc=len(set(qt)&set(nt))*3 - len(set(nt)-set(qt))*0.5
    sc+=sum(1 for w in nt if w in GOOD)*0.8
    sc-=sum(1 for w in nt if w in BAD)*4
    cands.append((sc,n))
  if not cands: return None
  cands.sort(reverse=True)
  sc,n=cands[0]
  if sc<2: return None
  return n
