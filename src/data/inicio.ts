// Contenido de la página de inicio. Separado del marcado para editar textos sin tocar componentes.
import { RUTAS } from './carreras';
import { RUTA_INSTITUCIONES } from './catalogo';
import { RUTAS_CONTENIDO } from './contenido';

/** Ruta pública de un ícono del kit de marca (public/marca/iconos). */
export const rutaIcono = (nombre: string): string => `/marca/iconos/${nombre}.webp`;

export interface BotonPortada {
  etiqueta: string;
  enlace: string;
  icono: string;
}

/** Botones bajo el título de la portada (documento «Elige tu futuro», sección 1). */
export const BOTONES_PORTADA: BotonPortada[] = [
  { etiqueta: 'Descubrir mi vocación', enlace: RUTAS.test, icono: 'portada-test' },
  { etiqueta: 'Explorar carreras', enlace: RUTAS.buscador, icono: 'portada-carreras' },
  { etiqueta: 'Arancel y becas', enlace: RUTAS_CONTENIDO.becas, icono: 'portada-becas' },
  { etiqueta: 'Ver instituciones', enlace: RUTA_INSTITUCIONES, icono: 'portada-instituciones' },
];

export interface Herramienta {
  titulo: string;
  /** Frase grande de la tarjeta */
  gancho: string;
  descripcion: string;
  icono: string;
  boton: string;
  enlace: string;
}

/** Sección 4 · «Explorá, compará y elegí tu futuro». El semáforo se suma como diferenciador de la marca. */
export const HERRAMIENTAS: Herramienta[] = [
  { titulo: 'Test vocacional', gancho: '¿Todavía no sabés qué estudiar?', descripcion: 'Descubrí tus intereses y explorá carreras que podrían conectar con lo que te gusta.', icono: 'test', boton: 'Hacer el test gratis', enlace: RUTAS.test },
  { titulo: 'Buscador de carreras', gancho: 'Encontrá la carrera que va con vos.', descripcion: 'Explorá diferentes áreas de estudio y conocé las opciones académicas disponibles en Paraguay.', icono: 'carreras', boton: 'Buscar carreras', enlace: RUTAS.buscador },
  { titulo: 'Universidades e institutos', gancho: 'Tu próximo paso puede empezar acá.', descripcion: 'Conocé instituciones, carreras, sedes y modalidades de estudio.', icono: 'instituciones', boton: 'Explorar instituciones', enlace: RUTA_INSTITUCIONES },
  { titulo: 'Admisión', gancho: 'Preparate para dar el siguiente paso.', descripcion: 'Informate sobre requisitos, inscripciones y fechas importantes de ingreso a las instituciones educativas.', icono: 'calendario', boton: 'Ver información de admisión', enlace: RUTAS_CONTENIDO.admision },
  { titulo: 'Becas y financiamiento', gancho: 'Que la falta de información no frene tus planes.', descripcion: 'Conocé oportunidades de becas y opciones de apoyo económico para continuar tus estudios.', icono: 'arancel', boton: 'Explorar becas', enlace: RUTAS_CONTENIDO.becas },
  { titulo: 'Mercado laboral', gancho: 'Conocé las oportunidades de tu futura profesión.', descripcion: 'Descubrí en qué podrías trabajar y explorá información sobre el campo laboral de distintas carreras.', icono: 'mercado', boton: 'Explorar profesiones', enlace: RUTAS_CONTENIDO.mercado },
  { titulo: 'Eventos y charlas', gancho: 'Conocé más sobre tu futuro.', descripcion: 'Encontrá ferias educativas, charlas vocacionales y actividades de universidades e institutos.', icono: 'familias', boton: 'Ver eventos', enlace: RUTAS_CONTENIDO.eventos },
  { titulo: 'Semáforo de habilitación', gancho: '¿Habilitada o no habilitada?', descripcion: 'Mirá si la carrera está habilitada por el CONES y/o la ANEAES antes de inscribirte.', icono: 'semaforo', boton: 'Entender el semáforo', enlace: '#semaforo' },
];

export interface PreguntaFrecuente {
  pregunta: string;
  respuesta: string;
}

export const PREGUNTAS_FRECUENTES: PreguntaFrecuente[] = [
  { pregunta: '¿Qué es Elige Tu Futuro Paraguay?', respuesta: 'Es la versión paraguaya de EligeTuFuturo.cl: una plataforma gratuita con test vocacional, buscador de carreras y un semáforo que dice si cada carrera está habilitada.' },
  { pregunta: '¿Cómo sé qué carrera estudiar en Paraguay?', respuesta: 'Empezá por el test vocacional: son 12 preguntas basadas en el modelo RIASEC. Después revisá en cada ficha el semáforo, la modalidad, el arancel y las fechas de ingreso.' },
  { pregunta: '¿Qué significa el semáforo?', respuesta: 'Te dice si una carrera está habilitada. Habilitada (verde): está habilitada por el CONES y/o la ANEAES y figura en el registro oficial. No habilitada (rojo): no está habilitada por el CONES ni por la ANEAES y no figura en el registro; su título podría no tener validez, así que pedile a la institución la resolución de habilitación antes de inscribirte.' },
  { pregunta: '¿Quién habilita las carreras universitarias en Paraguay?', respuesta: 'Las carreras de educación superior en Paraguay están habilitadas por el CONES (Consejo Nacional de Educación Superior) y/o la ANEAES (Agencia Nacional de Evaluación y Acreditación de la Educación Superior). El CONES habilita las carreras y lleva el registro oficial; la ANEAES evalúa y acredita su calidad.' },
  { pregunta: '¿Cómo saber si una carrera está habilitada en Paraguay?', respuesta: 'Buscala en el buscador de Elige Tu Futuro Paraguay: si sale en verde («Habilitada»), está habilitada por el CONES y/o la ANEAES y figura en el registro oficial. Si no aparece, pedile a la institución la resolución de habilitación antes de inscribirte.' },
  { pregunta: '¿La plataforma tiene costo?', respuesta: 'No. Es gratis para el estudiante. Las instituciones pueden pagar por visibilidad, pero eso no cambia el test ni el semáforo.' },
];

