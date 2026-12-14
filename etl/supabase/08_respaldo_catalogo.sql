-- 08 · Respaldo del catálogo oficial (instituciones y ofertas de educación superior).
--
-- Cada carga del catálogo queda guardada con su fecha y su fuente, aunque los sitios oficiales
-- (MEC, CONES, ANEAES) estén caídos. Las cargas nuevas no borran las anteriores: si un archivo
-- nuevo viene mal, se puede volver a una carga anterior con restaurar_catalogo().
--
-- Uso:
--   select public.respaldar_catalogo('Fuente', 'archivo.xlsx', '2026-12-09', 'nota');  -- guarda lo que hay ahora
--   select * from public.cargas_catalogo order by id desc;                              -- lista de respaldos
--   select public.restaurar_catalogo(1);                                                -- vuelve a la carga 1
--
-- Los respaldos no se pueden leer desde la web (solo desde el panel de Supabase).

create table if not exists public.cargas_catalogo (
  id               bigint generated always as identity primary key,
  creada_en        timestamptz not null default now(),
  fuente           text not null,
  archivo          text,
  descargado_en    date,
  nota             text,
  instituciones    integer not null,
  ofertas          integer not null,
  ofertas_activas  integer not null,
  acreditadas      integer not null
);
comment on table public.cargas_catalogo is 'Cada respaldo del catálogo oficial: fecha, fuente y totales.';

create table if not exists public.respaldo_instituciones (
  carga_id  bigint not null references public.cargas_catalogo (id) on delete cascade,
  codigo    integer not null,
  datos     jsonb not null,
  primary key (carga_id, codigo)
);
comment on table public.respaldo_instituciones is 'Copia de public.instituciones en cada carga (una fila por institución, en JSON).';

create table if not exists public.respaldo_ofertas (
  carga_id  bigint not null references public.cargas_catalogo (id) on delete cascade,
  clave     text not null,
  datos     jsonb not null,
  primary key (carga_id, clave)
);
comment on table public.respaldo_ofertas is 'Copia de public.ofertas en cada carga (una fila por oferta, en JSON).';

-- Privadas: sin políticas, la clave pública de la web no puede leerlas ni escribirlas.
alter table public.cargas_catalogo        enable row level security;
alter table public.respaldo_instituciones enable row level security;
alter table public.respaldo_ofertas       enable row level security;
revoke all on public.cargas_catalogo, public.respaldo_instituciones, public.respaldo_ofertas from anon, authenticated;

-- Guarda una copia completa del catálogo actual y devuelve el número de carga.
create or replace function public.respaldar_catalogo(
  p_fuente text, p_archivo text default null, p_descargado_en date default null, p_nota text default null
) returns bigint
language plpgsql
set search_path = public
as $$
declare
  v_carga bigint;
begin
  insert into cargas_catalogo (fuente, archivo, descargado_en, nota, instituciones, ofertas, ofertas_activas, acreditadas)
  select p_fuente, p_archivo, p_descargado_en, p_nota,
         (select count(*) from instituciones),
         count(*), count(*) filter (where activa), count(*) filter (where activa and semaforo = 'verde')
  from ofertas
  returning id into v_carga;

  insert into respaldo_instituciones (carga_id, codigo, datos)
  select v_carga, i.codigo, to_jsonb(i) from instituciones i;

  insert into respaldo_ofertas (carga_id, clave, datos)
  select v_carga, o.clave, to_jsonb(o) - 'id' - 'acreditacion' - 'semaforo' - 'carrera_clave'
  from ofertas o where o.clave is not null;

  return v_carga;
end $$;

-- Vuelve el catálogo al estado de una carga anterior (antes guarda el estado actual por si acaso).
create or replace function public.restaurar_catalogo(p_carga bigint) returns bigint
language plpgsql
set search_path = public
as $$
declare
  v_previa bigint;
  c_inst text;
  c_ofer text;
begin
  if not exists (select 1 from cargas_catalogo where id = p_carga) then
    raise exception 'No existe la carga %', p_carga;
  end if;
  v_previa := respaldar_catalogo('Respaldo automático antes de restaurar la carga ' || p_carga);

  select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into c_inst
  from information_schema.columns where table_schema = 'public' and table_name = 'instituciones' and is_generated = 'NEVER';
  select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into c_ofer
  from information_schema.columns where table_schema = 'public' and table_name = 'ofertas'
    and is_generated = 'NEVER' and is_identity = 'NO';

  execute format(
    'insert into instituciones (%1$s) select %3$s from respaldo_instituciones r, jsonb_populate_record(null::instituciones, r.datos) p
     where r.carga_id = $1 on conflict (codigo) do update set (%1$s) = row(%2$s)',
    c_inst,
    (select string_agg('excluded.' || x, ', ') from unnest(string_to_array(c_inst, ', ')) x),
    (select string_agg('p.' || x, ', ') from unnest(string_to_array(c_inst, ', ')) x)) using p_carga;

  update ofertas set activa = false where activa;
  execute format(
    'insert into ofertas (%1$s) select %3$s from respaldo_ofertas r, jsonb_populate_record(null::ofertas, r.datos) p
     where r.carga_id = $1 on conflict (clave) do update set (%1$s) = row(%2$s)',
    c_ofer,
    (select string_agg('excluded.' || x, ', ') from unnest(string_to_array(c_ofer, ', ')) x),
    (select string_agg('p.' || x, ', ') from unnest(string_to_array(c_ofer, ', ')) x)) using p_carga;

  return v_previa;
end $$;

revoke execute on function public.respaldar_catalogo(text, text, date, text) from public, anon, authenticated;
revoke execute on function public.restaurar_catalogo(bigint) from public, anon, authenticated;

-- Primer respaldo: el catálogo que está cargado hoy.
select public.respaldar_catalogo(
  'Registro de ofertas de educación superior de Paraguay (MEC / CONES), vía ETL del proyecto',
  'etl/catalogo_paraguay.xlsx',
  '2026-12-09',
  'Primer respaldo, guardado mientras los sitios del CONES y la ANEAES están caídos.'
)
where not exists (select 1 from public.cargas_catalogo);
