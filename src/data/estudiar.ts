// Páginas para captar búsquedas con intención de estudiar ("dónde estudiar psicología", "universidades en Encarnación",
// "carreras a distancia"). Se generan solas a partir del catálogo oficial; cada una lleva un formulario de lead.
import { INSTITUCIONES, nombreDepartamento, normalizar, ofertasDe, type Institucion, type Oferta } from './catalogo';
import { conTildes } from './textos';

/** Institución que va primero en las listas (decisión comercial). */
export const SLUG_PRIORITARIA = 'universidad-autonoma-del-paraguay';

export const RUTAS_ESTUDIAR = {
  guia: '/estudiar/',
  carrera: (slug: string) => `/carreras/${slug}/`,
  ciudad: (slug: string) => `/estudiar-en/${slug}/`,
  area: (slug: string) => `/areas/${slug}/`,
  distancia: '/carreras-a-distancia/',
} as const;

/** Mínimo de carreras para que una carrera o ciudad tenga página propia (menos sería una página casi vacía). */
const MINIMO_CARRERA = 5;
const MINIMO_CIUDAD = 25;

/** Niveles que busca quien sale del colegio: carrera universitaria, tecnicatura y profesorado. */
const NIVELES_INTERES = new Set(['Grado', 'Tecnico superior', 'Formacion docente']);
const MODALIDADES_DISTANCIA = new Set(['A distancia', 'Virtual', 'Semipresencial']);

export const slugDe = (texto: string): string => normalizar(texto).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export interface Fila { institucion: Institucion; oferta: Oferta }

const FILAS: Fila[] = INSTITUCIONES.flatMap((institucion) =>
  ofertasDe(institucion).filter((o) => NIVELES_INTERES.has(o.nivel)).map((oferta) => ({ institucion, oferta })));

export interface GrupoInstitucion { institucion: Institucion; ofertas: Oferta[] }

/** Instituciones de una página, con la prioritaria primero y después las que más carreras tienen. */
export function agruparPorInstitucion(filas: Fila[]): GrupoInstitucion[] {
  const grupos = new Map<number, GrupoInstitucion>();
  for (const { institucion, oferta } of filas) {
    const grupo = grupos.get(institucion.id) ?? { institucion, ofertas: [] };
    grupo.ofertas.push(oferta);
    grupos.set(institucion.id, grupo);
  }
  const prioridad = (g: GrupoInstitucion) => (g.institucion.slug === SLUG_PRIORITARIA ? 1 : 0);
  return [...grupos.values()].sort((a, b) =>
    prioridad(b) - prioridad(a) || b.ofertas.length - a.ofertas.length || a.institucion.nombre.localeCompare(b.institucion.nombre, 'es'));
}

/** Valores distintos ordenados por cuántas veces aparecen. */
export function masFrecuentes(valores: string[], cantidad = Infinity): string[] {
  const cuenta = new Map<string, number>();
  for (const v of valores) if (v) cuenta.set(v, (cuenta.get(v) ?? 0) + 1);
  return [...cuenta.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es')).slice(0, cantidad).map(([v]) => v);
}

/** "A, B y C" */
export const enumerar = (items: string[]): string =>
  items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} y ${items.at(-1)}`;

export interface PaginaEstudio { slug: string; nombre: string; filas: Fila[] }

function paginas(clave: (f: Fila) => string, nombre: (filas: Fila[]) => string, minimo: number): PaginaEstudio[] {
  const porClave = new Map<string, Fila[]>();
  for (const f of FILAS) {
    const k = clave(f);
    if (!k) continue;
    porClave.set(k, [...(porClave.get(k) ?? []), f]);
  }
  const usados = new Set<string>();
  return [...porClave.values()]
    .filter((filas) => filas.length >= minimo)
    .sort((a, b) => b.length - a.length)
    .map((filas) => {
      const n = nombre(filas);
      let slug = slugDe(n);
      for (let i = 2; usados.has(slug); i++) slug = `${slugDe(n)}-${i}`;
      usados.add(slug);
      return { slug, nombre: n, filas };
    });
}

const claveCarrera = (f: Fila) => normalizar(f.oferta.carrera).replace(/\s+/g, ' ').trim();

/** Una página por carrera ("Enfermería", "Psicología"…), con el nombre escrito como más se usa en el registro. */
export const CARRERAS_SEO = paginas(claveCarrera, (filas) => conTildes(masFrecuentes(filas.map((f) => f.oferta.carrera.trim()))[0]), MINIMO_CARRERA);

/** Una página por ciudad con suficiente oferta. */
export const CIUDADES_SEO = paginas((f) => f.oferta.distrito.trim(), (filas) => filas[0].oferta.distrito.trim(), MINIMO_CIUDAD);

/** Una página por área de estudio. */
export const AREAS_SEO = paginas(
  (f) => (f.oferta.area && f.oferta.area !== 'Programas y certificaciones genéricos' ? f.oferta.area : ''),
  (filas) => filas[0].oferta.area, 1,
);

/** Carreras que se pueden cursar a distancia, virtual o semipresencial. */
export const FILAS_DISTANCIA = FILAS.filter((f) => MODALIDADES_DISTANCIA.has(f.oferta.modalidad));

/** Página de carrera a la que lleva el nombre de una oferta (o null si no tiene página propia). */
const RUTA_POR_CLAVE = new Map(CARRERAS_SEO.map((p) => [claveCarrera(p.filas[0]), RUTAS_ESTUDIAR.carrera(p.slug)]));
export const rutaCarrera = (carrera: string): string | null => RUTA_POR_CLAVE.get(normalizar(carrera).replace(/\s+/g, ' ').trim()) ?? null;

/** Datos de resumen de un grupo de carreras para textos y preguntas frecuentes. */
export function resumenDe(filas: Fila[]) {
  const grupos = agruparPorInstitucion(filas);
  return {
    carreras: filas.length,
    instituciones: grupos.length,
    grupos,
    ciudades: masFrecuentes(filas.map((f) => f.oferta.distrito.trim())),
    departamentos: masFrecuentes(filas.map((f) => nombreDepartamento(f.oferta.departamento))),
    modalidades: masFrecuentes(filas.map((f) => f.oferta.modalidad)),
    niveles: masFrecuentes(filas.map((f) => f.oferta.nivel)),
    nombresCarrera: masFrecuentes(filas.map((f) => conTildes(f.oferta.carrera.trim()))),
    distancia: filas.filter((f) => MODALIDADES_DISTANCIA.has(f.oferta.modalidad)).length,
  };
}

export const NOMBRE_NIVEL_CORTO: Record<string, string> = {
  Grado: 'carrera universitaria', 'Tecnico superior': 'tecnicatura superior', 'Formacion docente': 'profesorado',
};
