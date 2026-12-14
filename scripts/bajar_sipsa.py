"""Baja el anexo más reciente del SIPSA (diario o semanal) a scripts/work/.

    python3 bajar_sipsa.py diario
    python3 bajar_sipsa.py semanal

Los anexos del DANE están en URLs directas, sin captcha. Lo que sí lo pide
son los microdatos de abastecimiento, y esos se bajan a mano una vez al año.

Si falla con un 403 del proxy, falta permitir dane.gov.co en los dominios
de la sesión: claude.ai → Settings → Capabilities.
"""
import re
import sys
import urllib.request
from _paths import WORK

PAGINA = ("https://www.dane.gov.co/index.php/estadisticas-por-tema/agropecuario/"
          "sistema-de-informacion-de-precios-sipsa/componente-precios-mayoristas")
UA = {"User-Agent": "Mozilla/5.0 (AgroPulso)"}
ABREV = "ene feb mar abr may jun jul ago sep oct nov dic".split()
MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio",
         "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]


def leer(url: str) -> bytes:
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()


def fecha_legible(nombre: str) -> str:
    """anex-SIPSADiario-14dic2026.xlsx -> "14 de diciembre de 2026"."""
    m = re.search(r"-(\d{2})([a-z]{3})(\d{4})\.xlsx$", nombre)
    if not m or m.group(2) not in ABREV:
        return ""
    dia, mes, anio = m.groups()
    return f"{int(dia)} de {MESES[ABREV.index(mes)]} de {anio}"


def main() -> None:
    cual = (sys.argv[1] if len(sys.argv) > 1 else "diario").lower()
    if cual not in ("diario", "semanal"):
        sys.exit('El primer argumento es "diario" o "semanal".')

    html = leer(PAGINA).decode("utf-8", "replace")
    patron = rf"https://www\.dane\.gov\.co/files/operaciones/SIPSA/anex-SIPSA{cual.capitalize()}-[^\"']+\.xlsx"
    enlaces = list(dict.fromkeys(re.findall(patron, html, re.I)))
    if not enlaces:
        sys.exit(f"No encontré ningún anexo {cual} en la página del DANE. "
                 "Puede que hayan cambiado la ruta: revísala a mano.")

    url = enlaces[0]
    nombre = url.rsplit("/", 1)[1]
    destino = WORK / nombre
    destino.write_bytes(leer(url))
    print(f"Bajado: {destino}  ({destino.stat().st_size // 1024} KB)")

    fecha = fecha_legible(nombre)
    if cual == "diario":
        print(f'\nAhora:\n  python3 build_diario.py "{destino}" "{fecha}"')
    else:
        print(f'\nAhora:\n  python3 parse_full.py "{destino}" "<semana que cubre>"\n'
              f"  python3 build_sipsa.py\n  python3 build_extra.py")


if __name__ == "__main__":
    main()
