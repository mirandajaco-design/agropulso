# scripts — de dónde salen los datos de AgroPulso

Cada archivo de `src/data/` lo produce un script de esta carpeta. Antes vivían sueltos
en el espacio de trabajo de los chats y se perdían al cerrar la sesión; por eso cada
actualización se hacía a mano desde cero.

**Regla del proyecto:** nada simulado. Si una fuente no trae el dato, el archivo lo deja
en blanco y la app lo dice. Ningún script inventa ni interpola valores.

## Cómo se corren

Desde esta carpeta, con Python 3. Las rutas de salida ya apuntan al repo:

```
cd scripts
python3 parse_full.py ~/Downloads/anex-SIPSASemanal-05dic11dic-2026.xlsx "5 al 11 de diciembre de 2026"
python3 build_sipsa.py
```

Los archivos que hay que bajar del DANE se pasan como argumento. Los intermedios quedan
en `work/`, que no se versiona. Si falta un argumento, el script dice cuál es y para.

Dependencias: `openpyxl`, `pandas`, `pdfplumber` (solo para la tabla nutricional).

## Bajar los anexos del SIPSA

Los anexos del boletín están en URLs directas del DANE, sin captcha:

```
python3 bajar_sipsa.py diario     # o: semanal
```

Busca el más reciente en la página del DANE, lo guarda en `work/` y escribe el comando
que sigue, con la fecha ya puesta. Necesita que `dane.gov.co` esté entre los dominios
permitidos de la sesión (claude.ai → Settings → Capabilities); si no, falla con un 403
del proxy y lo dice.

## Lo que sí hay que bajar a mano

Los **microdatos de abastecimiento** (los `.dta` y `.csv` por cuatrimestre que usa
`origen.py`) piden captcha. Son una o dos veces al año.

Los catálogos de las tiendas tampoco se pueden leer desde el contenedor: van con
navegador. Todo lo demás corre solo una vez están los archivos.

## Las cadenas, de más a menos frecuente

### Diario — boletín del SIPSA

```
python3 build_diario.py <anex-SIPSADiario-<fecha>.xlsx> "12 de diciembre de 2026"
```
Escribe `sipsa-diario.json`: 36 productos en 16 ciudades.

### Semanal — precio mayorista base

```
python3 parse_full.py <anex-SIPSASemanal-<semana>.xlsx> "<semana>"   # -> work/sipsa_full.json
python3 build_sipsa.py                                              # -> sipsa.json
python3 build_extra.py                                              # -> sipsa.json, sipsa-mensual.json, sipsa-extra.json
python3 build_p.py <mensual_24.csv>                                 # -> sipsa-p.json
```
`build_extra.py` necesita `work/mensual.json`, que sale de la cadena mensual.

### Diario — Corabastos

```
python3 extraer_cora.py <Boletin_diario_<AAAAMMDD>.pdf>  # -> work/bd.txt
python3 parse_cora.py                                   # -> work/cora_rows.json
python3 match_cora.py                                   # -> work/cora_match_auto.json
python3 build_cora.py "12 de diciembre de 2026"         # -> corabastos.json
```
El PDF está en corabastos.com.co → Boletín de Precios → el día en el calendario. La URL
tiene forma fija: `.../wp-content/uploads/<año>/<mes>/Boletin_diario_<AAAAMMDD>.pdf`, pero
el dominio no está entre los permitidos de la sesión, así que el archivo lo baja una
persona.

`match_cora.py` cruza los nombres de Corabastos con los productos del SIPSA. Vale la pena
mirar lo que no cruzó antes de seguir.

Ese boletín son precios de venta en los puntos de las bodegas de la Corporación, dirigidos
al consumidor; no es el precio mayorista. En la app va en una línea aparte del SIPSA.

### Mensual — serie histórica

```
python3 parse_mensual.py <carpeta con los anex-SIPSAMensual-*.xlsx>   # -> work/mensual.json
python3 build_mensual.py                                              # -> sipsa-mensual.json
```

### Una o dos veces al año

| Qué | Cómo | Escribe |
| --- | --- | --- |
| Regiones de origen | `python3 origen.py <I .dta> <II .csv> <III .csv>` y luego `python3 build_origen.py` | `origen.json` |
| Serie 2024 | `python3 build_2024.py <mensual_24.csv>` | `sipsa-2024.json` |
| Chile (ODEPA) | `python3 build_chile.py "<fecha>"` | `chile.json` |

### Una sola vez

| Qué | Cómo | Escribe |
| --- | --- | --- |
| Ficha nutricional | `python3 parse_tcac.py <TCAC 2015.pdf>`, `match_tcac.py` para revisar cruces, `build_fichas_nut.py` | `tcac.json` |

## Lo que todavía no tiene script

- `tiendas.json` — D1, Éxito y Camfit. Se leen los catálogos con el navegador: las páginas
  de categoría con `?products-per-page=all` donde exista. Camfit mueve precios de una
  semana a otra.
- `fao-calendario.json` — calendario de cultivos de la FAO, vía su API. Casi no cambia.
- `oferta-centrales.json` — índice de abastecimiento del DANE 2023–2025. Se rehace cuando
  haya un año más.

## prods.json

El catálogo de productos de la app: id, nombre y los alias con que aparece en cada fuente.
Casi todos los scripts lo usan para cruzar. Si un producto nuevo no aparece en la app
después de correr algo, lo más probable es que le falte el alias aquí.
