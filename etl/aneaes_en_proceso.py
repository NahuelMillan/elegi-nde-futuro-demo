"""Carreras en proceso de evaluación de la ANEAES → semáforo amarillo.

Descarga el listado definitivo de ofertas admitidas en la Convocatoria 2026 de la ANEAES
(546 ofertas que entraron a evaluación con fines diagnósticos o de acreditación) y lo pasa a
etl/fuentes/aneaes_en_proceso.csv, que después usa catalogo_a_json.py.

Uso:      python etl/aneaes_en_proceso.py
Requiere: pip install pdfplumber pandas
Si la página de la ANEAES no responde, descargá el PDF a mano desde la dirección de abajo y
guardalo como etl/fuentes/aneaes_inscripciones_2026.pdf; el script lo usa sin descargar.
"""
import csv
import re
import sys
import unicodedata
import urllib.request
from pathlib import Path

URL = "https://www.aneaes.gov.py/wp-content/uploads/2026/07/01_Inscripciones_2026_definitiva1.pdf"
FUENTES = Path(__file__).resolve().parent / "fuentes"
PDF = FUENTES / "aneaes_inscripciones_2026.pdf"
SALIDA = FUENTES / "aneaes_en_proceso.csv"


def normal(texto: object) -> str:
    texto = unicodedata.normalize("NFD", str(texto or "")).encode("ascii", "ignore").decode().lower()
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9 ]", " ", texto)).strip()


def descargar() -> None:
    if PDF.exists():
        print(f"Uso el PDF que ya está en {PDF}")
        return
    FUENTES.mkdir(parents=True, exist_ok=True)
    print(f"Descargando {URL} …")
    pedido = urllib.request.Request(URL, headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"})
    try:
        with urllib.request.urlopen(pedido, timeout=60) as r:
            PDF.write_bytes(r.read())
    except Exception as error:  # la página de la ANEAES a veces no responde
        sys.exit(f"No se pudo descargar ({error}). Bajalo a mano desde {URL} y guardalo como {PDF}")


# Palabras que identifican cada columna en el encabezado de la tabla del PDF.
COLUMNAS = {
    "institucion": ("institucion", "ies"),
    "carrera": ("oferta", "carrera", "programa"),
    "sede": ("sede", "filial", "unidad"),
    "proceso": ("modalidad", "proceso", "fase", "tipo de evaluacion", "evaluacion"),
}


def leer_pdf() -> list[dict]:
    try:
        import pdfplumber
    except ImportError:
        sys.exit("Falta pdfplumber: ejecutá  pip install pdfplumber")
    filas, indice = [], None
    with pdfplumber.open(PDF) as pdf:
        for pagina in pdf.pages:
            for tabla in pagina.extract_tables():
                for fila in tabla:
                    celdas = [re.sub(r"\s+", " ", c or "").strip() for c in fila]
                    texto = [normal(c) for c in celdas]
                    # Una fila de encabezado: guarda en qué columna está cada dato.
                    if any(t.startswith(("institucion", "ies")) for t in texto) and any(t.startswith(("oferta", "carrera", "programa")) for t in texto):
                        indice = {}
                        for clave, pistas in COLUMNAS.items():
                            for i, t in enumerate(texto):
                                if clave not in indice and t.startswith(pistas):
                                    indice[clave] = i
                        continue
                    if not indice or "institucion" not in indice or "carrera" not in indice:
                        continue
                    dato = {clave: celdas[i] if i < len(celdas) else "" for clave, i in indice.items()}
                    if dato["institucion"] and dato["carrera"]:
                        filas.append(dato)
    return filas


def main() -> None:
    descargar()
    filas = leer_pdf()
    if not filas:
        sys.exit("No encontré la tabla de ofertas en el PDF. Revisá que sea el listado definitivo de la Convocatoria 2026.")
    with SALIDA.open("w", newline="", encoding="utf-8") as f:
        escritor = csv.DictWriter(f, fieldnames=["institucion", "carrera", "sede", "proceso"])
        escritor.writeheader()
        for fila in filas:
            escritor.writerow({clave: fila.get(clave, "") for clave in escritor.fieldnames})
    print(f"{len(filas)} ofertas en proceso de evaluación → {SALIDA}")


if __name__ == "__main__":
    main()
