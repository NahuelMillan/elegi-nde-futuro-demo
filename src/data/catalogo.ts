// Catálogo real de instituciones y carreras de Paraguay, generado por etl/catalogo_a_json.py a partir de
// etl/catalogo_paraguay.xlsx. Es independiente de las fichas de demostración de data/carreras.ts.
import listaInstituciones from './catalogo/instituciones.json';
import ofertasPorInstitucion from './catalogo/ofertas.json';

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
}

export const INSTITUCIONES = listaInstituciones as Institucion[];

export const ofertasDe = (institucion: Institucion): Oferta[] =>
  (ofertasPorInstitucion as Record<string, Oferta[]>)[String(institucion.id)] ?? [];

export const RUTA_INSTITUCIONES = '/instituciones/';
export const rutaInstitucion = (slug: string): string => `${RUTA_INSTITUCIONES}${slug}/`;

export const FUENTE_CATALOGO = 'Catálogo de instituciones y ofertas habilitadas de educación superior de Paraguay (ETL del proyecto).';

/** Orden en que se muestran los niveles en la ficha de cada institución, con su nombre para el público. */
export const NIVELES: { clave: string; nombre: string }[] = [
  { clave: 'Grado', nombre: 'Grado universitario' },
  { clave: 'Tecnico superior', nombre: 'Técnico superior' },
  { clave: 'Formacion docente', nombre: 'Formación docente' },
  { clave: 'Posgrado', nombre: 'Posgrado' },
  { clave: 'Capacitacion / formacion continua', nombre: 'Capacitación y formación continua' },
  { clave: 'Pre-grado (otros)', nombre: 'Otros pre-grado' },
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
  /** [nombre, ruta de la ficha, gestión] */
  instituciones: [string, string, string][];
  /** [carrera, título, institución, nivel, modalidad, departamento, distrito, área, acreditación] */
  filas: [string, string, number, number, number, number, string, number, number][];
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
    ]);
  return {
    niveles: lista.niveles,
    modalidades: lista.modalidades,
    departamentos: lista.departamentos,
    areas: lista.areas,
    acreditaciones: lista.acreditaciones,
    instituciones: INSTITUCIONES.map((i) => [i.nombre, rutaInstitucion(i.slug), i.gestion]),
    filas,
  };
}
