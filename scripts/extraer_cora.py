"""Saca el texto del boletín diario de Corabastos (PDF) a work/bd.txt.

    python3 extraer_cora.py ~/Downloads/Boletin_diario_20261214.pdf

El PDF está en corabastos.com.co → Boletín de Precios → el día en el calendario.
La URL tiene forma fija: .../wp-content/uploads/<año>/<mes>/Boletin_diario_<AAAAMMDD>.pdf

x_density=4 es lo que conserva las columnas separadas por dos o más espacios, que es
lo que parse_cora.py necesita para leerlas. Con el valor por defecto (7.25) el nombre
del producto y su presentación quedan pegados y se pierde la mitad de las filas.
"""
import pdfplumber
from _paths import WORK, arg

X_DENSITY = 4


def main() -> None:
    origen = arg(1, "ruta del Boletin_diario_<AAAAMMDD>.pdf")
    with pdfplumber.open(origen) as pdf:
        texto = "\n".join((p.extract_text(layout=True, x_density=X_DENSITY) or "") for p in pdf.pages)
    destino = WORK / "bd.txt"
    destino.write_text(texto, encoding="utf-8")
    print(f"{destino}: {len(texto.splitlines())} líneas")
    print("\nAhora:\n  python3 parse_cora.py\n  python3 match_cora.py\n  python3 build_cora.py \"<fecha del boletín>\"")


if __name__ == "__main__":
    main()
