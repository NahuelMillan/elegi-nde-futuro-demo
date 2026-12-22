// Contenido editorial de la web: noticias, becas, admisión, eventos y mercado laboral.
// Los mismos JSON alimentan la base de Supabase (etl/supabase/generar_sql.py → 06_contenido_datos.sql).
import datosNoticias from './contenido/noticias.json';
import datosBecas from './contenido/becas.json';
import datosEventos from './contenido/eventos.json';
import datosAdmision from './contenido/admision.json';
import datosMercado from './contenido/mercado-laboral.json';
import { INSTITUCIONES, ofertasDe } from './catalogo';

export const RUTAS_CONTENIDO = {
  admision: '/admision/',
  fechas: '/admision/#fechas',
  requisitos: '/admision/#requisitos',
  becas: '/becas/',
  mercado: '/mercado-laboral/',
  eventos: '/eventos/',
  noticias: '/noticias/',
  noticia: (slug: string) => `/noticias/${slug}/`,
  categoria: (slug: string) => `/noticias/?categoria=${slug}`,
  contacto: '/contacto/',
  publicidad: '/contacto/?tipo=publicidad',
  privacidad: '/privacidad/',
  terminos: '/terminos/',
  nosotros: '/nosotros/',
  solicitar: (slugInstitucion?: string) => `/solicitar-informacion/${slugInstitucion ? `?institucion=${slugInstitucion}` : ''}`,
} as const;

// --- Noticias y consejos ---------------------------------------------------

export interface Categoria { slug: string; nombre: string }
export interface Noticia {
  slug: string;
  titulo: string;
  bajada: string;
  categoria: string;
  autor: string;
  publicado_en: string;
  /** Párrafos. "## " = subtítulo, "- " = ítem de lista. */
  cuerpo: string[];
  fuentes: string[];
}

export const CATEGORIAS: Categoria[] = datosNoticias.categorias;
export const NOTICIAS: Noticia[] = [...datosNoticias.noticias].sort((a, b) => b.publicado_en.localeCompare(a.publicado_en));
export const nombreCategoria = (slug: string): string => CATEGORIAS.find((c) => c.slug === slug)?.nombre ?? slug;

/** Fecha AAAA-MM-DD → "12 de diciembre de 2026" (sin depender de la zona horaria). */
export const fechaLarga = (iso: string): string => {
  const [a, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d)).toLocaleDateString('es-PY', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
};

/** Agrupa el cuerpo de una noticia en bloques para dibujarlo: párrafos, subtítulos y listas. */
export type Bloque = { tipo: 'p' | 'h2'; texto: string } | { tipo: 'ul'; items: string[] };
export function bloquesDe(cuerpo: string[]): Bloque[] {
  const bloques: Bloque[] = [];
  for (const linea of cuerpo) {
    if (linea.startsWith('## ')) bloques.push({ tipo: 'h2', texto: linea.slice(3) });
    else if (linea.startsWith('- ')) {
      const ultimo = bloques.at(-1);
      if (ultimo?.tipo === 'ul') ultimo.items.push(linea.slice(2));
      else bloques.push({ tipo: 'ul', items: [linea.slice(2)] });
    } else bloques.push({ tipo: 'p', texto: linea });
  }
  return bloques;
}

// --- Becas ----------------------------------------------------------------

export interface Beca {
  slug: string;
  nombre: string;
  organismo: string;
  tipo: string;
  niveles: string[];
  descripcion: string;
  requisitos: string[];
  cobertura: string | null;
  inscripcion_desde: string | null;
  inscripcion_hasta: string | null;
  enlace_oficial: string | null;
  fuente: string;
  verificado_en: string | null;
}
export const BECAS: Beca[] = datosBecas.becas;

// --- Admisión ---------------------------------------------------------------

export interface Paso { titulo: string; texto: string }
export interface Convocatoria {
  institucion: string; // slug
  titulo: string;
  tipo: 'inscripcion' | 'curso_probatorio' | 'examen_ingreso' | 'entrevista' | 'matriculacion';
  desde: string;
  hasta?: string;
  requisitos: string[];
  enlace_oficial?: string;
  fuente: string;
  verificado_en: string;
}
export const PASOS_ADMISION: Paso[] = datosAdmision.pasos;
export const CONVOCATORIAS: Convocatoria[] = datosAdmision.convocatorias as Convocatoria[];
export const TIPOS_CONVOCATORIA: Record<Convocatoria['tipo'], string> = {
  inscripcion: 'Inscripción',
  curso_probatorio: 'Curso probatorio',
  examen_ingreso: 'Examen de ingreso',
  entrevista: 'Entrevista',
  matriculacion: 'Matriculación',
};

// --- Eventos ---------------------------------------------------------------

export interface Evento {
  slug: string;
  titulo: string;
  tipo: 'feria' | 'charla' | 'taller' | 'puertas_abiertas' | 'otro';
  descripcion?: string;
  organizador?: string;
  inicia_en: string;
  termina_en?: string;
  modalidad?: 'Presencial' | 'Virtual' | 'Híbrida';
  lugar?: string;
  departamento?: string;
  enlace_inscripcion?: string;
}
export const EVENTOS: Evento[] = (datosEventos.eventos as Evento[]).sort((a, b) => a.inicia_en.localeCompare(b.inicia_en));
export const TIPOS_EVENTO: Record<Evento['tipo'], string> = {
  feria: 'Feria educativa', charla: 'Charla vocacional', taller: 'Taller', puertas_abiertas: 'Puertas abiertas', otro: 'Actividad',
};

// --- Mercado laboral -------------------------------------------------------

export interface CampoLaboral { area: string; descripcion: string; ocupaciones: string[]; habilidades: string[]; carreras: number }

/** Campos laborales por área, con la cantidad de carreras activas del catálogo, de mayor a menor. */
export function camposLaborales(): CampoLaboral[] {
  const porArea = new Map<string, number>();
  for (const institucion of INSTITUCIONES) {
    for (const oferta of ofertasDe(institucion)) porArea.set(oferta.area, (porArea.get(oferta.area) ?? 0) + 1);
  }
  return datosMercado.campos
    .map((campo) => ({ ...campo, carreras: porArea.get(campo.area) ?? 0 }))
    .sort((a, b) => b.carreras - a.carreras);
}

/** Nombre corto del área para tarjetas y enlaces. */
export const areaCorta = (area: string): string => area.replace(/ \(TIC\)$/, '');

// --- Formularios -------------------------------------------------------------

/** Departamentos con el mismo id que en Supabase (etl/supabase/02_referencias.sql). */
export const DEPARTAMENTOS_BD = [
  'Alto Paraguay', 'Alto Paraná', 'Amambay', 'Boquerón', 'Caaguazú', 'Caazapá', 'Canindeyú', 'Capital', 'Central',
  'Concepción', 'Cordillera', 'Guairá', 'Itapúa', 'Misiones', 'Paraguarí', 'Presidente Hayes', 'San Pedro', 'Ñeembucú',
].map((nombre, i) => ({ id: i + 1, nombre }));

export const SITUACIONES = [
  { valor: 'cursando_media', texto: 'Estoy en la Educación Media' },
  { valor: 'egresado', texto: 'Ya terminé el colegio' },
  { valor: 'estudiando_superior', texto: 'Ya estudio una carrera' },
  { valor: 'trabajando', texto: 'Trabajo y quiero retomar' },
  { valor: 'otra', texto: 'Otra situación' },
];
