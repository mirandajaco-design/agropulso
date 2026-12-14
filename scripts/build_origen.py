import pandas as pd, json, re, unicodedata
from _paths import DATA, WORK, PRODS, arg
D=pd.read_pickle(WORK/'abast2026.pkl')
D=D[D['Ali'].astype(str).str.strip()!='']
D['Depto']=D['Depto'].astype(str).str.strip(); D['Mpio']=D['Mpio'].astype(str).str.strip()
imp=D['Depto'].isin(['n.a.',''])
D.loc[imp,'Depto']='IMPORTADO: '+D.loc[imp,'Mpio'].str.upper()
def tit(s):
  if s.startswith('IMPORTADO: '): return 'Importado ('+s[11:].title().replace(' De ',' de ')+')'
  t=s.title().replace(' De ',' de ').replace(' Del ',' del ').replace('D.C.','D. C.').replace('Bogotá, D. C.','Bogotá')
  return t
tot=D.groupby('Ali')['Kg'].sum()
dep=D.groupby(['Ali','Depto'])['Kg'].sum()
ORIG={}
for ali in tot.index:
  t=tot[ali]
  if t<=0: continue
  s=dep[ali].sort_values(ascending=False)
  top=[(tit(d),round(100*k/t)) for d,k in s.items() if 100*k/t>=1][:4]
  ORIG[ali]={'top':top,'t':round(t/1000)}
ALI=sorted(ORIG,key=len,reverse=True)
low={a.lower():a for a in ORIG}
MAN={'Arroz de primera':'Arroz','Arroz de segunda':'Arroz','Arroz excelso':'Arroz','Arroz sopa cristal':'Arroz','Arroz blanco importado':'Arroz',
'Leche Entera Fresca':'Leche pasteurizada UHT','Huevo Rojo AA':'Huevo','Uva Isabela':'Uva Isabela','Uva red globe nacional':'Uva nacional','Uva importada':'Uva importada',
'Ciruela roja':'Ciruela nacional','Limón común valluno':'Limón común','Lomitos de atún en lata':'Atún en lata','Naranja Valencia':'Naranja Valencia y/o Sweet','Naranja Sweet':'Naranja Valencia y/o Sweet',
'Melón Cantalup':'Melón','Uchuva con cáscara':'Uchuva','Lenteja importada':'Lenteja','Garbanzo importado':'Garbanzo','Mora de Castilla':'Mora','Pitahaya':'Pitahaya','Arveja amarilla seca importada':'Arveja seca importada','Arveja verde seca importada':'Arveja seca importada'}
PFX=[('Manzana','importada','Manzana importada'),('Manzana nacional','','Manzana nacional'),('Queso costeño','','Queso costeño'),('Queso','','Quesos y cuajadas'),('Panela','','Panela'),('Avena','','Avena'),('Azúcar','','Azúcar'),('Café','','Café'),('Chocolate','','Chocolate'),('Aceite','','Aceites'),('Galletas','','Galletas'),('Pastas','','Pastas alimenticias'),('Harina','','Harinas'),
('Pollo','','Carne de pollo'),('Pechuga','','Carne de pollo'),('Pierna','','Carne de pollo'),('Piernas de pollo','','Carne de pollo'),('Alas de pollo','','Carne de pollo'),('Muslos de pollo','','Carne de pollo'),('Rabadillas','','Carne de pollo'),('Menudencias de pollo','','Carne de pollo'),
('Tilapia','','Tilapia'),('Mojarra','','Mojarra'),('Bagre','','Bagre'),('Cachama','','Cachama'),('Trucha','','Trucha'),('Bocachico','','Bocachico'),('Basa','','Basa'),('Camarón','','Camarón'),('Nicuro','','Nicuro'),
('Ñame','','Ñame'),('Yuca','','Yuca'),('Arracacha','','Arracacha'),('Repollo','','Repollo'),('Patilla','','Patilla'),('Maíz amarillo','','Maíz Amarillo'),('Maíz blanco','','Maíz Blanco'),('Fríjol verde','','Fríjol verde'),('Fríjol','','Fríjol'),('Lechuga crespa','','Lechuga crespa')]
def match(q):
  if q in MAN: return MAN[q]
  if q.lower() in low: return low[q.lower()]
  for a in ALI:
    if re.match(re.escape(a)+r'(\b|,| )',q,re.I) and len(a)>=4: return a
  for p,need,a in PFX:
    if q.lower().startswith(p.lower()) and (not need or need in q.lower()) and a in ORIG: return a
  return None
P=json.load(open(PRODS))
out={};miss=[]
for pid,name,sn,var,fb in P:
  q=sn or name; a=match(q)
  if a: out[pid]={'ali':a,'top':ORIG[a]['top'],'t':ORIG[a]['t']}
  else: miss.append(q)
json.dump(out,open(DATA/'origen.json','w'),ensure_ascii=False)
print(len(out),'con origen;',len(miss),'sin dato'); print(miss)
for k in ['papa-criolla','tomate-chonto','aguacate-hass','carne-res-lomo','manzana-roja','lulo-castilla']: print(k,out.get(k))
