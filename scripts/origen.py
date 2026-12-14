import pandas as pd, unicodedata, json
from _paths import DATA, WORK, PRODS, arg
def num(x):
  s=str(x).strip().replace('.','').replace(',','.')
  try: return float(s)
  except: return 0.0
fr=[]
for f in [arg(1,'abastecimiento II cuatrimestre (.csv)'),arg(2,'abastecimiento III cuatrimestre (.csv)')]:
  d=pd.read_csv(f,sep=';',encoding='latin-1',dtype=str)
  d.columns=['Fuente','Fecha','DivD','DivM','Depto','Mpio','Grupo','CPC','Ali','Kg']
  d['Kg']=d['Kg'].map(num); fr.append(d[['Fuente','Depto','Mpio','Ali','Kg']])
s=pd.read_stata(arg(3,'abastecimiento I cuatrimestre (.dta)'),convert_categoricals=False)
print(s.columns.tolist()); print(s.head(2))
s=s.rename(columns={'Departamento':'Depto','Municipio_de_Colombia_País_Proc':'Mpio','Cant_Kg':'Kg'})
s['Kg']=pd.to_numeric(s['Kg'],errors='coerce').fillna(0)
fr.append(s[['Fuente','Depto','Mpio','Ali','Kg']])
D=pd.concat(fr); D.to_pickle(WORK/'abast2026.pkl')
print(len(D), D['Kg'].sum()/1e6,'kt', D['Ali'].nunique(),'alimentos')
print(D.groupby('Ali')['Kg'].sum().sort_values(ascending=False).head(10))
