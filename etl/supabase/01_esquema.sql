-- ============================================================================
-- Elegí tu Futuro Paraguay · Catálogo de educación superior
-- Esquema PostgreSQL para Supabase (correr primero, en el SQL Editor)
--
-- Fuente: etl/catalogo_paraguay.xlsx (registro de instituciones y ofertas
-- habilitadas). Incluye todas las ofertas, activas e inactivas.
--
-- Semáforo (columna calculada en `ofertas.semaforo`):
--   verde    = habilitada y acreditada (ANEAES o ARCU-SUR)
--   amarillo = habilitada e inscrita en la ANEAES para evaluación
--   naranja  = habilitada, sin acreditación informada
--   gris     = sin habilitación del CONES (sin dato oficial)
-- ============================================================================

create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- Quita tildes de forma inmutable, para poder indexar búsquedas sin acentos.
create or replace function public.sin_tildes(texto text)
returns text
language sql immutable parallel safe strict
set search_path = ''
as $$ select extensions.unaccent('extensions.unaccent'::regdictionary, texto) $$;

do $$ begin
  create type public.color_semaforo as enum ('verde', 'amarillo', 'naranja', 'gris');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- Catálogos de referencia
-- ---------------------------------------------------------------------------

create table if not exists public.departamentos (
  id      smallint primary key,
  nombre  text not null unique
);
comment on table public.departamentos is 'Departamentos de Paraguay (incluye Capital).';

create table if not exists public.niveles (
  clave        text primary key,          -- categoría del registro oficial (p. ej. "Grado")
  nombre       text not null,             -- nombre para el público (p. ej. "Carrera universitaria")
  orden        smallint not null
);
comment on table public.niveles is 'Categorías de nivel de las ofertas, con su nombre para el público.';

create table if not exists public.areas (
  id      smallint primary key,
  nombre  text not null unique            -- campo amplio CINE-UNESCO
);
comment on table public.areas is 'Área de estudio (campo amplio de la clasificación CINE de la UNESCO).';

-- ---------------------------------------------------------------------------
-- Instituciones
-- ---------------------------------------------------------------------------

create table if not exists public.instituciones (
  codigo             integer primary key,  -- código oficial de la institución
  slug               text not null unique, -- dirección en la web: /instituciones/<slug>/
  nombre             text not null,        -- nombre con mayúsculas y minúsculas
  nombre_oficial     text not null,        -- nombre tal como viene en el registro
  tipo               text not null,        -- Universidad, Instituto Técnico Superior, …
  gestion            text,                 -- Oficial, Privado, Privado Subvencionado
  sitio_web          text,
  logo_url           text,
  logo_fondo_oscuro  boolean not null default false,  -- el logo es blanco y va sobre fondo oscuro
  creado_en          timestamptz not null default now()
);
comment on table public.instituciones is 'Instituciones de educación superior de Paraguay.';
-- Datos que carga el equipo (el ETL no los pisa al recargar el catálogo).
alter table public.instituciones add column if not exists descripcion         text;
alter table public.instituciones add column if not exists email_contacto      text;
alter table public.instituciones add column if not exists telefono            text;
alter table public.instituciones add column if not exists recibe_solicitudes  boolean not null default false;
comment on column public.instituciones.recibe_solicitudes is 'true si la institución acordó recibir las solicitudes de información de la web.';
create index if not exists instituciones_tipo_idx on public.instituciones (tipo);
create index if not exists instituciones_nombre_trgm_idx
  on public.instituciones using gin (public.sin_tildes(lower(nombre)) extensions.gin_trgm_ops);

-- ---------------------------------------------------------------------------
-- Ofertas (una fila por carrera, sede y modalidad del registro)
-- ---------------------------------------------------------------------------

create table if not exists public.ofertas (
  id                  bigint generated always as identity primary key,
  codigo_oferta       integer not null,      -- código oficial (se repite entre sedes)
  institucion_codigo  integer not null references public.instituciones (codigo) on delete cascade,
  sede_codigo         integer,
  sede                text,
  departamento_id     smallint references public.departamentos (id),
  distrito            text,
  carrera             text not null,         -- nombre con mayúsculas y minúsculas
  carrera_oficial     text not null,         -- nombre tal como viene en el registro
  enfasis             text,
  titulo              text,
  nivel               text,                  -- nivel detallado del registro
  nivel_clave         text references public.niveles (clave),
  modalidad           text,                  -- Presencial, Semipresencial, A distancia, Virtual
  area_id             smallint references public.areas (id),
  campo_especifico    text,
  campo_detallado     text,
  activa              boolean not null,
  habilitada          boolean not null,
  acreditada_aneaes   boolean not null default false,
  acreditada_arcusur  boolean not null default false,
  en_proceso_aneaes   boolean not null default false,  -- se marca con public.marcar_en_proceso_aneaes()
  acreditacion        text generated always as (
    case
      when acreditada_aneaes and acreditada_arcusur then 'ANEAES y ARCU-SUR'
      when acreditada_aneaes then 'ANEAES'
      when acreditada_arcusur then 'ARCU-SUR'
    end
  ) stored,
  semaforo            public.color_semaforo generated always as (
    case
      when not habilitada then 'gris'::public.color_semaforo
      when acreditada_aneaes or acreditada_arcusur then 'verde'::public.color_semaforo
      when en_proceso_aneaes then 'amarillo'::public.color_semaforo
      else 'naranja'::public.color_semaforo
    end
  ) stored
);
comment on table public.ofertas is 'Ofertas académicas: una fila por carrera, sede y modalidad del registro oficial.';
comment on column public.ofertas.semaforo is 'verde = acreditada; amarillo = en evaluación ANEAES; naranja = sin acreditación; gris = sin habilitación.';

-- Clave estable para recargar el catálogo sin perder lo que se cargó a mano (costos, duración)
-- ni las solicitudes que apuntan a una oferta: el ETL hace upsert por `clave`.
alter table public.ofertas add column if not exists clave              text unique;
-- Duración y costos (en guaraníes): el registro oficial no los trae; se cargan por institución.
alter table public.ofertas add column if not exists duracion_anios     numeric(3, 1) check (duracion_anios > 0);
alter table public.ofertas add column if not exists matricula_gs       bigint check (matricula_gs >= 0);
alter table public.ofertas add column if not exists cuota_mensual_gs   bigint check (cuota_mensual_gs >= 0);
alter table public.ofertas add column if not exists cantidad_cuotas    smallint check (cantidad_cuotas > 0);
alter table public.ofertas add column if not exists costos_fuente      text;
alter table public.ofertas add column if not exists costos_verificado_en date;
comment on column public.ofertas.clave is 'Huella estable de la fila del registro (la genera etl/supabase/generar_sql.py).';

create index if not exists ofertas_institucion_idx on public.ofertas (institucion_codigo);
create index if not exists ofertas_activa_idx on public.ofertas (activa) where activa;
create index if not exists ofertas_filtros_idx on public.ofertas (departamento_id, nivel_clave, modalidad, area_id);
create index if not exists ofertas_semaforo_idx on public.ofertas (semaforo);
create index if not exists ofertas_codigo_idx on public.ofertas (codigo_oferta);
create index if not exists ofertas_carrera_trgm_idx
  on public.ofertas using gin (public.sin_tildes(lower(carrera)) extensions.gin_trgm_ops);

-- ---------------------------------------------------------------------------
-- Listado de la ANEAES de ofertas en proceso de evaluación (para el amarillo)
-- Cargar con el importador CSV de Supabase o con INSERT, y después correr
--   select public.marcar_en_proceso_aneaes();
-- ---------------------------------------------------------------------------

create table if not exists public.aneaes_en_proceso (
  id            bigint generated always as identity primary key,
  convocatoria  text not null default '2026',
  institucion   text not null,
  carrera       text not null,
  sede          text,
  proceso       text
);
comment on table public.aneaes_en_proceso is 'Ofertas inscritas en la ANEAES para evaluación (listado oficial de la convocatoria).';

-- Marca `en_proceso_aneaes` en las ofertas cuyo nombre de institución y carrera se parecen
-- a una fila del listado de la ANEAES. Devuelve cuántas ofertas quedaron en amarillo.
create or replace function public.marcar_en_proceso_aneaes(umbral real default 0.6)
returns integer
language plpgsql
set search_path = public, extensions
as $$
declare
  marcadas integer;
begin
  update public.ofertas set en_proceso_aneaes = false where en_proceso_aneaes;

  update public.ofertas o
     set en_proceso_aneaes = true
    from public.instituciones i, public.aneaes_en_proceso a
   where o.institucion_codigo = i.codigo
     and extensions.similarity(public.sin_tildes(lower(i.nombre)), public.sin_tildes(lower(a.institucion))) >= umbral
     and extensions.similarity(public.sin_tildes(lower(o.carrera)), public.sin_tildes(lower(a.carrera))) >= umbral;

  select count(*) into marcadas from public.ofertas where en_proceso_aneaes;
  return marcadas;
end $$;

-- ---------------------------------------------------------------------------
-- Vistas para la web
-- ---------------------------------------------------------------------------

-- Se borran y se vuelven a crear porque sus columnas cambiaron (buscar_carreras depende de vista_ofertas).
drop function if exists public.buscar_carreras(text, text, text, text, text, public.color_semaforo[], integer, integer);
drop view if exists public.vista_ofertas;
drop view if exists public.vista_instituciones;

-- Ofertas activas con todos los nombres resueltos (lo que muestra el buscador).
create or replace view public.vista_ofertas
with (security_invoker = true) as
select
  o.id,
  o.codigo_oferta,
  o.carrera,
  o.titulo,
  n.nombre        as nivel,
  o.nivel_clave,
  o.modalidad,
  d.nombre        as departamento,
  o.distrito,
  o.sede,
  a.nombre        as area,
  o.acreditacion,
  o.semaforo,
  i.codigo        as institucion_codigo,
  i.nombre        as institucion,
  i.slug          as institucion_slug,
  i.tipo          as institucion_tipo,
  i.gestion       as institucion_gestion,
  i.logo_url      as institucion_logo,
  i.logo_fondo_oscuro,
  o.duracion_anios,
  o.matricula_gs,
  o.cuota_mensual_gs,
  o.cantidad_cuotas,
  o.costos_fuente,
  o.costos_verificado_en,
  i.recibe_solicitudes
from public.ofertas o
join public.instituciones i on i.codigo = o.institucion_codigo
left join public.niveles n on n.clave = o.nivel_clave
left join public.departamentos d on d.id = o.departamento_id
left join public.areas a on a.id = o.area_id
where o.activa;

-- Instituciones con sus cifras (lo que muestran las tarjetas).
create or replace view public.vista_instituciones
with (security_invoker = true) as
select
  i.*,
  count(o.id) filter (where o.activa)                                   as ofertas_activas,
  count(o.id)                                                           as ofertas_total,
  count(distinct o.sede_codigo)                                         as sedes,
  array_remove(array_agg(distinct d.nombre), null)                      as departamentos,
  count(o.id) filter (where o.activa and o.nivel_clave = 'Grado')             as universitarias,
  count(o.id) filter (where o.activa and o.nivel_clave = 'Tecnico superior')  as tecnicaturas,
  count(o.id) filter (where o.activa and o.nivel_clave = 'Formacion docente') as profesorados,
  count(o.id) filter (where o.activa and o.nivel_clave = 'Posgrado')          as posgrados,
  count(o.id) filter (where o.activa and o.semaforo = 'verde')                as acreditadas,
  count(o.id) filter (where o.activa and o.semaforo = 'amarillo')             as en_proceso
from public.instituciones i
left join public.ofertas o on o.institucion_codigo = i.codigo
left join public.departamentos d on d.id = o.departamento_id
group by i.codigo;

-- Cuántas ofertas activas hay en cada color del semáforo.
create or replace view public.resumen_semaforo
with (security_invoker = true) as
select
  s.color                                         as semaforo,
  count(o.id)                                     as ofertas,
  count(distinct o.institucion_codigo)            as instituciones
from unnest(enum_range(null::public.color_semaforo)) as s(color)
left join public.ofertas o on o.semaforo = s.color and o.activa
group by s.color
order by s.color;

-- ---------------------------------------------------------------------------
-- Búsqueda para el buscador de carreras (sin tildes, con filtros y paginado)
--   select * from public.buscar_carreras('enfermeria', p_departamento => 'Itapúa');
-- ---------------------------------------------------------------------------

create or replace function public.buscar_carreras(
  p_texto        text default null,
  p_departamento text default null,
  p_nivel        text default null,     -- clave de public.niveles
  p_modalidad    text default null,
  p_area         text default null,
  p_semaforos    public.color_semaforo[] default null,
  p_limite       integer default 24,
  p_desde        integer default 0
)
returns setof public.vista_ofertas
language sql stable
set search_path = public, extensions
as $$
  select v.*
    from public.vista_ofertas v
   where (p_texto is null or public.sin_tildes(lower(v.carrera || ' ' || coalesce(v.titulo, '') || ' ' || v.institucion || ' ' || coalesce(v.distrito, '')))
                              like '%' || public.sin_tildes(lower(p_texto)) || '%')
     and (p_departamento is null or v.departamento = p_departamento)
     and (p_nivel is null or v.nivel_clave = p_nivel)
     and (p_modalidad is null or v.modalidad = p_modalidad)
     and (p_area is null or v.area = p_area)
     and (p_semaforos is null or v.semaforo = any (p_semaforos))
   order by (select orden from public.niveles where clave = v.nivel_clave), v.carrera, v.institucion
   limit p_limite offset p_desde
$$;

-- ---------------------------------------------------------------------------
-- Seguridad: lectura pública (clave anon), escritura solo con service_role
-- ---------------------------------------------------------------------------

alter table public.departamentos     enable row level security;
alter table public.niveles           enable row level security;
alter table public.areas             enable row level security;
alter table public.instituciones     enable row level security;
alter table public.ofertas           enable row level security;
alter table public.aneaes_en_proceso enable row level security;

do $$
declare t text;
begin
  foreach t in array array['departamentos', 'niveles', 'areas', 'instituciones', 'ofertas', 'aneaes_en_proceso'] loop
    execute format('drop policy if exists "Lectura pública" on public.%I', t);
    execute format('create policy "Lectura pública" on public.%I for select to anon, authenticated using (true)', t);
  end loop;
end $$;

grant usage on schema public to anon, authenticated;
grant select on public.departamentos, public.niveles, public.areas, public.instituciones, public.ofertas,
  public.aneaes_en_proceso, public.vista_ofertas, public.vista_instituciones, public.resumen_semaforo to anon, authenticated;
grant execute on function public.buscar_carreras(text, text, text, text, text, public.color_semaforo[], integer, integer) to anon, authenticated;
revoke execute on function public.marcar_en_proceso_aneaes(real) from anon, authenticated, public;
