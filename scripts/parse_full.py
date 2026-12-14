import openpyxl,json,os
from _paths import DATA, WORK, PRODS, arg
wb=openpyxl.load_workbook(arg(1,'anex-SIPSASemanal-<semana>.xlsx'),read_only=True,data_only=True)
G={'1.1':'Verduras y hortalizas','1.2':'Frutas','1.3':'Tubérculos, raíces y plátanos','1.4':'Granos y cereales','1.5':'Huevos y lácteos','1.6':'Carnes','1.7':'Pescados','1.8':'Procesados'}
keys=list(G)
mk=[];pr=[];g=[];rows=[];notes=set()
for sh,gn in G.items():
  for r in wb[sh].iter_rows(values_only=True):
    r=[c for c in r if c is not None]
    if len(r)==6 and isinstance(r[0],str) and isinstance(r[1],str) and r[0]!='Producto':
      p,m,a,b,c,t=r
      if not all(isinstance(x,(int,float)) for x in (a,b,c)): continue
      if p not in pr: pr.append(p); g.append(keys.index(sh))
      if m not in mk: mk.append(m)
      rows.append([mk.index(m),pr.index(p),round(a),round(b),round(c),t])
    elif len(r)==1 and isinstance(r[0],str) and r[0].lstrip().startswith(('*','Fuente','Nota')): notes.add(r[0][:300])
print(len(pr),len(mk),len(rows))
for n in notes: print('NOTA:',n)
json.dump({'semana':arg(2,'semana, p. ej. "5 al 11 de diciembre de 2026"'),'grupos':list(G.values()),'mk':mk,'pr':pr,'g':g,'rows':rows},open(WORK/'sipsa_full.json','w'),ensure_ascii=False,separators=(',',':'))
print(os.path.getsize(WORK/'sipsa_full.json'))
print([m for m in mk if m.startswith(('Bogotá','Medellín','Cali','Barranquilla','Bucaramanga','Pereira'))])
