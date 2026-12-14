import json
from _paths import DATA, WORK, PRODS, arg
rows={r['n']:r for r in json.load(open(WORK/'cora_rows.json'))}
auto=json.load(open(WORK/'cora_match_auto.json'))
DROP={'sipsa-durazno-nacional','sipsa-arveja-amarilla-seca-importada','sipsa-frijol-calima','maiz-amarillo','sipsa-maiz-blanco-cascara','sipsa-maiz-blanco-retrillado','sipsa-maiz-blanco-trillado','sipsa-maiz-amarillo-cascara-importado',
'sipsa-platano-dominico-harton-maduro','sipsa-platano-dominico-harton-verde','sipsa-platano-harton-verde-ecuatoriano','sipsa-platano-harton-verde-llanero','sipsa-platano-harton-verde-eje-cafetero',
'sipsa-cebolla-cabezona-blanca-bogotana','sipsa-cebolla-cabezona-blanca-pastusa','sipsa-cebolla-cabezona-roja-importada','sipsa-cebolla-cabezona-roja-ocanera','sipsa-cebolla-cabezona-roja-peruana',
'sipsa-tomate-chonto-regional','sipsa-frijol-verde-bolo','sipsa-frijol-verde-cargamanto','sipsa-limon-comun-valluno','sipsa-alas-de-pollo-con-costillar','sipsa-cuchuco-de-cebada','sipsa-harina-precocida-de-maiz','sipsa-pastas-alimenticias','sipsa-cuchuco-de-maiz'}
MAN={'trucha-arcoiris':'TRUCHA ARCO IRIS','sipsa-papa-tocarrena':'PAPA TOCARRE','sipsa-papa-capira':None}
m={k:v for k,v in auto.items() if k not in DROP}
for k,v in MAN.items():
  if v: m[k]=v
KG={'KILO','BULTO','CANASTILLA','CAJA','BOLSA','CAJA DE MADERA','TONELADA'}
P={p[0]:p for p in json.load(open(PRODS))}
FRESCO={'Frutas','Hortalizas','Tubérculos y Raíces','Granos y Legumbres','Carnes y Pollo','Pescados'}
cats={}
for pid in m:
  pass
out={}
for pid,n in m.items():
  if pid not in P: continue
  r=rows[n]
  porKg=None
  if r['pres'] in ('KILO','BULTO','CANASTILLA','TONELADA'): porKg=round(r['pr']/r['cant'])
  elif r['pres'] in ('CAJA','BOLSA','CAJA DE MADERA') and not pid.startswith(('sipsa-chocolate','sipsa-margarina','sipsa-leche')) and pid not in ('sipsa-leche-en-polvo',):
    porKg=round(r['pr']/r['cant'])
  if r['pres']=='30 UNIDADES': empaque='cubeta de 30 unidades'
  elif r['pres']=='25 LIBRAS': empaque='paca de 25 libras'
  elif r['pres']=='KILO': empaque='kilo'
  elif r['pres']=='TONELADA': empaque='tonelada'
  elif pid=='sipsa-leche-en-polvo': empaque='caja de 30 bolsas de 400 g'
  else: empaque=f"{r['pres'].lower()} de {r['cant']}" + (' kg' if porKg else ' unidades')
  out[pid]={'nombre':r['n'].title(),'empaque':empaque,'extra':r['ex'],'primera':r['pr'],'porKg':porKg,'variacion':r['var']}
json.dump({'fecha':arg(1,'fecha del boletín, p. ej. "12 de diciembre de 2026"'),'fuente':'Corabastos – boletín diario de precios','productos':out},open(DATA/'corabastos.json','w'),ensure_ascii=False)
print(len(out), sum(1 for v in out.values() if v['porKg']))
for k in ['trucha-arcoiris','huevo-rojo-aa','sipsa-mango-reina','sipsa-papa-tocarrena','sipsa-leche-en-polvo','cilantro-fresco','aguacate-hass']: print(k,out.get(k))
