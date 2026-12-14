"""Genera los archivos SQL con los datos del catálogo para cargarlos en Supabase.

Entrada:  etl/catalogo_paraguay.xlsx, src/data/catalogo/*.json, etl/logos/sitios.json
Salida:   etl/supabase/02_referencias.sql, 03_instituciones.sql, 04_ofertas_parte_N.sql,
          09_respaldar_carga.sql (guarda la carga nueva en el respaldo, ver 08_respaldo_catalogo.sql)
          y todo_en_uno.sql (esquema + datos, para psql)

Uso:      python etl/supabase/generar_sql.py
Requiere: pip install pandas openpyxl
"""
import hashlib
import json
import sys
from pathlib import Path

import pandas as pd

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parent.parent
sys.path.insert(0, str(RAIZ / "etl"))
from catalogo_a_json import titulo  # noqa: E402  (mismo criterio de mayúsculas que la web)

EXCEL = RAIZ / "etl" / "catalogo_paraguay.xlsx"
CATALOGO = RAIZ / "src" / "data" / "catalogo"
CONTENIDO = RAIZ / "src" / "data" / "contenido"
SITIO_PUBLICO = "https://elegi-nde-futuro-demo.vercel.app"
# Fuente del Excel: se guarda en el respaldo de cada carga (tabla cargas_catalogo).
FUENTE_CATALOGO = "Registro de ofertas de educación superior de Paraguay (MEC / CONES), vía ETL del proyecto"
FILAS_POR_INSERT = 500
FILAS_POR_ARCHIVO = 3000

NIVELES = [
    ("Grado", "Carrera universitaria"),
    ("Tecnico superior", "Tecnicatura superior"),
    ("Formacion docente", "Profesorado"),
    ("Posgrado", "Posgrado"),
    ("Capacitacion / formacion continua", "Curso de capacitación"),
    ("Pre-grado (otros)", "Otros estudios"),
    ("No definido", "Sin categoría"),
]
DEPARTAMENTO_CORREGIDO = {"Boqueron": "Boquerón"}


def sql(valor) -> str:
    """Valor de Python → literal SQL."""
    if valor is None or (isinstance(valor, float) and pd.isna(valor)):
        return "null"
    if isinstance(valor, bool):
        return "true" if valor else "false"
    if isinstance(valor, (int,)):
        return str(valor)
    if isinstance(valor, float):
        return str(int(valor)) if valor.is_integer() else str(valor)
    texto = str(valor).strip()
    return "null" if texto == "" else "'" + texto.replace("'", "''") + "'"


def texto(valor):
    if valor is None or (isinstance(valor, float) and pd.isna(valor)):
        return None
    limpio = " ".join(str(valor).split())
    return limpio or None


def inserts(tabla: str, columnas: list[str], filas: list[tuple], clave: str | None = None) -> str:
    """INSERT en bloques. Con `clave`, hace upsert: actualiza solo las columnas del registro oficial,
    así no se pierden los datos cargados a mano ni las filas que apuntan a estas."""
    conflicto = ""
    if clave:
        cambios = ", ".join(f"{c} = excluded.{c}" for c in columnas if c != clave)
        conflicto = f"\non conflict ({clave}) do update set {cambios}"
    partes = []
    for i in range(0, len(filas), FILAS_POR_INSERT):
        bloque = filas[i:i + FILAS_POR_INSERT]
        valores = ",\n".join("(" + ", ".join(sql(v) for v in fila) + ")" for fila in bloque)
        partes.append(f"insert into public.{tabla} ({', '.join(columnas)}) values\n{valores}{conflicto};\n")
    return "\n".join(partes)


def arreglo(valores: list[str]) -> str:
    """Lista de Python → literal text[] de PostgreSQL."""
    return "array[" + ", ".join(sql(v) for v in valores) + "]::text[]" if valores else "'{}'::text[]"


class Crudo(str):
    """Texto que se escribe tal cual en el SQL (p. ej. un arreglo ya armado)."""


def contenido_sql(id_area: dict[str, int], id_departamento: dict[str, int]) -> str:
    """Contenido de la web (src/data/contenido/*.json) → 06_contenido_datos.sql. Se puede correr muchas veces."""
    leer = lambda nombre: json.loads((CONTENIDO / nombre).read_text(encoding="utf-8"))
    noticias, becas = leer("noticias.json"), leer("becas.json")["becas"]
    eventos, campos = leer("eventos.json")["eventos"], leer("mercado-laboral.json")["campos"]

    def valores(fila: tuple) -> str:
        return "(" + ", ".join(v if isinstance(v, Crudo) else sql(v) for v in fila) + ")"

    def upsert(tabla: str, columnas: list[str], filas: list[tuple], clave: str) -> str:
        if not filas:
            return f"-- {tabla}: sin filas en src/data/contenido\n"
        cambios = ", ".join(f"{c} = excluded.{c}" for c in columnas if c != clave)
        cuerpo = ",\n".join(valores(f) for f in filas)
        return f"insert into public.{tabla} ({', '.join(columnas)}) values\n{cuerpo}\non conflict ({clave}) do update set {cambios};\n\n"

    salida = "-- Contenido de la web (correr después de 05_contenido_esquema.sql). Generado desde src/data/contenido.\nbegin;\n\n"
    salida += upsert("categorias_noticia", ["slug", "nombre", "orden"],
                     [(c["slug"], c["nombre"], i + 1) for i, c in enumerate(noticias["categorias"])], "slug")
    salida += upsert("noticias", ["slug", "titulo", "bajada", "categoria_slug", "cuerpo", "autor", "publicado_en", "fuentes"],
                     [(n["slug"], n["titulo"], n["bajada"], n["categoria"], "\n\n".join(n["cuerpo"]), n["autor"], n["publicado_en"],
                       Crudo(arreglo(n["fuentes"]))) for n in noticias["noticias"]], "slug")
    salida += upsert("becas", ["slug", "nombre", "organismo", "tipo", "niveles", "descripcion", "requisitos", "cobertura",
                               "inscripcion_desde", "inscripcion_hasta", "enlace_oficial", "fuente", "verificado_en"],
                     [(b["slug"], b["nombre"], b["organismo"], b["tipo"], Crudo(arreglo(b["niveles"])), b["descripcion"],
                       Crudo(arreglo(b["requisitos"])), b["cobertura"], b["inscripcion_desde"], b["inscripcion_hasta"],
                       b["enlace_oficial"], b["fuente"], b["verificado_en"]) for b in becas], "slug")
    salida += upsert("eventos", ["slug", "titulo", "tipo", "descripcion", "organizador", "inicia_en", "termina_en", "modalidad",
                                 "lugar", "departamento_id", "enlace_inscripcion"],
                     [(e["slug"], e["titulo"], e["tipo"], e.get("descripcion"), e.get("organizador"), e["inicia_en"], e.get("termina_en"),
                       e.get("modalidad", "Presencial"), e.get("lugar"), id_departamento.get(e.get("departamento")),
                       e.get("enlace_inscripcion")) for e in eventos], "slug")
    salida += upsert("campos_laborales", ["area_id", "descripcion", "ocupaciones", "habilidades"],
                     [(id_area[c["area"]], c["descripcion"], Crudo(arreglo(c["ocupaciones"])), Crudo(arreglo(c["habilidades"])))
                      for c in campos if c["area"] in id_area], "area_id")
    return salida + "commit;\n"


def main() -> None:
    carreras = pd.read_excel(EXCEL, "Carreras")
    instituciones = pd.read_excel(EXCEL, "Instituciones")
    slugs = {i["id"]: i for i in json.loads((CATALOGO / "instituciones.json").read_text(encoding="utf-8"))}
    logos = json.loads((CATALOGO / "logos.json").read_text(encoding="utf-8"))
    sitios = {s["institucion"]: s["sitio"] for s in json.loads((RAIZ / "etl" / "logos" / "sitios.json").read_text(encoding="utf-8"))}

    # --- Referencias -------------------------------------------------------
    departamentos = sorted({DEPARTAMENTO_CORREGIDO.get(d, d) for d in carreras["departamento"].dropna()})
    id_departamento = {d: i + 1 for i, d in enumerate(departamentos)}
    areas = sorted(carreras["campo_amplio"].dropna().map(texto).unique())
    id_area = {a: i + 1 for i, a in enumerate(areas)}

    referencias = "-- Datos de referencia (correr después de 01_esquema.sql)\nbegin;\n"
    # No se borra nada: las ofertas que no vuelvan a aparecer en esta carga quedan inactivas.
    referencias += "update public.ofertas set activa = false where activa;\n\n"
    referencias += inserts("departamentos", ["id", "nombre"], [(i, d) for d, i in id_departamento.items()], "id")
    referencias += inserts("niveles", ["clave", "nombre", "orden"], [(c, n, i + 1) for i, (c, n) in enumerate(NIVELES)], "clave")
    referencias += inserts("areas", ["id", "nombre"], [(i, a) for a, i in id_area.items()], "id")
    referencias += "commit;\n"

    # --- Instituciones -----------------------------------------------------
    filas_inst = []
    for fila in instituciones.itertuples(index=False):
        codigo = int(fila.codigo_institucion)
        web = slugs[codigo]
        logo = logos.get(web["slug"])
        filas_inst.append((
            codigo, web["slug"], web["nombre"], texto(fila.institucion), texto(fila.tipo_institucion), texto(fila.gestion),
            sitios.get(web["nombre"]) or None,
            f"{SITIO_PUBLICO}{logo['src']}" if logo else None,
            bool(logo and logo.get("oscuro")),
        ))
    sql_inst = "-- Instituciones (correr después de 02_referencias.sql)\nbegin;\n"
    sql_inst += inserts("instituciones", ["codigo", "slug", "nombre", "nombre_oficial", "tipo", "gestion", "sitio_web", "logo_url", "logo_fondo_oscuro"], filas_inst, "codigo")
    sql_inst += "commit;\n"

    # --- Ofertas -----------------------------------------------------------
    columnas = ["clave", "codigo_oferta", "institucion_codigo", "sede_codigo", "sede", "departamento_id", "distrito", "carrera", "carrera_oficial",
                "enfasis", "titulo", "nivel", "nivel_clave", "modalidad", "area_id", "campo_especifico", "campo_detallado",
                "activa", "habilitada", "acreditada_aneaes", "acreditada_arcusur"]
    filas_of = []
    vistas: dict[str, int] = {}
    for fila in carreras.itertuples(index=False):
        # Huella estable de la fila; si hay filas idénticas se numeran (#2, #3…).
        huella = hashlib.md5("|".join(str(v) for v in (
            fila.codigo_institucion, fila.codigo_oferta, fila.codigo_sede, fila.carrera, fila.enfasis,
            fila.titulo, fila.nivel, fila.modalidad, fila.distrito)).encode("utf-8")).hexdigest()[:20]
        vistas[huella] = vistas.get(huella, 0) + 1
        clave = huella if vistas[huella] == 1 else f"{huella}#{vistas[huella]}"
        departamento = DEPARTAMENTO_CORREGIDO.get(texto(fila.departamento), texto(fila.departamento))
        filas_of.append((
            clave, int(fila.codigo_oferta), int(fila.codigo_institucion),
            None if pd.isna(fila.codigo_sede) else int(fila.codigo_sede), titulo(fila.sede) or None,
            id_departamento.get(departamento), texto(fila.distrito),
            titulo(fila.carrera).strip(" \"'“”«»"), texto(fila.carrera), titulo(fila.enfasis) or None, titulo(fila.titulo) or None,
            texto(fila.nivel), texto(fila.nivel_categoria) or "No definido", texto(fila.modalidad), id_area.get(texto(fila.campo_amplio)),
            texto(fila.campo_especifico), texto(fila.campo_detallado),
            fila.activa == "SI", fila.habilitada == "SI", fila.acreditada_aneaes == "SI", fila.acreditada_arcusur == "SI",
        ))

    for viejo in AQUI.glob("04_ofertas_parte_*.sql"):
        viejo.unlink()
    partes = []
    for n, i in enumerate(range(0, len(filas_of), FILAS_POR_ARCHIVO), start=1):
        bloque = filas_of[i:i + FILAS_POR_ARCHIVO]
        contenido = f"-- Ofertas, parte {n} (filas {i + 1} a {i + len(bloque)} de {len(filas_of)})\nbegin;\n"
        contenido += inserts("ofertas", columnas, bloque, "clave") + "commit;\n"
        (AQUI / f"04_ofertas_parte_{n}.sql").write_text(contenido, encoding="utf-8")
        partes.append(contenido)

    # Respaldo: al terminar la carga, guarda una copia fechada del catálogo nuevo en la base.
    fecha_excel = pd.Timestamp(EXCEL.stat().st_mtime, unit="s").date().isoformat()
    respaldo = (
        "-- Guarda la carga recién hecha en el respaldo (correr al final, después de las partes 04).\n"
        f"select public.respaldar_catalogo({sql(FUENTE_CATALOGO)}, {sql('etl/' + EXCEL.name)}, {sql(fecha_excel)}, "
        f"{sql(f'{len(filas_inst)} instituciones y {len(filas_of)} ofertas del Excel')});\n"
        "select id, creada_en, instituciones, ofertas, ofertas_activas, acreditadas from public.cargas_catalogo order by id desc limit 3;\n"
    )
    (AQUI / "09_respaldar_carga.sql").write_text(respaldo, encoding="utf-8")
    (AQUI / "02_referencias.sql").write_text(referencias, encoding="utf-8")
    (AQUI / "03_instituciones.sql").write_text(sql_inst, encoding="utf-8")
    contenido = contenido_sql(id_area, id_departamento)
    (AQUI / "06_contenido_datos.sql").write_text(contenido, encoding="utf-8")
    esquema = (AQUI / "01_esquema.sql").read_text(encoding="utf-8")
    esquema_contenido = (AQUI / "05_contenido_esquema.sql").read_text(encoding="utf-8")
    final = "\n-- Resumen del semáforo después de la carga\nselect * from public.resumen_semaforo;\n"
    (AQUI / "todo_en_uno.sql").write_text("\n".join([esquema, referencias, sql_inst, *partes, esquema_contenido, contenido, final]), encoding="utf-8")

    print(f"{len(departamentos)} departamentos, {len(NIVELES)} niveles, {len(areas)} áreas")
    print(f"{len(filas_inst)} instituciones, {len(filas_of)} ofertas en {len(partes)} archivos → {AQUI}")


if __name__ == "__main__":
    main()
