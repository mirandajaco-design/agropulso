import json,re
from _paths import DATA, WORK, PRODS, arg
raw="""F|Arándano|Sin especificar|Primera|8000|7000|7500|$/bandeja 2 kilos|Región del Maule
F|Cereza|Lapins|Primera|6000|5000|5500|$/bandeja 10 kilos|Provincia de Curicó
F|Cereza|Santina|Primera|6000|5000|5500|$/bandeja 10 kilos|Región de O'Higgins
F|Cereza|Rainier|Primera|12000|10000|11000|$/bandeja 10 kilos|Provincia de Curicó
F|Frambuesa|Sin especificar|Primera|10000|10000|10000|$/bandeja 2 kilos|Provincia de Curicó
F|Frutilla|Sin especificar|Primera|6000|5000|5500|$/bandeja 7 kilos|Provincia de Melipilla
F|Kiwi|Hayward|Primera|2700|2700|2700|$/kilo (en bins de 450 kilos)|Región de O'Higgins
F|Limón|Amarillo|Primera|7000|6500|6767|$/malla 18 kilos|Provincia de Melipilla
F|Mandarina|Murcott|Primera|360000|360000|360000|$/bins (450 kilos)|Región de O'Higgins
F|Mango|Sin especificar|Primera|12000|10500|11200|$/bandeja 4 kilos|Perú
F|Manzana|Fuji royal|Primera|360000|350000|355455|$/bins (400 kilos)|Región de O'Higgins
F|Manzana|Granny Smith|Primera|420000|420000|420000|$/bins (400 kilos)|Región de O'Higgins
F|Naranja|Navel Late|Primera|220000|220000|220000|$/bins (400 kilos)|Región de O'Higgins
F|Naranja|Valencia|Primera|250000|250000|250000|$/bins (400 kilos)|Región de O'Higgins
F|Nectarín|Pulpa amarilla|Primera|350000|350000|350000|$/bins (420 kilos)|Región de O'Higgins
F|Palta|Hass|Primera|2900|2900|2900|$/kilo (en caja de 17 kilos)|Región Metropolitana
F|Palta|Edranol|Primera|2000|2000|2000|$/kilo (en caja de 17 kilos)|Región Metropolitana
F|Pera|Packham's Triumph|Primera|410000|410000|410000|$/bins (450 kilos)|Región Metropolitana
F|Piña|Caramelo|Primera|29000|28000|28200|$/caja 12 unidades|Ecuador
F|Plátano|Pintón|Primera|20000|16000|18153|$/caja 20 kilos|Ecuador
F|Tuna|Sin especificar|Primera|40000|40000|40000|$/caja 18 kilos|Provincia de Melipilla
H|Acelga|Sin especificar|Primera|24000|24000|24000|$/docena de atados|Región Metropolitana
H|Ajo|Chino|Primera|18000|18000|18000|$/caja 10 kilos|China
H|Albahaca|Sin especificar|Primera|6000|5500|5734|$/docena de matas|Región Metropolitana
H|Apio|Americano|Primera|8000|7000|7400|$/docena de matas|Región de Coquimbo
H|Betarraga|Sin especificar|Primera|100|80|90|$/unidad|Región Metropolitana
H|Brócoli|Sin especificar|Primera|900|700|814|$/unidad|Región Metropolitana
H|Cebolla|Nueva|Primera|20000|20000|20000|$/malla 17 kilos|Región Metropolitana
H|Cebollín|Sin especificar|Primera|2800|2500|2689|$/paquete 36 unidades|Región Metropolitana
H|Choclo|Choclero|Primera|650|650|650|$/unidad|Región Metropolitana
H|Cilantro|Sin especificar|Primera|12000|10000|11079|$/caja 36 atados|Región Metropolitana
H|Coliflor|Sin especificar|Primera|800|700|788|$/unidad|Región Metropolitana
H|Espinaca|Sin especificar|Primera|24000|23000|23571|$/cuna 10 kilos|Región Metropolitana
H|Haba|Sin especificar|Primera|8000|7000|7465|$/saco 25 kilos|Región Metropolitana
H|Lechuga|Escarola|Primera|10000|9000|9545|$/caja 15 unidades|Región Metropolitana
H|Lechuga|Milanesa|Primera|5000|4000|4600|$/caja 15 unidades|Región Metropolitana
H|Melón|Tuna|Tercera|1000|900|946|$/unidad|Región de O'Higgins
H|Papa|Asterix|Primera|17000|16000|16316|$/saco 25 kilos|Provincia de Melipilla
H|Papa|Rosara|Primera|13000|12000|12526|$/saco 25 kilos|Región de O'Higgins
H|Pepino ensalada|Sin especificar|Primera|12000|10000|11250|$/caja 60 unidades|Provincia de Quillota
H|Perejil|Sin especificar|Primera|10000|9000|9581|$/caja 36 atados|Región Metropolitana
H|Pimiento|Zafiro verde|Primera|26000|25000|25455|$/caja 18 kilos|Provincia de Quillota
H|Poroto granado|Sin especificar|Primera|27000|25000|26250|$/caja 15 kilos|Provincia de Limarí
H|Poroto verde|Magnum|Primera|22000|20000|21455|$/saco 25 kilos|Región Metropolitana
H|Repollo|Copenhague|Primera|1800|1500|1668|$/unidad|Región Metropolitana
H|Sandía|Sin especificar|Primera|1100|1100|1100|$/kilo|Perú
H|Tomate|Larga vida|Primera|16000|15000|15389|$/bandeja 18 kilos|Región de O'Higgins
H|Zanahoria|Sin especificar|Primera|8000|7000|7750|$/saco 20 kilos|Región Metropolitana
H|Zapallo|Paine|Primera|900|850|880|$/kilo|Región Metropolitana
H|Zapallo italiano|Sin especificar|Primera|8000|7000|7625|$/caja 50 unidades|Región de O'Higgins"""
rows=[]
for l in raw.splitlines():
  g,p,v,c,mx,mn,pr,u,o=l.split('|')
  mx,mn,pr=int(mx),int(mn),int(pr)
  kg=None
  if u.startswith('$/kilo'): kg=pr
  else:
    m=re.search(r'([\d.]+)\s*kilos',u)
    if m: kg=round(pr/float(m.group(1)))
  rows.append({'grupo':'Frutas' if g=='F' else 'Hortalizas','producto':p,'variedad':v,'calidad':c,'min':mn,'max':mx,'prom':pr,'unidad':u.replace('$/',''),'porKg':kg,'origen':o})
json.dump({'pais':'Chile','moneda':'CLP','mercado':'Mercado Mayorista Lo Valledor, Santiago','fecha':arg(1,'fecha del boletín, p. ej. "12 de diciembre de 2026"'),'fuente':'ODEPA – Boletín diario de precios y volúmenes de frutas y hortalizas en mercados mayoristas','nota':'Precios con IVA, calidad primera (salvo indicación). El precio por kilo es una conversión de AgroPulso a partir del empaque informado.','url':'https://www.odepa.gob.cl/publicaciones/boletines/boletin-diario-de-precios-y-volumenes-de-frutas-en-mercados-mayoristas','filas':rows},open(DATA/'chile.json','w'),ensure_ascii=False)
print(len(rows))
