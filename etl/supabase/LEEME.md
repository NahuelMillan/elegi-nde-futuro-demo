# Base de datos del catálogo en Supabase

Base PostgreSQL con las **521 instituciones** y las **30.119 ofertas** (activas e inactivas) del
registro oficial, el semáforo calculado, logos, sitios web y funciones de búsqueda.

## Cargarla en Supabase (SQL Editor)

Abrí tu proyecto → **SQL Editor** → **New query**, pegá el contenido de cada archivo y presioná **Run**,
en este orden:

1. `01_esquema.sql` — tablas, vistas, funciones y permisos.
2. `02_referencias.sql` — departamentos, niveles y áreas.
3. `03_instituciones.sql`
4. `04_ofertas_parte_1.sql` … `04_ofertas_parte_11.sql` — uno por uno, en orden.
5. `05_contenido_esquema.sql` — noticias, becas, admisión, eventos, mercado laboral, publicidad y formularios.
6. `06_contenido_datos.sql` — el contenido de la web (sale de `src/data/contenido/*.json`).
7. `07_test_vocacional.sql` — test vocacional y recomendaciones.
8. `08_respaldo_catalogo.sql` — respaldo del catálogo oficial (una sola vez).
9. `09_respaldar_carga.sql` — guarda la carga recién hecha en el respaldo (cada vez que recargás el catálogo).

## Respaldo del catálogo oficial

Cada carga del catálogo queda guardada en la base con su **fecha y fuente**, aunque los sitios del MEC,
el CONES o la ANEAES estén caídos. Las cargas nuevas **no borran** las anteriores.

- **Para actualizar:** reemplazá `etl/catalogo_paraguay.xlsx` por el nuevo, corré
  `python etl/catalogo_a_json.py` y `python etl/supabase/generar_sql.py`, y cargá `02`, `03`, las partes `04`
  y `09`. El `09` guarda la carga nueva como un respaldo más.
- **Ver los respaldos:** `select * from public.cargas_catalogo order by id desc;`
- **Volver a una carga anterior** (si un archivo nuevo vino mal): `select public.restaurar_catalogo(1);`
  Antes de restaurar guarda el estado actual, así que siempre se puede deshacer.

Los respaldos no se pueden leer desde la web: solo desde el panel de Supabase. Cada respaldo ocupa unos 33 MB;
el plan gratis de Supabase da 500 MB, así que conviene borrar respaldos viejos cuando haya más de 10
(`delete from public.cargas_catalogo where id = N;` borra ese respaldo completo).

El primer respaldo (carga 1) es el catálogo del Excel del 9 de diciembre de 2026: 521 instituciones,
30.119 ofertas (15.744 activas, 78 acreditadas).

**Recargar el catálogo no borra nada.** Las ofertas se actualizan por su `clave` (huella estable de la fila):
los costos y la duración que cargues a mano, y las solicitudes que apuntan a una oferta, se mantienen.
Las ofertas que ya no vienen en el registro quedan con `activa = false`.
Si cargaste la versión anterior de la base (sin `clave`), corré una vez
`truncate public.ofertas restart identity cascade;` antes de recargar, para no duplicar ofertas inactivas.

Para comprobar: `select * from public.resumen_semaforo;` debe dar verde 78 y naranja 15.666.

### Con la terminal (más rápido)

Copiá la cadena de conexión de **Project Settings → Database → Connection string (URI)** y corré:

```
psql "postgresql://postgres:[TU-CONTRASEÑA]@db.[TU-PROYECTO].supabase.co:5432/postgres" -f todo_en_uno.sql
```

## Qué hay adentro

| Objeto | Para qué |
|---|---|
| `instituciones` | Código oficial, slug de la web, nombre, tipo, gestión, sitio web, logo |
| `ofertas` | Una fila por carrera, sede y modalidad; `activa`, `habilitada`, acreditaciones y **`semaforo`** (calculado) |
| `departamentos`, `niveles`, `areas` | Listas de referencia (los niveles con su nombre para el público) |
| `aneaes_en_proceso` | Para cargar el listado de la ANEAES y llenar el semáforo amarillo |
| `vista_ofertas` | Ofertas activas con institución, nivel, departamento y área ya resueltos |
| `vista_instituciones` | Instituciones con sus cifras (ofertas, sedes, departamentos, acreditadas…) |
| `resumen_semaforo` | Cantidad de ofertas activas por color |
| `buscar_carreras(...)` | Búsqueda sin tildes con filtros y paginado |
| `noticias`, `categorias_noticia` | Noticias y consejos (6 categorías del documento de marca) |
| `becas` | Becas y financiamiento, siempre con `fuente` y `verificado_en` |
| `convocatorias_admision` | Fechas de inscripción, cursos probatorios y exámenes por institución |
| `eventos` | Ferias, charlas y puertas abiertas |
| `campos_laborales` | En qué se puede trabajar en cada área; cifras de empleo solo con fuente |
| `patrocinios` | Espacios pagados, siempre con la etiqueta «Patrocinado» |
| `solicitudes_informacion` | «Solicitar información» a una institución (con autorización del tutor si es menor) |
| `mensajes_contacto` | Contacto general y publicidad para instituciones |

Los formularios usan la clave **anon**: puede **enviar** filas, pero **no leerlas**. Las solicitudes se
ven en el Table Editor de Supabase o con la clave `service_role` (nunca en la web).

### Conectar la web

La web ya está conectada al proyecto «Elige tu futuro.py»: la URL y la clave publicable están en
`src/data/supabase.ts` (son públicas por diseño; nunca pongas ahí la clave `service_role`). Para usar otro
proyecto, cambialas ahí o creá un `.env` con `PUBLIC_SUPABASE_URL` y `PUBLIC_SUPABASE_ANON_KEY`.


Ejemplos:

```sql
select * from public.buscar_carreras('enfermeria', p_departamento => 'Itapúa');
select * from public.buscar_carreras(p_nivel => 'Grado', p_semaforos => '{verde}');
select nombre, ofertas_activas, acreditadas from public.vista_instituciones order by ofertas_activas desc;
```

Desde la web, con `supabase-js`: `supabase.rpc('buscar_carreras', { p_texto: 'medicina' })`.

## Semáforo

`ofertas.semaforo` se calcula solo: **verde** si está acreditada (ANEAES o ARCU-SUR), **amarillo** si
`en_proceso_aneaes`, **gris** si no está habilitada y **naranja** el resto.
Para el amarillo: cargá el listado de la ANEAES en `aneaes_en_proceso` (Table Editor → Import CSV,
columnas `institucion, carrera, sede, proceso`) y corré `select public.marcar_en_proceso_aneaes();`.

## Seguridad

Todas las tablas tienen RLS: cualquiera puede **leer** (clave `anon`), nadie puede escribir salvo
con la clave `service_role` o desde el SQL Editor.

## Volver a generar

Si cambia el Excel o el contenido (`src/data/contenido/*.json`): `python etl/supabase/generar_sql.py`
y volvé a correr desde el paso 2. Todo es upsert, así que no se duplica ni se pierde nada.

Los logos apuntan a `https://elegi-nde-futuro-demo.vercel.app/marca/logos/…`: se ven cuando la web
con los logos esté publicada.
