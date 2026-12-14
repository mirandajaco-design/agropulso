"""Rutas del proyecto. Todo script de esta carpeta las usa en vez de rutas absolutas."""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent   # raíz del repo
DATA = ROOT / "src" / "data"                     # lo que consume la app
WORK = Path(__file__).resolve().parent / "work"  # intermedios y descargas
PRODS = Path(__file__).resolve().parent / "prods.json"
WORK.mkdir(exist_ok=True)


def arg(n: int, que: str) -> str:
    """Toma la ruta n-ésima de la línea de comandos, o explica qué falta."""
    if len(sys.argv) <= n:
        sys.exit(f"Falta un argumento: {que}\n  uso: python3 {sys.argv[0]} <{que}>")
    return sys.argv[n]
