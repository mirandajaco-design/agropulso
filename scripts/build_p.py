import pandas as pd, json
from _paths import DATA, WORK, PRODS, arg
MES={'ene':1,'feb':2,'mar':3,'abr':4,'may':5,'jun':6,'jul':7,'ago':8,'sep':9,'oct':10,'nov':11,'dic':12}
def load(f,enc):
  d=pd.read_csv(f,sep=';',encoding=enc,dtype=str)
  cols=[c for c in d.columns if not c.startswith('Unnamed')]
  d=d[cols]
  d=d.rename(columns={d.columns[0]:'Fecha'})
  d=d.rename(columns={[c for c in d.columns if c.startswith('Precio')][0]:'Precio'})
  d['Precio']=pd.to_numeric(d['Precio'].str.strip().str.replace('.','',regex=False).str.replace(',','.',regex=False),errors='coerce')
  d['m']=d['Fecha'].str[:3].str.lower().map(MES); d['y']='20'+d['Fecha'].str[-2:]
  return d.dropna(subset=['Precio','m'])[['y','m','Producto','Mercado','Precio']]
D=pd.concat([load(arg(1,'mensual_24.csv (serie mensual 2024 del SIPSA)'),'utf-8-sig'),load('/home/claude/z23/mensual 23.csv','latin-1')])
print(D.groupby('y').size().to_dict(), D['Producto'].nunique())
P=json.load(open(PRODS))
sip=json.load(open(DATA/'sipsa.json'))['productos']
ser={}
for (pr,mk,y),v in D.groupby(['Producto','Mercado','y']): ser.setdefault(pr.lower(),{}).setdefault(mk,{})[y]={str(int(a)):round(b) for a,b in zip(v['m'],v['Precio'])}
PREF=['Bogotá, D.C., Corabastos','Medellín, Central Mayorista de Antioquia','Cali, Cavasa','Bucaramanga, Centroabastos','Barranquilla, Barranquillita','Pereira, Mercasa']
out={};miss=[]
for pid,name,sn,var,fb in P:
  q=(sn or name).lower()
  if q not in ser: miss.append(sn or name); continue
  want=(sip.get(pid,{}).get('bogota') or {}).get('market')
  def score(it):
    mk,ys=it; full=sum(1 for v in ys.values() if len(v)>=10)
    return (full, mk==want, -PREF.index(mk) if mk in PREF else -99, mk.startswith('Bogotá'), sum(len(v) for v in ys.values()))
  mk,ys=max(ser[q].items(),key=score)
  ys={y:v for y,v in ys.items() if len(v)>=6}
  if not ys or max(len(v) for v in ys.values())<10: miss.append(sn or name); continue
  out[pid]={'mercado':mk,'anios':ys}
json.dump(out,open(DATA/'sipsa-p.json','w'),ensure_ascii=False)
print(len(out),'productos;',sum(1 for v in out.values() if len(v['anios'])>1),'con 2 años; sin:',miss)
