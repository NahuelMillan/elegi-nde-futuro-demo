// Catálogo real de instituciones y carreras de Paraguay, generado por etl/catalogo_a_json.py a partir de
// etl/catalogo_paraguay.xlsx.
import listaInstituciones from './catalogo/instituciones.json';
import ofertasPorInstitucion from './catalogo/ofertas.json';
import logosPorInstitucion from './catalogo/logos.json';
import sitiosWeb from '../../etl/logos/sitios.json';

export interface Institucion {
  id: number;
  slug: string;
  nombre: string;
  tipo: string;
  gestion: string;
  sedes: number;
  departamentos: string[];
  activas: number;
  grado: number;
  tecnico: number;
  docente: number;
  posgrado: number;
  acreditadas: number;
}

export interface Oferta {
  carrera: string;
  titulo: string;
  nivel: string;
  modalidad: string;
  departamento: string;
  distrito: string;
  area: string;
  /** '' si no está acreditada; si no, la agencia: ANEAES, ARCU-SUR o ambas */
  acreditada: string;
  /** verde = acreditada; amarillo = en proceso de evaluación en la ANEAES; naranja = sin acreditación */
  semaforo: ColorSemaforo;
}

export type ColorSemaforo = 'verde' | 'amarillo' | 'naranja';

export const INSTITUCIONES = listaInstituciones as Institucion[];

export const ofertasDe = (institucion: Institucion): Oferta[] =>
  (ofertasPorInstitucion as Record<string, Oferta[]>)[String(institucion.id)] ?? [];

/**
 * Cifras que se muestran de una institución. Salen de las ofertas sin duplicados (ofertas.json), no de los
 * totales crudos del registro (`activas`, `acreditadas`), que cuentan dos veces la misma carrera cuando el
 * registro la repite. Así el inicio, el listado y la ficha muestran siempre el mismo número.
 */
export const cifrasDe = (institucion: Institucion) => {
  const ofertas = ofertasDe(institucion);
  return { carreras: ofertas.length, acreditadas: ofertas.filter((o) => o.semaforo === 'verde').length };
};

/** Logo de la institución (public/marca/logos). `oscuro`: el logo es blanco y va sobre fondo marino. */
export interface Logo { src: string; oscuro?: boolean }
export const logoDe = (slug: string): Logo | null => (logosPorInstitucion as Record<string, Logo>)[slug] ?? null;

/** Sitio web oficial de la institución (etl/logos/sitios.json), o null si todavía no lo tenemos. */
const SITIOS = new Map((sitiosWeb as { institucion: string; sitio?: string }[]).map((s) => [s.institucion, s.sitio]));
export const sitioDe = (institucion: Institucion): string | null => SITIOS.get(institucion.nombre) ?? null;

/** ANEAES: organismo que acredita las carreras. Para confirmar el estado vigente de una acreditación. */
export const URL_ANEAES = 'https://www.aneaes.gov.py/';

export const RUTA_INSTITUCIONES = '/instituciones/';
export const rutaInstitucion = (slug: string): string => `${RUTA_INSTITUCIONES}${slug}/`;

/** Fuente y fecha de los datos: se muestran en la web y en los datos estructurados (Google y asistentes de IA). */
export const FUENTE_OFICIAL = 'Registro de ofertas de educación superior de Paraguay (MEC / CONES)';
export const FECHA_DATOS = '2026-12-09';
export const FECHA_DATOS_TEXTO = '9 de diciembre de 2026';
export const FUENTE_CATALOGO = `Fuente: ${FUENTE_OFICIAL}, datos al ${FECHA_DATOS_TEXTO}.`;

/**
 * Niveles en el orden en que se muestran, con un nombre que entiende quien sale del colegio:
 * "Grado" del registro oficial es la carrera universitaria (licenciatura, ingeniería, medicina…).
 */
export const NIVELES: { clave: string; nombre: string }[] = [
  { clave: 'Grado', nombre: 'Carrera universitaria' },
  { clave: 'Tecnico superior', nombre: 'Tecnicatura superior' },
  { clave: 'Formacion docente', nombre: 'Profesorado' },
  { clave: 'Posgrado', nombre: 'Posgrado' },
  { clave: 'Capacitacion / formacion continua', nombre: 'Curso de capacitación' },
  { clave: 'Pre-grado (otros)', nombre: 'Otros estudios' },
  { clave: 'No definido', nombre: 'Sin categoría' },
];

/** Corrige nombres que el origen trae sin tilde. */
const DEPARTAMENTO_CORREGIDO: Record<string, string> = { Boqueron: 'Boquerón' };
export const nombreDepartamento = (departamento: string): string => DEPARTAMENTO_CORREGIDO[departamento] ?? departamento;

const unicos = (valores: string[]): string[] => [...new Set(valores.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
export const TIPOS_INSTITUCION = unicos(INSTITUCIONES.map((i) => i.tipo));
export const GESTIONES = unicos(INSTITUCIONES.map((i) => i.gestion));
export const DEPARTAMENTOS_CATALOGO = unicos(INSTITUCIONES.flatMap((i) => i.departamentos.map(nombreDepartamento)));

export const RESUMEN_CATALOGO = {
  instituciones: INSTITUCIONES.length,
  universidades: INSTITUCIONES.filter((i) => i.tipo === 'Universidad').length,
  ofertasActivas: Object.values(ofertasPorInstitucion as Record<string, Oferta[]>).reduce((total, lista) => total + lista.length, 0),
  conAcreditadas: INSTITUCIONES.filter((i) => i.acreditadas > 0).length,
};

/** Texto en minúsculas y sin tildes, para que la búsqueda encuentre "informatica" e "Informática". */
export const normalizar = (texto: string): string =>
  texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const todasLasOfertas = (): { institucion: Institucion; oferta: Oferta }[] =>
  INSTITUCIONES.flatMap((institucion) => ofertasDe(institucion).map((oferta) => ({ institucion, oferta })));

export const nombreNivel = (clave: string): string => NIVELES.find((n) => n.clave === clave)?.nombre ?? clave;
export const MODALIDADES_CATALOGO = unicos(todasLasOfertas().map(({ oferta }) => oferta.modalidad));
export const AREAS_CATALOGO = unicos(todasLasOfertas().map(({ oferta }) => oferta.area));

/** Ruta del JSON que descarga el buscador de carreras (lo genera pages/herramientas/carreras.json.ts). */
export const RUTA_DATOS_BUSCADOR = '/herramientas/carreras.json';

/**
 * Todas las carreras activas en formato compacto para el navegador: los textos que se repiten van una sola vez
 * en listas (`textos`) y cada fila guarda su posición. Así 10 mil carreras pesan ~1 MB en vez de ~3 MB.
 */
export interface DatosBuscador {
  /** Listas de valores repetidos; las filas guardan índices a ellas. */
  niveles: string[];
  modalidades: string[];
  departamentos: string[];
  areas: string[];
  acreditaciones: string[];
  /** [nombre, ruta de la ficha, gestión, logo ('' si no hay), 1 si el logo va sobre fondo oscuro] */
  instituciones: [string, string, string, string, 0 | 1][];
  /** [carrera, título, institución, nivel, modalidad, departamento, distrito, área, acreditación, semáforo] */
  filas: [string, string, number, number, number, number, string, number, number, ColorSemaforo][];
}

export function datosParaBuscador(): DatosBuscador {
  const indices = new Map<string, Map<string, number>>();
  const lista: Record<string, string[]> = { niveles: [], modalidades: [], departamentos: [], areas: [], acreditaciones: [] };
  const indice = (grupo: string, valor: string): number => {
    const mapa = indices.get(grupo) ?? indices.set(grupo, new Map()).get(grupo)!;
    if (!mapa.has(valor)) { mapa.set(valor, lista[grupo].length); lista[grupo].push(valor); }
    return mapa.get(valor)!;
  };
  const posicionInstitucion = new Map(INSTITUCIONES.map((institucion, i) => [institucion.id, i]));
  // Orden: primero grado, técnico y docente (lo que más busca quien sale del colegio), luego alfabético.
  const orden = (o: Oferta) => NIVELES.findIndex((n) => n.clave === o.nivel);
  const filas = todasLasOfertas()
    .sort((a, b) => orden(a.oferta) - orden(b.oferta)
      || a.oferta.carrera.localeCompare(b.oferta.carrera, 'es')
      || a.institucion.nombre.localeCompare(b.institucion.nombre, 'es'))
    .map(({ institucion, oferta }): DatosBuscador['filas'][number] => [
      oferta.carrera,
      oferta.titulo,
      posicionInstitucion.get(institucion.id)!,
      indice('niveles', nombreNivel(oferta.nivel)),
      indice('modalidades', oferta.modalidad),
      indice('departamentos', nombreDepartamento(oferta.departamento)),
      oferta.distrito,
      indice('areas', oferta.area),
      indice('acreditaciones', oferta.acreditada),
      oferta.semaforo ?? (oferta.acreditada ? 'verde' : 'naranja'),
    ]);
  return {
    niveles: lista.niveles,
    modalidades: lista.modalidades,
    departamentos: lista.departamentos,
    areas: lista.areas,
    acreditaciones: lista.acreditaciones,
    instituciones: INSTITUCIONES.map((i) => {
      const logo = logoDe(i.slug);
      return [i.nombre, rutaInstitucion(i.slug), i.gestion, logo?.src ?? '', logo?.oscuro ? 1 : 0];
    }),
    filas,
  };
}

/** Semáforo con datos reales del catálogo, para la sección del inicio. Solo hay datos para verde y naranja. */
export function semaforoCatalogo() {
  const todas = todasLasOfertas();
  const color = (o: Oferta): ColorSemaforo => o.semaforo ?? (o.acreditada ? 'verde' : 'naranja');
  const resumen = (c: ColorSemaforo) => {
    const lista = todas.filter(({ oferta }) => color(oferta) === c);
    const porInstitucion = new Map<Institucion, Set<string>>();
    for (const { institucion, oferta } of lista) {
      if (!porInstitucion.has(institucion)) porInstitucion.set(institucion, new Set());
      porInstitucion.get(institucion)!.add(oferta.carrera);
    }
    return {
      carreras: lista.length,
      instituciones: porInstitucion.size,
      lista: [...porInstitucion]
        .map(([i, carreras]) => ({ nombre: i.nombre, ruta: rutaInstitucion(i.slug), carreras: [...carreras].sort((a, b) => a.localeCompare(b, 'es')) }))
        .sort((a, b) => b.carreras.length - a.carreras.length || a.nombre.localeCompare(b.nombre, 'es')),
    };
  };
  return { verde: resumen('verde'), amarillo: resumen('amarillo'), naranja: resumen('naranja') };
}
