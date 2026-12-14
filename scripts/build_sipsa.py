import json
from _paths import DATA, WORK, PRODS, arg
SEM=json.load(open(WORK/'sipsa_full.json'))['semana']  # la semana la fija parse_full.py
m=json.load(open(WORK/'sipsa_full.json'))
MAP={'aguacate-hass':'Aguacate Hass','tomate-chonto':'Tomate chonto','fresa-nacional':'Fresa','mango-tommy':'Mango Tommy','limon-tahiti':'Limón Tahití','naranja-valencia':'Naranja Valencia','mandarina-arrayana':'Mandarina Arrayana','platano-harton':'Plátano hartón verde','lulo-castilla':'Lulo','maracuya-huilense':['Maracuyá huilense','Maracuyá'],'pina-oro-miel':'Piña gold','banano-uraba':'Banano Urabá','cebolla-cabezona':'Cebolla cabezona blanca','cebolla-junca':['Cebolla junca Aquitania','Cebolla junca'],'zanahoria-chantenay':'Zanahoria','pimenton-rojo':'Pimentón','papa-pastusa':'Papa parda pastusa','papa-criolla':'Papa criolla limpia','yuca-llanera':'Yuca llanera','frijol-cargamanto':'Fríjol cargamanto rojo','arroz-blanco':'Arroz de primera','maiz-amarillo':'Maíz amarillo trillado','guayaba-pera':'Guayaba pera','papaya-maradol':'Papaya Maradol','mora-castilla':'Mora de Castilla','cilantro-fresco':'Cilantro','lechuga-batavia':'Lechuga Batavia','brocoli-fresco':'Brócoli','ahuyama-zapallo':'Ahuyama','granadilla-huila':'Granadilla','uchuva-exportacion':'Uchuva con cáscara','arracacha-amarilla':'Arracacha amarilla','lenteja-importada':'Lenteja importada','arveja-verde':'Arveja verde en vaina','patilla-sandia':'Patilla','guanabana-comun':'Guanábana','melon-cantalupo':'Melón Cantalup','tomate-de-arbol':'Tomate de árbol','manzana-roja':'Manzana roja importada','pitahaya-amarilla':'Pitahaya','ajo-rosado':'Ajo','espinaca-fresca':'Espinaca','pepino-cohombro':'Pepino cohombro','habichuela-verde':'Habichuela','repollo-blanco':'Repollo blanco','remolacha-roja':'Remolacha','calabacin-verde':'Calabacín','coliflor-fresca':'Coliflor','name-espino':'Ñame espino','papa-sabanera':'Papa sabanera','garbanzo-seco':'Garbanzo importado','queso-campesino':'Queso campesino','cuajada-fresca':'Queso cuajada','carne-res-lomo':'Carne de res, lomo fino','carne-res-corriente':'Carne de res, sobrebarriga','carne-cerdo':'Carne de cerdo, lomo sin hueso','costilla-cerdo':'Carne de cerdo, costilla','pollo-entero':'Pollo entero fresco sin vísceras','pechuga-pollo':'Pechuga de pollo','pernil-pollo':'Pierna pernil sin rabadilla','tilapia-roja':'Tilapia roja entera fresca','trucha-arcoiris':'Trucha entera fresca','cachama-blanca':'Cachama de cultivo fresca','bagre-rayado':'Bagre rayado entero fresco','robalo-fresco':'Róbalo, filete congelado','pargo-rojo':'Pargo rojo platero','panela-campesina':'Panela redonda morena','avena-hojuelas':'Avena en hojuelas','name-espino':'Ñame espino'}
PREF={'bogota':['Bogotá, D.C., Corabastos'],'medellin':['Medellín, Central Mayorista de Antioquia'],'cali':['Cali, Cavasa','Cali, Santa Elena'],'barranquilla':['Barranquilla, Granabastos','Barranquilla, Barranquillita'],'bucaramanga':['Bucaramanga, Centroabastos'],'pereira':['Pereira, Mercasa','Pereira, La 41-Impala']}
PFX={'bogota':'Bogotá','medellin':'Medellín','cali':'Cali','barranquilla':'Barranquilla','bucaramanga':'Bucaramanga','pereira':'Pereira'}
HUB={h:PREF[h]+[x for x in m['mk'] if x.startswith(PFX[h]) and x not in PREF[h]] for h in PREF}
idx={}
for mi,pi,mn,mx,md,t in m['rows']:
  if t!='n.d.': idx[(m['mk'][mi],m['pr'][pi])]=(mn,mx,md,t)
out={}
for pid,names in MAP.items():
  names=names if isinstance(names,list) else [names]
  hubs={}
  used=None
  for h,mks in HUB.items():
    for n in names:
      hit=next(((mk,idx[(mk,n)]) for mk in mks if (mk,n) in idx),None)
      if hit:
        mk,(mn,mx,md,t)=hit; hubs[h]={'market':mk,'min':mn,'max':mx,'med':md,'tend':t,'sipsaName':n}; break
  if hubs: out[pid]=hubs
  else: print('SIN DATO',pid)
  if 'bogota' not in hubs: print('sin bogota',pid,list(hubs))
print(len(out),'productos con dato'); print(out.get('huevo-rojo-aa'))
json.dump({'semana':SEM,'fuente':'DANE – SIPSA','url':'https://www.dane.gov.co/index.php/estadisticas-por-tema/agropecuario/sistema-de-informacion-de-precios-sipsa','productos':out},open(DATA/'sipsa.json','w'),ensure_ascii=False)
