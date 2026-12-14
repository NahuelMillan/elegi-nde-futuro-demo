-- Contenido de la web (correr después de 05_contenido_esquema.sql). Generado desde src/data/contenido.
begin;

insert into public.categorias_noticia (slug, nombre, orden) values
('orientacion-vocacional', 'Orientación vocacional', 1),
('carreras-y-profesiones', 'Carreras y profesiones', 2),
('universidades-e-institutos', 'Universidades e institutos', 3),
('becas-y-admision', 'Becas y admisión', 4),
('consejos-para-estudiantes', 'Consejos para estudiantes', 5),
('tendencias-laborales', 'Tendencias laborales', 6)
on conflict (slug) do update set nombre = excluded.nombre, orden = excluded.orden;

insert into public.noticias (slug, titulo, bajada, categoria_slug, cuerpo, autor, publicado_en, fuentes) values
('antes-de-elegir-tu-carrera-proba-estos-3-filtros', 'Antes de elegir tu carrera, probá estos 3 filtros', 'Qué te gusta, dónde y cómo podés estudiar, y si la carrera tiene su habilitación al día: tres preguntas que ordenan la decisión.', 'consejos-para-estudiantes', 'Elegir una carrera no se resuelve en una tarde, pero sí se puede ordenar. Estos tres filtros te ayudan a pasar de una lista larga a unas pocas opciones que valga la pena comparar.

## 1. Lo que te gusta

Empezá por tus intereses, no por la carrera de moda. El test vocacional te hace preguntas sobre actividades que disfrutás y te muestra carreras relacionadas con tu perfil.

## 2. Dónde y cómo podés estudiar

Una carrera ideal en un lugar al que no podés llegar no sirve. Filtrá por departamento y por modalidad: presencial, semipresencial, a distancia o virtual.

## 3. Que esté habilitada y, si se puede, acreditada

Revisá el semáforo de cada carrera: «Acreditada» significa que, además de estar habilitada, tiene el sello de calidad de la ANEAES o ARCU-SUR; «No acreditada», que está habilitada pero sin acreditación informada. Esa diferencia importa para tu título.

- Hacé el test vocacional.

- Usá el buscador con tu departamento y tu modalidad.

- Compará si las opciones que te queden están acreditadas.', 'Equipo Elige Tu Futuro', '2026-12-12', array['Catálogo de instituciones y ofertas habilitadas de educación superior de Paraguay (ETL del proyecto)']::text[]),
('habilitada-no-es-lo-mismo-que-acreditada', 'Habilitada no es lo mismo que acreditada', 'El CONES habilita las carreras y la ANEAES las acredita. Te explicamos la diferencia y cómo leerla en el semáforo.', 'universidades-e-institutos', 'En Paraguay, que una carrera exista en el registro oficial no significa lo mismo que estar acreditada. Son dos pasos distintos, a cargo de dos organismos.

## Habilitación: el CONES

El Consejo Nacional de Educación Superior (CONES) habilita a las instituciones y sus carreras para funcionar. Todas las carreras del buscador figuran como habilitadas en el registro.

## Acreditación: la ANEAES

La Agencia Nacional de Evaluación y Acreditación de la Educación Superior (ANEAES) evalúa la calidad de una carrera. Si la aprueba, la carrera queda acreditada por un período.

## Cómo lo mostramos

- Acreditada (verde): habilitada y acreditada por la ANEAES o ARCU-SUR.

- No acreditada: habilitada, sin acreditación informada.

Hoy, de las 10.564 carreras activas del catálogo, 74 figuran como acreditadas. Antes de inscribirte, consultá a la institución por el estado actual de tu carrera.', 'Equipo Elige Tu Futuro', '2026-12-12', array['Catálogo de instituciones y ofertas habilitadas de educación superior de Paraguay (ETL del proyecto)']::text[]),
('carrera-universitaria-tecnicatura-o-profesorado', 'Carrera universitaria, tecnicatura o profesorado: ¿cuál va con vos?', 'Tres caminos distintos después del colegio. Qué tiene cada uno y cuántas opciones hay en el país.', 'carreras-y-profesiones', 'Cuando buscás qué estudiar vas a ver tres grandes tipos de carreras. No hay uno mejor que otro: depende de lo que querés hacer y del tiempo que podés dedicar.

## Carrera universitaria

Licenciaturas, ingenierías y carreras como Medicina o Derecho. Son las más largas y se dictan en universidades e institutos superiores. En el catálogo hay 3.041 activas.

## Tecnicatura superior

Formación más corta y práctica, pensada para salir antes a trabajar en un oficio técnico. La mayoría se dicta en institutos técnicos superiores. Hay 2.048 activas.

## Profesorado

Formación para enseñar en la educación inicial, escolar básica o media. Se dicta sobre todo en institutos de formación docente. Hay 793 activos.

Confirmá siempre la duración y el título exacto con la institución: cambian de una carrera a otra.', 'Equipo Elige Tu Futuro', '2026-12-12', array['Catálogo de instituciones y ofertas habilitadas de educación superior de Paraguay (ETL del proyecto)']::text[]),
('que-es-arancel-cero', '¿Qué es Arancel Cero?', 'La Ley 6628/2020 permite estudiar sin pagar arancel en universidades públicas. Qué tenés que revisar antes de postular.', 'becas-y-admision', 'Arancel Cero es el programa creado por la Ley 6628/2020. Si egresaste de un colegio público o subvencionado, podrías estudiar sin pagar arancel en una universidad pública.

## Qué revisar

- Si tu colegio es público o subvencionado.

- Si la carrera y la universidad que elegiste participan del programa.

- Las fechas y los requisitos de la convocatoria de este año.

Las condiciones pueden cambiar de un año a otro. Antes de decidir, confirmalas con la universidad pública donde querés estudiar.', 'Equipo Elige Tu Futuro', '2026-12-12', array['Ley 6628/2020']::text[]),
('las-areas-con-mas-carreras-en-paraguay', 'Las áreas de estudio con más carreras en Paraguay', 'Administración y derecho, y salud encabezan la oferta. Un panorama por área a partir del registro oficial.', 'tendencias-laborales', 'Mirar cuántas carreras hay en cada área te da una idea de dónde está la oferta, aunque no te dice por sí solo dónde hay más trabajo.

## Las áreas con más carreras activas

- Administración de empresas y derecho: 2.030.

- Salud y bienestar: 1.739.

- Educación: 991.

- Tecnologías de la información y la comunicación: 282.

- Ciencias sociales, periodismo e información: 262.

- Ingeniería, industria y construcción: 238.

## Más oferta no siempre es más salida

Un área con muchas carreras también tiene muchos egresados. Cruzá esta información con lo que te gusta y con el campo laboral de cada profesión antes de decidir.', 'Equipo Elige Tu Futuro', '2026-12-12', array['Catálogo de instituciones y ofertas habilitadas de educación superior de Paraguay (ETL del proyecto). Cifras de carreras activas con área informada.']::text[])
on conflict (slug) do update set titulo = excluded.titulo, bajada = excluded.bajada, categoria_slug = excluded.categoria_slug, cuerpo = excluded.cuerpo, autor = excluded.autor, publicado_en = excluded.publicado_en, fuentes = excluded.fuentes;

insert into public.becas (slug, nombre, organismo, tipo, niveles, descripcion, requisitos, cobertura, inscripcion_desde, inscripcion_hasta, enlace_oficial, fuente, verificado_en) values
('arancel-cero', 'Arancel Cero', 'Universidades públicas de Paraguay', 'Exoneración de arancel', array['Carrera universitaria']::text[], 'Si egresaste de un colegio público o subvencionado, podrías estudiar sin pagar arancel en una universidad pública.', array['Haber egresado de un colegio público o subvencionado.', 'Cursar una carrera en una universidad pública que participe del programa.']::text[], 'Arancel de la carrera.', null, null, null, 'Ley 6628/2020', null)
on conflict (slug) do update set nombre = excluded.nombre, organismo = excluded.organismo, tipo = excluded.tipo, niveles = excluded.niveles, descripcion = excluded.descripcion, requisitos = excluded.requisitos, cobertura = excluded.cobertura, inscripcion_desde = excluded.inscripcion_desde, inscripcion_hasta = excluded.inscripcion_hasta, enlace_oficial = excluded.enlace_oficial, fuente = excluded.fuente, verificado_en = excluded.verificado_en;

-- eventos: sin filas en src/data/contenido
insert into public.campos_laborales (area_id, descripcion, ocupaciones, habilidades) values
(1, 'Gestión de empresas, finanzas, comercio, marketing y servicios jurídicos.', array['Administración y gestión de empresas', 'Contabilidad y auditoría', 'Marketing y ventas', 'Abogacía y escribanía', 'Emprendimiento propio']::text[], array['Análisis de números', 'Comunicación', 'Negociación', 'Organización']::text[]),
(9, 'Atención de la salud de las personas en hospitales, clínicas, farmacias y la comunidad.', array['Medicina', 'Enfermería', 'Odontología', 'Kinesiología y fisioterapia', 'Bioquímica y farmacia', 'Nutrición']::text[], array['Empatía', 'Trabajo bajo presión', 'Atención al detalle', 'Trabajo en equipo']::text[]),
(6, 'Enseñanza en todos los niveles y apoyo al aprendizaje.', array['Docencia en educación inicial y escolar básica', 'Docencia en educación media', 'Educación especial', 'Gestión educativa', 'Orientación escolar']::text[], array['Paciencia', 'Comunicación', 'Planificación', 'Creatividad']::text[]),
(11, 'Desarrollo de software, redes, datos y soporte tecnológico.', array['Desarrollo de software', 'Análisis de sistemas', 'Soporte técnico y redes', 'Análisis de datos', 'Ciberseguridad']::text[], array['Lógica', 'Resolución de problemas', 'Aprendizaje continuo', 'Inglés técnico']::text[]),
(5, 'Estudio de la sociedad, la comunicación y el comportamiento humano.', array['Psicología', 'Periodismo y comunicación', 'Trabajo social', 'Ciencias políticas', 'Investigación social']::text[], array['Escucha', 'Redacción', 'Pensamiento crítico', 'Investigación']::text[]),
(7, 'Diseño, construcción y mantenimiento de obras, procesos y máquinas.', array['Ingeniería civil', 'Arquitectura', 'Ingeniería industrial', 'Electricidad y electrónica', 'Mecánica']::text[], array['Matemática', 'Pensamiento espacial', 'Gestión de proyectos', 'Seguridad laboral']::text[]),
(3, 'Creación artística, diseño, idiomas, historia y filosofía.', array['Diseño gráfico', 'Música', 'Artes visuales', 'Traducción e idiomas', 'Gestión cultural']::text[], array['Creatividad', 'Sensibilidad estética', 'Constancia', 'Comunicación']::text[]),
(2, 'Producción agropecuaria, recursos forestales y salud animal.', array['Agronomía', 'Veterinaria', 'Producción ganadera', 'Ingeniería forestal', 'Agronegocios']::text[], array['Trabajo de campo', 'Observación', 'Planificación', 'Cuidado del ambiente']::text[]),
(4, 'Investigación científica, análisis de datos y cuidado del ambiente.', array['Biología', 'Química', 'Matemática y estadística', 'Ciencias ambientales', 'Investigación en laboratorio']::text[], array['Curiosidad', 'Método', 'Análisis', 'Precisión']::text[]),
(10, 'Turismo, hotelería, gastronomía, transporte y seguridad.', array['Turismo y hotelería', 'Gastronomía', 'Logística y transporte', 'Seguridad', 'Deporte y recreación']::text[], array['Atención al público', 'Idiomas', 'Organización', 'Trabajo en equipo']::text[])
on conflict (area_id) do update set descripcion = excluded.descripcion, ocupaciones = excluded.ocupaciones, habilidades = excluded.habilidades;

commit;
