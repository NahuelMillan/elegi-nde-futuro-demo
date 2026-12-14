-- Datos de referencia (correr después de 01_esquema.sql)
begin;
update public.ofertas set activa = false where activa;

insert into public.departamentos (id, nombre) values
(1, 'Alto Paraguay'),
(2, 'Alto Paraná'),
(3, 'Amambay'),
(4, 'Boquerón'),
(5, 'Caaguazú'),
(6, 'Caazapá'),
(7, 'Canindeyú'),
(8, 'Capital'),
(9, 'Central'),
(10, 'Concepción'),
(11, 'Cordillera'),
(12, 'Guairá'),
(13, 'Itapúa'),
(14, 'Misiones'),
(15, 'Paraguarí'),
(16, 'Presidente Hayes'),
(17, 'San Pedro'),
(18, 'Ñeembucú')
on conflict (id) do update set nombre = excluded.nombre;
insert into public.niveles (clave, nombre, orden) values
('Grado', 'Carrera universitaria', 1),
('Tecnico superior', 'Tecnicatura superior', 2),
('Formacion docente', 'Profesorado', 3),
('Posgrado', 'Posgrado', 4),
('Capacitacion / formacion continua', 'Curso de capacitación', 5),
('Pre-grado (otros)', 'Otros estudios', 6),
('No definido', 'Sin categoría', 7)
on conflict (clave) do update set nombre = excluded.nombre, orden = excluded.orden;
insert into public.areas (id, nombre) values
(1, 'Administración de empresas y derecho'),
(2, 'Agricultura, silvicultura, pesca y veterinaria'),
(3, 'Artes y humanidades'),
(4, 'Ciencias naturales, matemáticas y estadística'),
(5, 'Ciencias sociales, periodismo e información'),
(6, 'Educación'),
(7, 'Ingeniería, industria y construcción'),
(8, 'Programas y certificaciones genéricos'),
(9, 'Salud y bienestar'),
(10, 'Servicios'),
(11, 'Tecnologías de la información y la comunicación (TIC)')
on conflict (id) do update set nombre = excluded.nombre;
commit;
