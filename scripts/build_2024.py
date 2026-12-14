import pandas as pd, json
from _paths import DATA, WORK, PRODS, arg
d=pd.read_csv(arg(1,'mensual_24.csv (serie mensual 2024 del SIPSA)'),sep=';',encoding='utf-8-sig',dtype=str)
d.columns=['Fecha','Grupo','Producto','CPC','Mercado','Precio']
d['Precio']=d['Precio'].str.strip().str.replace('.','',regex=False).str.replace(',','.',regex=False)
d['Precio']=pd.to_numeric(d['Precio'],errors='coerce')
MES={'ene':1,'feb':2,'mar':3,'abr':4,'may':5,'jun':6,'jul':7,'ago':8,'sep':9,'oct':10,'nov':11,'dic':12}
d['m']=d['Fecha'].str[:3].str.lower().map(MES)
d=d.dropna(subset=['Precio','m'])
print(d['Producto'].nunique(),'productos', d['Mercado'].nunique(),'mercados', sorted(d['m'].unique()))
P=json.load(open(PRODS))
sip=json.load(open(DATA/'sipsa.json'))['productos']
g=d.groupby(['Producto','Mercado'])
series={k:dict(zip(v['m'].astype(int),v['Precio'])) for k,v in g}
byprod={}
for (pr,mk),s in series.items(): byprod.setdefault(pr.lower(),[]).append((mk,s))
PREF=['Bogotá, D.C., Corabastos','Medellín, Central Mayorista de Antioquia','Cali, Cavasa','Bucaramanga, Centroabastos','Barranquilla, Barranquillita','Pereira, Mercasa']
out={};miss=[]
for pid,name,sn,var,fb in P:
  q=(sn or name).lower()
  if q not in byprod: miss.append(sn or name); continue
  cands=byprod[q]
  want=(sip.get(pid,{}).get('bogota') or {}).get('market')
  def score(c):
    mk,s=c; return (len(s)>=12, mk==want, -PREF.index(mk) if mk in PREF else -99, mk.startswith('Bogotá'), len(s))
  mk,s=max(cands,key=score)
  if len(s)<10: miss.append(sn or name); continue
  out[pid]={'mercado':mk,'meses':{str(k):round(v) for k,v in s.items()}}
json.dump(out,open(DATA/'sipsa-2024.json','w'),ensure_ascii=False)
print(len(out),'con serie 2024 (>=10 meses);',len(miss),'sin'); print(miss)
print(out.get('aguacate-hass'))
