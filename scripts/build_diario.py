import openpyxl,json,re
from _paths import DATA, WORK, PRODS, arg
ws=openpyxl.load_workbook(arg(1,'anex-SIPSADiario-<fecha>.xlsx'),read_only=True,data_only=True)['Boletín diario']
rows=[list(r) for r in ws.iter_rows(values_only=True)]
hi=next(i for i,r in enumerate(rows) if r and any(c=='Precio $/Kg' for c in r if c))
h=rows[hi]; c0=next(i for i,c in enumerate(h) if c=='Precio $/Kg')
ciudades=[(i,re.sub(r'\s+',' ',str(c)).strip()) for i,c in enumerate(h) if c and i>c0]
data={}
for r in rows[hi+2:]:
  if not r or not r[c0] or not isinstance(r[c0],str): continue
  name=re.sub(r'\s+',' ',r[c0]).strip()
  vals={}
  for i,cn in ciudades:
    p,v=r[i],r[i+1] if i+1<len(r) else None
    if isinstance(p,(int,float)): vals[cn]={'precio':round(p),'var':round(v*100,1) if isinstance(v,(int,float)) else None}
  if vals: data[name]=vals
print(len(data), [c for _,c in ciudades])
MAP={'Ahuyama':'ahuyama-zapallo','Arveja verde en vaina':'arveja-verde','Cebolla cabezona blanca':'cebolla-cabezona','Cebolla junca':'cebolla-junca','Chócolo mazorca':'sipsa-chocolo-mazorca','Habichuela':'habichuela-verde','Lechuga Batavia':'lechuga-batavia','Pepino cohombro':'pepino-cohombro','Pimentón':'pimenton-rojo','Remolacha':'remolacha-roja','Zanahoria':'zanahoria-chantenay','Coco':'sipsa-coco','Granadilla':'granadilla-huila','Limón común':'sipsa-limon-comun','Limón Tahití':'limon-tahiti','Lulo':'lulo-castilla','Mango Tommy':'mango-tommy','Manzana royal gala':'sipsa-manzana-royal-gala-importada','Maracuyá':'maracuya-huilense','Mora de Castilla':'mora-castilla','Papaya Maradol':'papaya-maradol','Tomate de árbol':'tomate-de-arbol','Papa criolla':'papa-criolla','Plátano guineo':'sipsa-platano-guineo','Plátano hartón verde':'platano-harton'}
ids={p[0] for p in json.load(open(PRODS))}
out={}
for n,pid in MAP.items():
  if n in data and pid in ids: out[pid]={'nombre':n,'ciudades':data[n]}
  else: print('falta',n,pid, n in data, pid in ids)
general={n:v for n,v in data.items()}
json.dump({'fecha':arg(2,'fecha del boletín, p. ej. "12 de diciembre de 2026"'),'fuente':'DANE – SIPSA, boletín diario de precios mayoristas','productos':out,'todos':general},open(DATA/'sipsa-diario.json','w'),ensure_ascii=False)
print(len(out)); print(out['lulo-castilla']['ciudades'].get('Bogotá, Corabastos'))
