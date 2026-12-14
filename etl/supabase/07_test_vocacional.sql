-- ============================================================================
-- Elegí tu Futuro Paraguay · Test vocacional (RIASEC)
-- Correr después de 01…06. Se puede correr muchas veces.
--
--   riasec_palabras   palabra clave del nombre de la carrera → letras RIASEC (la más fuerte primero)
--   riasec_areas      área de estudio → letras RIASEC (si ninguna palabra coincide)
--   recomendar_carreras(...)  puntúa las ofertas activas con el perfil y el contexto del test
--   resultados_test   lo que envía quien hace el test (la clave anon solo puede insertar)
--
-- Letras: R Realista · I Investigador · A Artístico · S Social · E Emprendedor · C Convencional
-- ============================================================================

create table if not exists public.riasec_areas (
  area_id  smallint primary key references public.areas (id) on delete cascade,
  letras   text not null check (letras ~ '^[RIASEC]{1,3}$')
);

create table if not exists public.riasec_palabras (
  id         smallint generated always as identity primary key,
  patron     text not null unique,   -- expresión regular sobre el nombre sin tildes y en minúsculas
  letras     text not null check (letras ~ '^[RIASEC]{1,3}$'),
  prioridad  smallint not null default 100  -- menor = se prueba antes
);

-- Áreas (CINE) → letras
insert into public.riasec_areas (area_id, letras)
select a.id, m.letras
  from public.areas a
  join (values
    ('Administración de empresas y derecho', 'EC'),
    ('Salud y bienestar', 'SI'),
    ('Educación', 'SA'),
    ('Tecnologías de la información y la comunicación (TIC)', 'ICR'),
    ('Ciencias sociales, periodismo e información', 'SAI'),
    ('Ingeniería, industria y construcción', 'RI'),
    ('Artes y humanidades', 'AS'),
    ('Agricultura, silvicultura, pesca y veterinaria', 'RI'),
    ('Ciencias naturales, matemáticas y estadística', 'IC'),
    ('Servicios', 'ES'),
    ('Programas y certificaciones genéricos', 'SC')
  ) as m(nombre, letras) on m.nombre = a.nombre
on conflict (area_id) do update set letras = excluded.letras;

-- Palabras clave → letras. Las más específicas tienen prioridad más baja (se prueban primero).
insert into public.riasec_palabras (patron, letras, prioridad) values
  ('educacion fisica|deporte', 'SR', 10),
  ('profesorado|docencia|pedagog|parvular|educacion inicial|educacion escolar|ciencias de la educacion|educacion', 'SA', 20),
  ('medicina|medico', 'IS', 30),
  ('enfermer|obstetric', 'SI', 30),
  ('odontolog', 'IRS', 30),
  ('psicolog', 'SI', 30),
  ('kinesiolog|fisioterap|podolog', 'SR', 30),
  ('fonoaudiolog|nutricion', 'SI', 30),
  ('bioquim|farmac|laboratorio|radiolog|imagenolog|instrumentacion', 'IR', 30),
  ('optica', 'IRS', 30),
  ('veterinar', 'IR', 30),
  ('agronom|agropecuar|agricol|forestal|zootecn|ganader', 'RI', 30),
  ('arquitect', 'AR', 30),
  ('diseno|grafic|moda|multimedia|animacion', 'AE', 30),
  ('informat|sistemas|software|programac|computac|ciencia de datos|ciberseguridad|redes', 'ICR', 30),
  ('ingenieria civil|construccion|obras', 'RI', 30),
  ('electr|mecan|mecatron|industrial|automotr|telecomunic|energia', 'RI', 30),
  ('alimentos', 'RI', 30),
  ('contab|contador|contaduria|auditor', 'CE', 30),
  ('marketing|publicidad|ventas', 'EA', 30),
  ('comercio|negocios|emprend', 'EC', 30),
  ('administrac|gestion|recursos humanos', 'EC', 30),
  ('econom', 'EIC', 30),
  ('logistic|aduan', 'CE', 30),
  ('derecho|abogac|notariado|escribania', 'ES', 30),
  ('ciencias politicas|relaciones internacionales|diplomac', 'ES', 30),
  ('periodismo|comunicacion|audiovisual|cine|radio|television', 'AS', 30),
  ('trabajo social', 'SE', 30),
  ('musica|teatro|danza|actuacion|artes', 'AS', 30),
  ('idioma|traduc|letras|lengua|literatura|ingles', 'AS', 30),
  ('turismo|hoteler', 'ES', 30),
  ('gastronom|cocina|chef', 'AR', 30),
  ('matematic|estadistic|actuari|fisica', 'IC', 30),
  ('biolog|ambiental|ecolog|quimica', 'IR', 30),
  ('policial|militar|seguridad', 'RE', 30),
  ('teolog|filosof|historia', 'AS', 40),
  ('computador|programador|desarrollo web|desarrollador', 'ICR', 30),
  ('aeronaut|aviacion|piloto|naval', 'RI', 30),
  ('produccion|calculista|manufactura', 'RC', 50)
on conflict (patron) do update set letras = excluded.letras, prioridad = excluded.prioridad;

-- Letras RIASEC de una carrera: la primera palabra clave que coincide o, si no, su área.
-- Sin ninguna de las dos queda sin tipo (null) y no entra en el test.
create or replace function public.letras_riasec(p_carrera text, p_area_id smallint)
returns text
language sql stable
set search_path = public
as $$
  select coalesce(
    (select p.letras from public.riasec_palabras p
      where public.sin_tildes(lower(p_carrera)) ~ p.patron
      order by p.prioridad, p.id limit 1),
    (select a.letras from public.riasec_areas a where a.area_id = p_area_id))
$$;

-- Precalculado en cada oferta (rapidez): un trigger lo mantiene al día cuando el ETL recarga el catálogo.
alter table public.ofertas add column if not exists letras_riasec text;
alter table public.ofertas add column if not exists carrera_clave text
  generated always as (public.sin_tildes(lower(carrera))) stored;
comment on column public.ofertas.letras_riasec is 'Letras RIASEC de la carrera (public.letras_riasec), precalculadas para el test vocacional.';

create or replace function public.ofertas_letras_riasec()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.letras_riasec := public.letras_riasec(new.carrera, new.area_id);
  return new;
end $$;

drop trigger if exists ofertas_letras_riasec on public.ofertas;
create trigger ofertas_letras_riasec before insert or update of carrera, area_id on public.ofertas
  for each row execute function public.ofertas_letras_riasec();

-- Si cambiás riasec_palabras o riasec_areas, volvé a correr esta línea.
update public.ofertas set letras_riasec = public.letras_riasec(carrera, area_id);

-- Institución destacada: en el test, si una carrera encaja con el perfil (afinidad ≥ 50 %) y esta institución la
-- ofrece, se muestra su oferta en lugar de la de otras instituciones y la carrera sube en el orden (+0,25).
-- La web la marca con la etiqueta «Destacada». Para cambiarla: update public.instituciones set destacada = …
alter table public.instituciones add column if not exists destacada boolean not null default false;
comment on column public.instituciones.destacada is 'Institución con prioridad en el test vocacional y el carrusel del inicio (se muestra como «Destacada»).';
update public.instituciones set destacada = (slug = 'universidad-autonoma-del-paraguay');

-- Recomienda carreras activas para un perfil RIASEC (≈150 ms sobre ~10.000 ofertas).
--   p_puntajes:  {"R":2,"I":4,"A":1,"S":3,"E":1,"C":1} (cuántas respuestas fueron a cada letra)
--   contexto (todo opcional, null = me da lo mismo): departamento, modalidad, gestión ('Oficial' / 'Privado'),
--   nivel (clave de public.niveles). El contexto suma puntos; solo el nivel elegido filtra.
-- Devuelve una fila por carrera distinta, con la oferta (institución, sede) que mejor encaja.
drop function if exists public.recomendar_carreras(jsonb, text, text, text, text, integer);
create function public.recomendar_carreras(
  p_puntajes      jsonb,
  p_departamento  text default null,
  p_modalidad     text default null,
  p_gestion       text default null,
  p_nivel         text default null,
  p_limite        integer default 6
)
returns table (
  carrera text, titulo text, nivel text, nivel_clave text, modalidad text, departamento text, distrito text,
  area text, semaforo public.color_semaforo, acreditacion text,
  institucion text, institucion_slug text, institucion_logo text, logo_fondo_oscuro boolean, institucion_gestion text,
  sitio_web text, destacada boolean, letras text, afinidad numeric, puntaje numeric, opciones integer
)
language sql stable
set search_path = public, extensions
as $$
  with crudo as (
    select coalesce((p_puntajes ->> 'R')::float8, 0) as r, coalesce((p_puntajes ->> 'I')::float8, 0) as i,
           coalesce((p_puntajes ->> 'A')::float8, 0) as a, coalesce((p_puntajes ->> 'S')::float8, 0) as s,
           coalesce((p_puntajes ->> 'E')::float8, 0) as e, coalesce((p_puntajes ->> 'C')::float8, 0) as c
  ),
  -- Perfil normalizado (la letra más fuerte vale 1) y el departamento elegido: una sola fila.
  ctx as (
    select r / m as r, i / m as i, a / m as a, s / m as s, e / m as e, c / m as c,
           (select id from public.departamentos where nombre = p_departamento) as dep_id
      from crudo, lateral (select greatest(r, i, a, s, e, c, 1) as m) x
  ),
  letras_ofertas as (
    select o.id, o.carrera_clave, o.letras_riasec as letras, o.modalidad, o.semaforo, o.departamento_id, o.institucion_codigo,
           substr(o.letras_riasec, 1, 1) as l1, substr(o.letras_riasec, 2, 1) as l2, substr(o.letras_riasec, 3, 1) as l3
      from public.ofertas o
     where o.activa
       and o.letras_riasec is not null
       and o.nivel_clave in ('Grado', 'Tecnico superior', 'Formacion docente')
       and (p_nivel is null or o.nivel_clave = p_nivel)
  ),
  puntuadas as (
    select lo.id, lo.carrera_clave, lo.letras, i.destacada,
           -- Afinidad: letras de la carrera ponderadas 1 · 0,6 · 0,35 según su orden.
           ((case lo.l1 when 'R' then x.r when 'I' then x.i when 'A' then x.a when 'S' then x.s when 'E' then x.e when 'C' then x.c else 0 end)
            + 0.6 * (case lo.l2 when 'R' then x.r when 'I' then x.i when 'A' then x.a when 'S' then x.s when 'E' then x.e when 'C' then x.c else 0 end)
            + 0.35 * (case lo.l3 when 'R' then x.r when 'I' then x.i when 'A' then x.a when 'S' then x.s when 'E' then x.e when 'C' then x.c else 0 end))
           / (1.0 + case when lo.l2 <> '' then 0.6 else 0 end + case when lo.l3 <> '' then 0.35 else 0 end) as afinidad,
           (case when lo.departamento_id = x.dep_id then 0.20 else 0 end
            + case when p_modalidad is not null and lo.modalidad = p_modalidad then 0.08 else 0 end
            + case when p_gestion = 'Oficial' and i.gestion = 'Oficial' then 0.08
                   when p_gestion = 'Privado' and i.gestion like 'Privado%' then 0.08 else 0 end
            + case lo.semaforo when 'verde' then 0.06 when 'amarillo' then 0.03 else 0 end) as bono
      from letras_ofertas lo
      cross join ctx x
      join public.instituciones i on i.codigo = lo.institucion_codigo
  ),
  con_total as (
    -- La institución destacada suma 0,25 en las carreras que encajan con el perfil (afinidad ≥ 50 %).
    select p.*, (p.destacada and p.afinidad >= 0.5) as prioridad,
           p.afinidad + p.bono + case when p.destacada and p.afinidad >= 0.5 then 0.25 else 0 end as total
      from puntuadas p
  ),
  por_carrera as (
    -- Una fila por carrera (nombre sin tildes): primero la oferta de la institución destacada, si la ofrece;
    -- si no, la de mejor puntaje. También cuenta cuántas ofertas hay de esa carrera.
    select distinct on (p.carrera_clave)
           p.*, (count(*) over (partition by p.carrera_clave))::integer as n_opciones,
           (max(p.total) over (partition by p.carrera_clave)) as total_carrera
      from con_total p
     order by p.carrera_clave, p.prioridad desc, p.total desc, p.id
  ),
  con_variedad as (
    -- Variedad: como mucho 3 carreras del mismo tipo (mismas letras) antes de repetir tipo.
    select c.*, row_number() over (partition by c.letras order by c.total_carrera desc, c.n_opciones desc, c.carrera_clave) as rn
      from por_carrera c
  ),
  elegidas as (
    select * from con_variedad c
     order by (c.rn > 3), c.total_carrera desc, c.n_opciones desc, c.carrera_clave
     limit greatest(1, least(p_limite, 24))
  )
  -- Recién acá se buscan los nombres, solo para las pocas carreras elegidas.
  select o.carrera, o.titulo, n.nombre, o.nivel_clave, o.modalidad, d.nombre, o.distrito, ar.nombre, o.semaforo,
         o.acreditacion, i.nombre, i.slug, i.logo_url, i.logo_fondo_oscuro, i.gestion, i.sitio_web, e.prioridad,
         e.letras, round(e.afinidad::numeric, 3), round(e.total_carrera::numeric, 3), e.n_opciones
    from elegidas e
    join public.ofertas o on o.id = e.id
    join public.instituciones i on i.codigo = o.institucion_codigo
    left join public.niveles n on n.clave = o.nivel_clave
    left join public.departamentos d on d.id = o.departamento_id
    left join public.areas ar on ar.id = o.area_id
   order by (e.rn > 3), e.total_carrera desc, e.n_opciones desc, e.carrera_clave
$$;

grant execute on function public.recomendar_carreras(jsonb, text, text, text, text, integer) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Resultados del test (lo que envía quien lo completa)
-- ---------------------------------------------------------------------------

create table if not exists public.resultados_test (
  id                  uuid primary key default gen_random_uuid(),
  creado_en           timestamptz not null default now(),
  nombre              text not null check (length(trim(nombre)) between 2 and 80),
  apellido            text not null check (length(trim(apellido)) between 2 and 80),
  email               text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  telefono            text check (telefono is null or length(telefono) <= 30),
  es_menor            boolean not null,
  autorizacion_tutor  boolean not null default false,
  acepta_terminos     boolean not null check (acepta_terminos),
  acepta_novedades    boolean not null default false,
  respuestas          jsonb not null,   -- {"1":"I","2":"E",…}
  contexto            jsonb not null,   -- {"departamento":…, "modalidad":…, "gestion":…, "nivel":…}
  perfil              jsonb not null,   -- {"R":2,"I":4,…}
  recomendadas        jsonb not null,   -- [{"carrera":…, "institucion":…}, …]
  constraint resultado_menor_con_autorizacion check (not es_menor or autorizacion_tutor)
);
create index if not exists resultados_test_fecha_idx on public.resultados_test (creado_en desc);

alter table public.riasec_areas    enable row level security;
alter table public.riasec_palabras enable row level security;
alter table public.resultados_test enable row level security;

drop policy if exists "Lectura pública" on public.riasec_areas;
create policy "Lectura pública" on public.riasec_areas for select to anon, authenticated using (true);
drop policy if exists "Lectura pública" on public.riasec_palabras;
create policy "Lectura pública" on public.riasec_palabras for select to anon, authenticated using (true);
drop policy if exists "Enviar resultado" on public.resultados_test;
create policy "Enviar resultado" on public.resultados_test for insert to anon, authenticated with check (true);

grant select on public.riasec_areas, public.riasec_palabras to anon, authenticated;
grant insert (nombre, apellido, email, telefono, es_menor, autorizacion_tutor, acepta_terminos, acepta_novedades,
  respuestas, contexto, perfil, recomendadas) on public.resultados_test to anon, authenticated;
grant execute on function public.letras_riasec(text, smallint) to anon, authenticated;
grant execute on function public.recomendar_carreras(jsonb, text, text, text, text, integer) to anon, authenticated;
