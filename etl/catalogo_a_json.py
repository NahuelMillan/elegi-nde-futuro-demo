"""ETL del catálogo de instituciones y carreras de Paraguay → JSON para la web.

Entrada:  etl/catalogo_paraguay.xlsx (hojas «Instituciones» y «Carreras»)
Salida:   src/data/catalogo/instituciones.json y src/data/catalogo/ofertas.json

Semáforo: verde = acreditada; amarillo = está en el listado de la ANEAES de ofertas en proceso de
evaluación (etl/fuentes/aneaes_en_proceso.csv, lo genera etl/aneaes_en_proceso.py); naranja = el resto.

Uso:      python etl/catalogo_a_json.py [ruta_xlsx]
Requiere: pip install pandas openpyxl
"""
import csv
from difflib import SequenceMatcher
import json
import re
import sys
import unicodedata
from pathlib import Path

import pandas as pd

RAIZ = Path(__file__).resolve().parent.parent
ENTRADA = Path(sys.argv[1]) if len(sys.argv) > 1 else RAIZ / "etl" / "catalogo_paraguay.xlsx"
SALIDA = RAIZ / "src" / "data" / "catalogo"
EN_PROCESO = RAIZ / "etl" / "fuentes" / "aneaes_en_proceso.csv"
VACIAS = {"de", "del", "la", "las", "los", "el", "y", "e", "en", "para", "universidad", "instituto", "superior", "carrera", "licenciatura", "lic"}


def comparable(texto: object) -> str:
    """Minúsculas, sin tildes ni signos y sin palabras vacías, para comparar nombres de dos fuentes."""
    texto = unicodedata.normalize("NFD", str(texto or "")).encode("ascii", "ignore").decode().lower()
    return " ".join(p for p in re.sub(r"[^a-z0-9 ]", " ", texto).split() if p not in VACIAS)


def parecido(a: str, b: str) -> float:
    return SequenceMatcher(None, a, b).ratio()


def cargar_en_proceso() -> dict[str, list[str]]:
    """Institución → carreras en proceso de evaluación según la ANEAES (vacío si no se generó el CSV)."""
    if not EN_PROCESO.exists():
        print("Sin etl/fuentes/aneaes_en_proceso.csv: el semáforo amarillo queda vacío (corré etl/aneaes_en_proceso.py).")
        return {}
    en_proceso: dict[str, list[str]] = {}
    with EN_PROCESO.open(encoding="utf-8") as f:
        for fila in csv.DictReader(f):
            en_proceso.setdefault(comparable(fila["institucion"]), []).append(comparable(fila["carrera"]))
    return en_proceso


def carreras_en_proceso_de(institucion: str, en_proceso: dict[str, list[str]]) -> list[str]:
    nombre = comparable(institucion)
    lista: list[str] = []
    for otra, carreras in en_proceso.items():
        if otra == nombre or parecido(otra, nombre) >= 0.88:
            lista += carreras
    return lista

PALABRAS_MENORES = {"de", "del", "la", "las", "los", "el", "y", "e", "en", "para", "a", "al", "con", "por", "o", "u", "sin", "sobre"}
SIGLAS = {"ii", "iii", "iv", "vi", "vii", "viii", "ix", "xi", "xii", "eeb", "tic", "tics", "ia", "rrhh", "it"}


def titulo(texto: object) -> str:
    """Pasa a «Tipo Título» los textos que vienen en MAYÚSCULAS; deja intactos los que ya tienen minúsculas."""
    if not isinstance(texto, str):
        return ""
    texto = re.sub(r"\s+", " ", texto).strip()
    if texto != texto.upper():
        return texto
    palabras = []
    for i, palabra in enumerate(texto.lower().split(" ")):
        limpia = palabra.strip(".,;:()\"'")
        if limpia in SIGLAS:
            palabras.append(palabra.upper())
        elif i > 0 and limpia in PALABRAS_MENORES and not palabra.endswith("."):
            palabras.append(palabra)
        else:
            palabras.append(re.sub(r"(^|[(\"'´/-])(\w)", lambda m: m.group(1) + m.group(2).upper(), palabra))
    # "Licenciado/A" → "Licenciado/a": la letra suelta tras la barra es la terminación de género
    return re.sub(r"/([A-ZÁÉÍÓÚ])(?![\wáéíóú])", lambda m: "/" + m.group(1).lower(), " ".join(palabras))


def slug(texto: str) -> str:
    base = unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", base).strip("-")


def limpio(valor: object) -> str:
    return "" if pd.isna(valor) or valor == "Sin dato" else str(valor).strip()


ESTADO_CORTO = {"Acreditada ANEAES": "ANEAES", "Acreditada ANEAES y ARCU-SUR": "ANEAES y ARCU-SUR", "Acreditada ARCU-SUR": "ARCU-SUR"}


def main() -> None:
    instituciones = pd.read_excel(ENTRADA, "Instituciones")
    carreras = pd.read_excel(ENTRADA, "Carreras")

    usados: dict[str, int] = {}
    lista = []
    for fila in instituciones.itertuples(index=False):
        nombre = titulo(fila.institucion)
        base = slug(nombre)
        usados[base] = usados.get(base, 0) + 1
        lista.append({
            "id": int(fila.codigo_institucion),
            "slug": base if usados[base] == 1 else f"{base}-{fila.codigo_institucion}",
            "nombre": nombre,
            "tipo": limpio(fila.tipo_institucion),
            "gestion": limpio(fila.gestion),
            "sedes": int(fila.sedes),
            "departamentos": [d.strip() for d in limpio(fila.departamentos).split(",") if d.strip()],
            "activas": int(fila.ofertas_activas),
            "grado": int(fila.grado),
            "tecnico": int(fila.tecnico_superior),
            "docente": int(fila.formacion_docente),
            "posgrado": int(fila.posgrado),
            "acreditadas": int(fila.acreditadas_aneaes) + int(fila.acreditadas_arcusur),
        })
    lista.sort(key=lambda i: i["nombre"])

    activas = carreras[carreras["activa"] == "SI"]
    en_proceso = cargar_en_proceso()
    proceso_por_institucion: dict[str, list[str]] = {}
    ofertas: dict[str, list] = {}
    for fila in activas.itertuples(index=False):
        codigo = str(int(fila.codigo_institucion))
        if codigo not in proceso_por_institucion:
            proceso_por_institucion[codigo] = carreras_en_proceso_de(fila.institucion, en_proceso)
        acreditada = ESTADO_CORTO.get(limpio(fila.estado_acreditacion), "")
        nombre = comparable(fila.carrera)
        en_evaluacion = any(nombre == p or parecido(nombre, p) >= 0.88 for p in proceso_por_institucion[codigo])
        ofertas.setdefault(codigo, []).append({
            "carrera": titulo(fila.carrera).strip(" \"'“”«»"),  # sin comillas sueltas al inicio o al final
            "titulo": titulo(fila.titulo),
            "nivel": limpio(fila.nivel_categoria) or "No definido",
            "modalidad": limpio(fila.modalidad),
            "departamento": limpio(fila.departamento),
            "distrito": limpio(fila.distrito),
            "area": limpio(fila.campo_amplio),
            "acreditada": acreditada,
            "semaforo": "verde" if acreditada else "amarillo" if en_evaluacion else "naranja",
        })
    for codigo, items in ofertas.items():
        vistos, unicos = set(), []
        for o in sorted(items, key=lambda o: (o["nivel"], o["carrera"], o["distrito"])):
            clave = (o["carrera"], o["nivel"], o["modalidad"], o["distrito"])
            if clave not in vistos:
                vistos.add(clave)
                unicos.append(o)
        ofertas[codigo] = unicos

    SALIDA.mkdir(parents=True, exist_ok=True)
    (SALIDA / "instituciones.json").write_text(json.dumps(lista, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    (SALIDA / "ofertas.json").write_text(json.dumps(ofertas, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    total = sum(len(v) for v in ofertas.values())
    print(f"{len(lista)} instituciones, {total} ofertas activas (sin duplicados) → {SALIDA}")
    for color in ("verde", "amarillo", "naranja"):
        print(f"  semáforo {color}: {sum(o['semaforo'] == color for v in ofertas.values() for o in v)}")


if __name__ == "__main__":
    main()
