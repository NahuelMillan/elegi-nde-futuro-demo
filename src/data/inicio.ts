// Contenido de la página de inicio. Separado del marcado para editar textos sin tocar componentes.
import { RUTAS, type Estado } from './carreras';

/** Ruta pública de un ícono del kit de marca (public/marca/iconos). */
export const rutaIcono = (nombre: string): string => `/marca/iconos/${nombre}.webp`;

export interface AccesoRapido {
  etiqueta: string;
  enlace: string;
  icono: string;
}

/** Botones bajo el título de la portada. */
export const ACCESOS_RAPIDOS: AccesoRapido[] = [
  { etiqueta: 'Test vocacional', enlace: RUTAS.test, icono: 'test-home' },
  { etiqueta: 'Carreras', enlace: RUTAS.buscador, icono: 'carreras-home' },
  { etiqueta: 'Semáforo', enlace: '#semaforo', icono: 'semaforo-home' },
  { etiqueta: 'Arancel Cero', enlace: '#arancel-cero', icono: 'arancel-home' },
];

export interface Herramienta {
  titulo: string;
  descripcion: string;
  icono: string;
  /** Sin enlace la tarjeta se muestra como "Próximamente". */
  enlace?: string;
}

export const HERRAMIENTAS: Herramienta[] = [
  { titulo: 'Test vocacional', descripcion: '5 minutos y sabrás por dónde empezar', icono: 'test', enlace: RUTAS.test },
  { titulo: 'Buscador de carreras', descripcion: 'Filtrá por departamento, modalidad y semáforo', icono: 'carreras', enlace: RUTAS.buscador },
  { titulo: 'Semáforo regulatorio', descripcion: 'Habilitada por el CONES, acreditada por la ANEAES', icono: 'semaforo', enlace: '#semaforo' },
  { titulo: 'Arancel Cero y becas', descripcion: 'Cómo estudiar sin pagar arancel', icono: 'arancel', enlace: '#arancel-cero' },
  { titulo: 'Calendario de ingreso', descripcion: 'Cursos probatorios y exámenes por facultad', icono: 'calendario' },
  { titulo: 'Todas las instituciones', descripcion: 'Universidades públicas y privadas', icono: 'instituciones' },
  { titulo: 'Mercado laboral', descripcion: 'Qué carreras tienen más salida', icono: 'mercado' },
  { titulo: 'Guía para familias', descripcion: 'Cómo acompañar la decisión', icono: 'familias' },
];

export interface PreguntaFrecuente {
  pregunta: string;
  respuesta: string;
}

export const PREGUNTAS_FRECUENTES: PreguntaFrecuente[] = [
  { pregunta: '¿Qué es Elige Tu Futuro Paraguay?', respuesta: 'Es la versión paraguaya de EligeTuFuturo.cl: una plataforma gratuita con test vocacional, buscador de carreras y un semáforo que dice si cada carrera está habilitada y acreditada.' },
  { pregunta: '¿Cómo sé qué carrera estudiar en Paraguay?', respuesta: 'Empezá por el test vocacional: son 12 preguntas basadas en el modelo RIASEC. Después revisá en cada ficha el semáforo, la modalidad, el arancel y las fechas de ingreso.' },
  { pregunta: '¿Qué significa el semáforo?', respuesta: 'Verde: habilitada y acreditada. Amarillo: en proceso de acreditación. Naranja: habilitada, sin acreditación. Gris: sin dato oficial. Desde 2028 el MEC solo registra títulos de carreras acreditadas.' },
  { pregunta: '¿La plataforma tiene costo?', respuesta: 'No. Es gratis para el estudiante. Las instituciones pueden pagar por visibilidad, pero eso no cambia el test ni el semáforo.' },
];

/** Orden en que se explican los estados del semáforo. */
export const ORDEN_SEMAFORO: Estado[] = ['verde', 'amarillo', 'naranja', 'gris'];

/** Estados que se pueden destacar en la portada (RN-04: solo verde o amarillo). */
export const ESTADOS_DESTACABLES: Estado[] = ['verde', 'amarillo'];
