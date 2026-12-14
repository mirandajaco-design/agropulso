import json,sys
from _paths import DATA, WORK, PRODS, arg
sys.path.insert(0,'/home/claude'); from match_tcac import best,TC
P=json.load(open(PRODS))
O={ # nombre consultado -> código TCAC (None = sin dato)
'Tomate chonto':244,'Tomate chonto regional':244,'Banano Urabá':269,'Banano criollo':269,'Banano bocadillo':268,
'Pimentón':215,'Fríjol cargamanto rojo':941,'Arroz de primera':11,'Arroz de segunda':11,'Arroz excelso':11,'Arroz sopa cristal':11,'Arroz blanco importado':11,
'Carne de res, lomo fino':None,'Carne de res, sobrebarriga':None,'Pollo entero fresco sin vísceras':514,'Pollo entero congelado sin vísceras':514,'Piernas de pollo':532,'Alas de pollo con costillar':515,'Alas de pollo sin costillar':515,
'Pechuga de pollo':527,'Pierna pernil sin rabadilla':521,'Pierna pernil con rabadilla':521,'Muslos de pollo con rabadilla':522,'Muslos de pollo sin rabadilla':522,
'Tilapia roja entera fresca':451,'Tilapia roja entera congelada':451,'Tilapia, lomitos':453,'Lechuga Batavia':179,'Lechuga crespa verde':179,
'Ahuyama':124,'Pitahaya':351,'Papa sabanera':None,'Huevo Rojo AA':675,'Queso cuajada':None,'Queso Caquetá':None,
'Leche Entera Fresca':632,'Leche en polvo':631,'Carne de cerdo, pernil con hueso':None,'Carne de cerdo, pernil sin hueso':None,
'Carne de cerdo en canal':None,'Carne de cerdo, espinazo':None,'Carne de cerdo, tocineta plancha':None,'Carne de cerdo, tocino barriga':485,'Carne de cerdo, tocino papada':None,
'Bocachico importado congelado':None,'Camarón tigre precocido seco':None,'Camarón tití precocido seco':None,'Pescado cabezas':None,
'Arveja enlatada':None,'Azúcar refinada':688,'Azúcar sulfitada':688,'Café instantáneo':None,'Chocolate dulce':None,'Chocolate instantáneo':None,
'Fécula de maíz':None,'Fríjol enlatado':None,'Galletas dulces redondas con crema':34,'Galletas saladas':32,'Gelatina':None,'Maíz enlatado':None,
'Cuchuco de maíz':None,'Fríjol bolón':None,'Fríjol calima':None,'Fríjol palomito importado':None,'Fríjol Zaragoza':None,'Ají topito dulce':None,
'Aguacate Choquette':None,'Aguacate común':None,'Aguacate papelillo':None,'Plátano comino':None,'Plátano guineo':None,
'Uva importada':None,'Uva red globe nacional':None,'Uva roja':None,'Uva verde':362,'Harina precocida de maíz':None,'Pastas alimenticias':91,
'Lomitos de atún en lata':396,'Margarina':391,'Pargo Rojo Fresco':None,'Calabacín':None,'Ahuyamín (Sakata)':None,
'Mojarra lora entera fresca':None,'Mojarra lora entera congelada':None,'Queso cuajada':None,
}
for q in ['Papa capira','Papa Morasurco','Papa nevada','Papa Puracé','Papa rubí','Papa superior','Papa suprema','Papa tocarreña']: O[q]=191
for q in ['Carne de res, bola de brazo','Carne de res, bota','Carne de res, cadera','Carne de res, chatas','Carne de res, cogote','Carne de res, costilla','Carne de res en canal','Carne de res, falda','Carne de res, lomo de brazo','Carne de res, morrillo','Carne de res, muchacho','Carne de res, murillo','Carne de res, paletero','Carne de res, pecho','Carne de res, punta de anca']: O[q]=None
KEYS={'Energia kcal':'kcal','Proteína':'prot','Carbohidratos por diferencia':'carb','Fibra dietaria':'fibra','Lípidos':'grasa',
 'Potasio':'potasio','Calcio':'calcio','Hierro':'hierro','Vitamina C':'vitC','Vitamina A':'vitA','Magnesio':'magnesio','Zinc':'zinc','Sodio':'sodio','Fósforo':'fosforo','Folatos':'folatos'}
out={};nodata=[]
for pid,name,sn,var,fb in P:
  q=sn or name
  n=O[q] if q in O else best(q)
  if not n: nodata.append(q); continue
  e=TC[n]; d={'codigo':n,'nombre':e['nombre']}
  for k,v in KEYS.items():
    if k in e: d[v]=e[k]
  out[pid]=d
json.dump(out,open(DATA/'tcac.json','w'),ensure_ascii=False)
print(len(out),'con ficha nutricional;',len(nodata),'sin dato')
print(nodata)
