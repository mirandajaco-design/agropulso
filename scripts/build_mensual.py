import json
from _paths import DATA, WORK, PRODS, arg
d=json.load(open(WORK/'mensual.json'))
MAP={'tomate-chonto':'Tomate*','mango-tommy':'Mango Tommy','limon-tahiti':'Limón Tahití','naranja-valencia':'Naranja*','mandarina-arrayana':'Mandarina*','platano-harton':'Plátano hartón verde','lulo-castilla':'Lulo','maracuya-huilense':'Maracuyá','pina-oro-miel':'Piña gold','banano-uraba':'Banano*','cebolla-cabezona':'Cebolla cabezona blanca','cebolla-junca':'Cebolla junca','zanahoria-chantenay':'Zanahoria','pimenton-rojo':'Pimentón','papa-pastusa':'Papa negra*','papa-criolla':'Papa criolla limpia','yuca-llanera':'Yuca*','frijol-cargamanto':'Fríjol seco*','arroz-blanco':'Arroz de primera','guayaba-pera':'Guayaba pera','papaya-maradol':'Papaya*','mora-castilla':'Mora de Castilla','lechuga-batavia':'Lechuga Batavia','ahuyama-zapallo':'Ahuyama','granadilla-huila':'Granadilla','arracacha-amarilla':'Arracacha*','lenteja-importada':'Lenteja importada','arveja-verde':'Arveja verde en vaina','tomate-de-arbol':'Tomate de árbol','pepino-cohombro':'Pepino cohombro','habichuela-verde':'Habichuela','repollo-blanco':'Repollo blanco','remolacha-roja':'Remolacha','garbanzo-seco':'Garbanzo importado','carne-res-lomo':'Carne de res, lomo fino','carne-cerdo':'Carne de cerdo, lomo sin hueso','pechuga-pollo':'Pechuga de pollo','cachama-blanca':'Cachama de cultivo fresca','panela-campesina':'Panela*'}
HUB={'bogota':'bogota','medellin':'medellin','cali':'cali','barranquilla':'barranquilla','bucaramanga':'bucaramanga','pereira':'pereira'}
out={}
for pid,n in MAP.items():
  if n not in d: print('falta',n); continue
  out[pid]={'nombre':n.rstrip('*'),'ciudades':{h:d[n][h] for h in HUB if h in d[n]}}
  b=out[pid]['ciudades'].get('bogota',{}); print(pid, len(b), b.get('2026-10'))
json.dump({'fuente':'DANE – SIPSA, boletines mensuales de precios mayoristas (ene–oct 2026)','nota':'Los meses de 2025 se calculan con la variación anual y la de año corrido publicadas por el DANE.','productos':out},open(DATA/'sipsa-mensual.json','w'),ensure_ascii=False)
