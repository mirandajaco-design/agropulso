import openpyxl,glob,json,re
from _paths import DATA, WORK, PRODS, arg
MES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic']
CIU=['barranquilla','bogota','bucaramanga','cartagena','cali','cucuta','medellin','pereira']
def num(x):
  return float(x) if isinstance(x,(int,float)) else None
data={}  # prod -> city -> 'YYYY-MM' -> price
def put(p,c,k,v):
  if v and v>0: data.setdefault(p,{}).setdefault(c,{})[k]=round(v)
for f in sorted(glob.glob(arg(1,'carpeta con los anex-SIPSAMensual-*.xlsx')+'/*anex-SIPSAMensual-*.xlsx')):
  m=MES.index(re.search(r'Mensual-(\w{3})2026',f).group(1))+1
  wb=openpyxl.load_workbook(f,read_only=True,data_only=True)
  def rows(sh):
    out={}
    for r in wb[sh].iter_rows(values_only=True):
      r=list(r); 
      while r and r[0] is None: r.pop(0)
      if len(r)>=9 and isinstance(r[0],str) and r[0] not in('Producto','Precio $/Kg','Precio'): out[r[0].strip()]=r[1:]
    return out
  if m==1: s1,s2,s3=rows('1'),{},rows('2')
  else: s1,s2,s3=rows('1'),rows('2'),rows('3')
  for p,v in s1.items():
    for i,c in enumerate(CIU):
      pr=num(v[2*i]) if 2*i<len(v) else None
      if not pr: continue
      put(p,c,f'2026-{m:02d}',pr)
      a=num(s3.get(p,[None]*8)[i]) if p in s3 else None
      if a is not None and a>-100: put(p,c,f'2025-{m:02d}',pr/(1+a/100))
      y=num(s2.get(p,[None]*8)[i]) if p in s2 else None
      if y is not None and y>-100 and m>1: data[p][c].setdefault('2025-12',round(pr/(1+y/100)))
print(len(data),'productos'); 
print(sorted(data)[:80])
json.dump(data,open(WORK/'mensual.json','w'),ensure_ascii=False)
x=data.get('Aguacate Hass',{}).get('bogota'); print(dict(sorted(x.items())) if x else None)
