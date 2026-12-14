import re,json,unicodedata
from _paths import DATA, WORK, PRODS, arg
L=open(WORK/'bd.txt').read().splitlines()
R=re.compile(r'^(?P<n>\S.*?)\s{2,}(?P<pres>\S.*?)\s{2,}(?P<cant>\d+)\s+(?P<uni>\S.*?)\s{2,}\$(?P<ex>[\d,]+)\s+\$(?P<pr>[\d,]+)\s+\$(?P<pu>[\d,]+)\s+(?P<var>\S.*)$')
# De más larga a más corta, para que 'CAJA DE MADERA' gane sobre 'CAJA'.
PRESENTACIONES=['CAJA DE MADERA','25 LIBRAS','CANASTILLA','TONELADA','PAQUETE','DOCENA','BULTO','BOLSA','ATADO','ROLLO','KILO','CAJA']
rows=[]
sin_pres=[]
for l in L:
  m=R.match(l.strip())
  if m:
    d=m.groupdict()
    for k in ('ex','pr','pu'): d[k]=int(d[k].replace(',',''))
    d['cant']=int(d['cant']); d['var']=d['var'].strip()
    # El boletín separa nombre y presentación por ancho de columna, no por un
    # carácter fijo, y en los nombres largos la separación se encoge. Se recompone
    # la fila y se corta por la última presentación conocida.
    blob=re.sub(r'\s+',' ',(d['n']+' '+d['pres'])).strip()
    for pres in PRESENTACIONES:
      if blob.upper().endswith(pres):
        d['n']=blob[:-len(pres)].strip(); d['pres']=pres
        break
    else:
      # Filas donde la presentación es la misma unidad de medida (huevos por 30
      # unidades, cuchucos por 25 libras): el boletín no repite la palabra.
      uni=re.sub(r'\s+',' ',d['uni']).strip()
      m2=re.search(r'(\d+\s+[A-ZÁÉÍÓÚ]+)$',uni)
      d['n']=blob; d['pres']=m2.group(1) if m2 else uni
      if not d['pres']: sin_pres.append(blob)
    rows.append(d)
print(len(rows),'filas'); print('presentaciones:',sorted(set(r['pres'] for r in rows)))
if sin_pres: print('sin presentación reconocida:',sin_pres)
json.dump(rows,open(WORK/'cora_rows.json','w'),ensure_ascii=False)
