-- ============================================================================
-- Elegí tu Futuro Paraguay · Contenido de la web y contactos
-- Correr después de 01_esquema.sql (y de cargar el catálogo).
--
-- Contenido público (lectura con la clave anon):
--   categorias_noticia, noticias, becas, convocatorias_admision, eventos,
--   campos_laborales, patrocinios
-- Formularios (la clave anon solo puede INSERTAR, nunca leer):
--   solicitudes_informacion  → "Solicitar información" a una institución
--   mensajes_contacto        → contacto general y publicidad para instituciones
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Noticias y consejos
-- ---------------------------------------------------------------------------

create table if not exists public.categorias_noticia (
  slug    text primary key,
  nombre  text not null unique,
  orden   smallint not null
);

create table if not exists public.noticias (
  id                  bigint generated always as identity primary key,
  slug                text not null unique,                 -- /noticias/<slug>/
  titulo              text not null,
  bajada              text not null,
  categoria_slug      text not null references public.categorias_noticia (slug),
  cuerpo              text not null,                        -- Markdown simple: "## " títulos, "- " listas
  autor               text not null,
  publicado_en        date not null default current_date,
  fuentes             text[] not null default '{}',
  imagen_url          text,
  publicada           boolean not null default true,
  -- Contenido pagado: se muestra con la etiqueta "Patrocinado" (nunca sin etiqueta).
  patrocinada         boolean not null default false,
  institucion_codigo  integer references public.instituciones (codigo) on delete set null,
  constraint noticia_patrocinada_con_anunciante check (not patrocinada or institucion_codigo is not null)
);
create index if not exists noticias_categoria_idx on public.noticias (categoria_slug, publicado_en desc);

-- ---------------------------------------------------------------------------
-- Becas y financiamiento
-- ---------------------------------------------------------------------------

create table if not exists public.becas (
  id                 bigint generated always as identity primary key,
  slug               text not null unique,
  nombre             text not null,
  organismo          text not null,
  tipo               text not null,                -- Beca, Crédito educativo, Exoneración de arancel…
  niveles            text[] not null default '{}', -- nombres de public.niveles para el público
  descripcion        text not null,
  requisitos         text[] not null default '{}',
  cobertura          text,
  inscripcion_desde  date,
  inscripcion_hasta  date,
  enlace_oficial     text,
  fuente             text not null,                -- siempre con fuente
  verificado_en      date,                         -- null = condiciones por confirmar
  activa             boolean not null default true,
  constraint becas_fechas check (inscripcion_hasta is null or inscripcion_desde is null or inscripcion_hasta >= inscripcion_desde)
);

-- ---------------------------------------------------------------------------
-- Admisión: fechas de inscripción, exámenes y cursos de ingreso por institución
-- ---------------------------------------------------------------------------

create table if not exists public.convocatorias_admision (
  id                  bigint generated always as identity primary key,
  institucion_codigo  integer not null references public.instituciones (codigo) on delete cascade,
  oferta_id           bigint references public.ofertas (id) on delete set null,  -- null = toda la institución
  titulo              text not null,
  tipo                text not null check (tipo in ('inscripcion', 'curso_probatorio', 'examen_ingreso', 'entrevista', 'matriculacion')),
  desde               date not null,
  hasta               date,
  requisitos          text[] not null default '{}',
  enlace_oficial      text,
  fuente              text not null,
  verificado_en       date not null default current_date,
  constraint convocatorias_fechas check (hasta is null or hasta >= desde)
);
create index if not exists convocatorias_fechas_idx on public.convocatorias_admision (desde, hasta);
create index if not exists convocatorias_institucion_idx on public.convocatorias_admision (institucion_codigo);

-- ---------------------------------------------------------------------------
-- Eventos y charlas
-- ---------------------------------------------------------------------------

create table if not exists public.eventos (
  id                  bigint generated always as identity primary key,
  slug                text not null unique,
  titulo              text not null,
  tipo                text not null check (tipo in ('feria', 'charla', 'taller', 'puertas_abiertas', 'otro')),
  descripcion         text,
  institucion_codigo  integer references public.instituciones (codigo) on delete set null,  -- null = organiza Elige Tu Futuro u otro
  organizador         text,
  inicia_en           timestamptz not null,
  termina_en          timestamptz,
  modalidad           text not null default 'Presencial' check (modalidad in ('Presencial', 'Virtual', 'Híbrida')),
  lugar               text,
  departamento_id     smallint references public.departamentos (id),
  enlace_inscripcion  text,
  gratuito            boolean not null default true,
  publicado           boolean not null default true,
  constraint eventos_fechas check (termina_en is null or termina_en >= inicia_en)
);
create index if not exists eventos_inicio_idx on public.eventos (inicia_en);

-- ---------------------------------------------------------------------------
-- Mercado laboral: en qué se puede trabajar en cada área de estudio
-- ---------------------------------------------------------------------------

create table if not exists public.campos_laborales (
  area_id         smallint primary key references public.areas (id) on delete cascade,
  descripcion     text not null,
  ocupaciones     text[] not null default '{}',
  habilidades     text[] not null default '{}',
  -- Cifras de empleo e ingresos: solo con fuente oficial verificable.
  dato_empleo     text,
  fuente          text,
  actualizado_en  date not null default current_date,
  constraint campos_dato_con_fuente check (dato_empleo is null or fuente is not null)
);

-- ---------------------------------------------------------------------------
-- Publicidad: espacios pagados, siempre etiquetados. No cambian el orden del
-- buscador ni los resultados del test (regla de la marca).
-- ---------------------------------------------------------------------------

create table if not exists public.patrocinios (
  id                  bigint generated always as identity primary key,
  institucion_codigo  integer not null references public.instituciones (codigo) on delete cascade,
  ubicacion           text not null check (ubicacion in ('inicio_instituciones', 'inicio_carreras', 'noticias', 'eventos')),
  oferta_id           bigint references public.ofertas (id) on delete set null,
  desde               date not null,
  hasta               date not null,
  etiqueta            text not null default 'Patrocinado',
  constraint patrocinios_fechas check (hasta >= desde)
);
create index if not exists patrocinios_vigencia_idx on public.patrocinios (ubicacion, desde, hasta);

-- ---------------------------------------------------------------------------
-- Formularios
-- ---------------------------------------------------------------------------

-- Conversión comercial: el estudiante pide, voluntariamente, que una institución lo contacte.
create table if not exists public.solicitudes_informacion (
  id                     uuid primary key default gen_random_uuid(),
  creado_en              timestamptz not null default now(),
  institucion_codigo     integer not null references public.instituciones (codigo) on delete cascade,
  oferta_id              bigint references public.ofertas (id) on delete set null,
  nombre                 text not null check (length(trim(nombre)) between 2 and 120),
  email                  text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  telefono               text check (telefono is null or length(telefono) <= 30),
  departamento_id        smallint references public.departamentos (id),
  situacion              text check (situacion in ('cursando_media', 'egresado', 'estudiando_superior', 'trabajando', 'otra')),
  mensaje                text check (mensaje is null or length(mensaje) <= 1000),
  es_menor               boolean not null,
  -- Menores de 18: hace falta la autorización de madre, padre o tutor.
  autorizacion_tutor     boolean not null default false,
  acepta_privacidad      boolean not null check (acepta_privacidad),
  acepta_contacto        boolean not null check (acepta_contacto),
  origen                 text,                         -- página desde donde se envió
  estado                 text not null default 'nueva' check (estado in ('nueva', 'enviada', 'descartada')),
  constraint solicitud_menor_con_autorizacion check (not es_menor or autorizacion_tutor)
);
create index if not exists solicitudes_institucion_idx on public.solicitudes_informacion (institucion_codigo, creado_en desc);

create table if not exists public.mensajes_contacto (
  id                 uuid primary key default gen_random_uuid(),
  creado_en          timestamptz not null default now(),
  tipo               text not null check (tipo in ('consulta', 'publicidad')),
  nombre             text not null check (length(trim(nombre)) between 2 and 120),
  email              text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  telefono           text check (telefono is null or length(telefono) <= 30),
  organizacion       text check (organizacion is null or length(organizacion) <= 200),
  mensaje            text not null check (length(mensaje) between 5 and 2000),
  acepta_privacidad  boolean not null check (acepta_privacidad),
  atendido           boolean not null default false
);

-- ---------------------------------------------------------------------------
-- Vistas para la web
-- ---------------------------------------------------------------------------

create or replace view public.vista_noticias
with (security_invoker = true) as
select n.id, n.slug, n.titulo, n.bajada, n.cuerpo, n.autor, n.publicado_en, n.fuentes, n.imagen_url,
       n.patrocinada, c.slug as categoria_slug, c.nombre as categoria, i.nombre as anunciante
  from public.noticias n
  join public.categorias_noticia c on c.slug = n.categoria_slug
  left join public.instituciones i on i.codigo = n.institucion_codigo
 where n.publicada and n.publicado_en <= current_date
 order by n.publicado_en desc, n.id desc;

create or replace view public.proximos_eventos
with (security_invoker = true) as
select e.*, i.nombre as institucion, i.slug as institucion_slug, d.nombre as departamento
  from public.eventos e
  left join public.instituciones i on i.codigo = e.institucion_codigo
  left join public.departamentos d on d.id = e.departamento_id
 where e.publicado and coalesce(e.termina_en, e.inicia_en) >= now()
 order by e.inicia_en;

create or replace view public.convocatorias_vigentes
with (security_invoker = true) as
select c.*, i.nombre as institucion, i.slug as institucion_slug, o.carrera
  from public.convocatorias_admision c
  join public.instituciones i on i.codigo = c.institucion_codigo
  left join public.ofertas o on o.id = c.oferta_id
 where coalesce(c.hasta, c.desde) >= current_date
 order by c.desde;

create or replace view public.vista_campos_laborales
with (security_invoker = true) as
select a.id as area_id, a.nombre as area, c.descripcion, c.ocupaciones, c.habilidades, c.dato_empleo, c.fuente,
       c.actualizado_en,
       (select count(*) from public.ofertas o where o.area_id = a.id and o.activa) as carreras_activas
  from public.areas a
  join public.campos_laborales c on c.area_id = a.id
 order by carreras_activas desc;

create or replace view public.patrocinios_vigentes
with (security_invoker = true) as
select p.*, i.nombre as institucion, i.slug as institucion_slug, i.logo_url
  from public.patrocinios p
  join public.instituciones i on i.codigo = p.institucion_codigo
 where current_date between p.desde and p.hasta;

-- ---------------------------------------------------------------------------
-- Seguridad
-- ---------------------------------------------------------------------------

alter table public.categorias_noticia      enable row level security;
alter table public.noticias                enable row level security;
alter table public.becas                   enable row level security;
alter table public.convocatorias_admision  enable row level security;
alter table public.eventos                 enable row level security;
alter table public.campos_laborales        enable row level security;
alter table public.patrocinios             enable row level security;
alter table public.solicitudes_informacion enable row level security;
alter table public.mensajes_contacto       enable row level security;

do $$
declare t text;
begin
  foreach t in array array['categorias_noticia', 'convocatorias_admision', 'campos_laborales', 'patrocinios'] loop
    execute format('drop policy if exists "Lectura pública" on public.%I', t);
    execute format('create policy "Lectura pública" on public.%I for select to anon, authenticated using (true)', t);
  end loop;
end $$;

drop policy if exists "Lectura pública" on public.noticias;
create policy "Lectura pública" on public.noticias for select to anon, authenticated using (publicada);
drop policy if exists "Lectura pública" on public.becas;
create policy "Lectura pública" on public.becas for select to anon, authenticated using (activa);
drop policy if exists "Lectura pública" on public.eventos;
create policy "Lectura pública" on public.eventos for select to anon, authenticated using (publicado);

-- Formularios: se puede enviar, pero nadie con la clave pública puede leer lo enviado.
drop policy if exists "Enviar solicitud" on public.solicitudes_informacion;
create policy "Enviar solicitud" on public.solicitudes_informacion for insert to anon, authenticated
  with check (estado = 'nueva');
drop policy if exists "Enviar mensaje" on public.mensajes_contacto;
create policy "Enviar mensaje" on public.mensajes_contacto for insert to anon, authenticated
  with check (not atendido);

grant select on public.categorias_noticia, public.noticias, public.becas, public.convocatorias_admision, public.eventos,
  public.campos_laborales, public.patrocinios, public.vista_noticias, public.proximos_eventos, public.convocatorias_vigentes,
  public.vista_campos_laborales, public.patrocinios_vigentes to anon, authenticated;
grant insert (institucion_codigo, oferta_id, nombre, email, telefono, departamento_id, situacion, mensaje, es_menor,
  autorizacion_tutor, acepta_privacidad, acepta_contacto, origen) on public.solicitudes_informacion to anon, authenticated;
grant insert (tipo, nombre, email, telefono, organizacion, mensaje, acepta_privacidad) on public.mensajes_contacto to anon, authenticated;
