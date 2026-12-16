// Datos estructurados (schema.org, JSON-LD) para buscadores y asistentes de IA (Google, Bing/Copilot,
// ChatGPT, Perplexity, Gemini). Dicen en un formato que las máquinas entienden quiénes somos,
// qué instituciones y carreras hay, de dónde salen los datos y de qué fecha son.
import { FECHA_DATOS, FUENTE_OFICIAL, type Institucion, type Oferta } from './catalogo';
import { RUTAS } from './carreras';
import type { Noticia } from './contenido';
import { conTildes } from './textos';

export const NOMBRE_SITIO = 'Elige Tu Futuro Paraguay';
const IMAGEN = '/marca/og-imagen.jpg';
const LOGO = '/marca/logo-etf-py.svg';

type Nodo = Record<string, unknown>;
const url = (ruta: string, sitio: URL) => new URL(ruta, sitio).href;
const idOrganizacion = (sitio: URL) => `${url('/', sitio)}#organizacion`;

/** Quiénes somos y cómo buscar dentro del sitio (va en el inicio). */
export const organizacionYSitio = (sitio: URL): Nodo[] => [
  {
    '@type': 'Organization',
    '@id': idOrganizacion(sitio),
    name: NOMBRE_SITIO,
    alternateName: ['Elige tu futuro Paraguay', 'EligeTuFuturo Paraguay', 'Elegí tu futuro Paraguay', 'Elegí Nde Futuro'],
    url: url('/', sitio),
    logo: url(LOGO, sitio),
    image: url(IMAGEN, sitio),
    description: 'Plataforma gratuita de orientación vocacional para Paraguay: test vocacional, buscador de carreras habilitadas y catálogo de universidades e institutos.',
    areaServed: { '@type': 'Country', name: 'Paraguay' },
    knowsLanguage: 'es-PY',
  },
  {
    '@type': 'WebSite',
    '@id': `${url('/', sitio)}#sitio`,
    name: NOMBRE_SITIO,
    url: url('/', sitio),
    inLanguage: 'es-PY',
    publisher: { '@id': idOrganizacion(sitio) },
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: `${url(RUTAS.buscador, sitio)}?q={search_term_string}` },
      'query-input': 'required name=search_term_string',
    },
  },
];

/** Migas de pan: Inicio › Sección › Página. */
export const migas = (sitio: URL, pasos: { nombre: string; ruta: string }[]): Nodo => ({
  '@type': 'BreadcrumbList',
  itemListElement: [{ nombre: 'Inicio', ruta: '/' }, ...pasos].map((p, i) => ({
    '@type': 'ListItem', position: i + 1, name: p.nombre, item: url(p.ruta, sitio),
  })),
});

/** Preguntas frecuentes: las IA suelen citar estas respuestas tal cual. */
export const preguntasFrecuentes = (preguntas: { pregunta: string; respuesta: string }[]): Nodo => ({
  '@type': 'FAQPage',
  mainEntity: preguntas.map((p) => ({
    '@type': 'Question', name: p.pregunta, acceptedAnswer: { '@type': 'Answer', text: p.respuesta },
  })),
});

/** Ficha de una institución con sus carreras activas. */
export const institucion = (
  sitio: URL, ruta: string, i: Institucion, ofertas: Oferta[], sitioOficial: string | null, logo: string | null, departamentos: string[],
): Nodo[] => {
  const id = `${url(ruta, sitio)}#institucion`;
  return [
    {
      '@type': /universidad/i.test(i.tipo) ? 'CollegeOrUniversity' : 'EducationalOrganization',
      '@id': id,
      name: i.nombre,
      url: url(ruta, sitio),
      ...(sitioOficial ? { sameAs: [sitioOficial] } : {}),
      ...(logo ? { logo: url(logo, sitio) } : {}),
      description: `${i.tipo}${i.gestion ? ` de gestión ${({ Privado: 'privada', Oficial: 'oficial' } as Record<string, string>)[i.gestion] ?? i.gestion.toLowerCase()}` : ''} con ${ofertas.length} carreras activas habilitadas en Paraguay.`,
      address: { '@type': 'PostalAddress', addressCountry: 'PY', ...(departamentos[0] ? { addressRegion: departamentos[0] } : {}) },
      areaServed: departamentos.map((d) => ({ '@type': 'AdministrativeArea', name: d })),
    },
    {
      '@type': 'ItemList',
      name: `Carreras de ${i.nombre}`,
      numberOfItems: ofertas.length,
      itemListElement: ofertas.slice(0, 200).map((o, n) => ({
        '@type': 'ListItem',
        position: n + 1,
        item: {
          '@type': 'EducationalOccupationalProgram',
          name: conTildes(o.carrera),
          ...(o.titulo ? { educationalCredentialAwarded: conTildes(o.titulo) } : {}),
          programType: o.nivel,
          ...(o.modalidad ? { educationalProgramMode: o.modalidad } : {}),
          ...(o.distrito ? { location: o.distrito } : {}),
          provider: { '@id': id },
        },
      })),
    },
  ];
};

/** Noticia o consejo. */
export const articulo = (sitio: URL, ruta: string, n: Noticia): Nodo => ({
  '@type': 'Article',
  headline: n.titulo,
  description: n.bajada,
  datePublished: n.publicado_en,
  dateModified: n.publicado_en,
  inLanguage: 'es-PY',
  image: url(IMAGEN, sitio),
  author: { '@type': 'Organization', name: n.autor || NOMBRE_SITIO },
  publisher: { '@id': idOrganizacion(sitio) },
  mainEntityOfPage: url(ruta, sitio),
});

/** El catálogo como conjunto de datos: dice de dónde salen los datos y de qué fecha son. */
export const catalogo = (sitio: URL, ofertasActivas: number, instituciones: number): Nodo => ({
  '@type': 'Dataset',
  name: 'Carreras de educación superior habilitadas en Paraguay',
  description: `${ofertasActivas} carreras activas de ${instituciones} universidades e institutos de Paraguay, con nivel, modalidad, departamento y ciudad. Todas habilitadas por el CONES y/o la ANEAES.`,
  url: url(RUTAS.buscador, sitio),
  inLanguage: 'es-PY',
  isBasedOn: FUENTE_OFICIAL,
  dateModified: FECHA_DATOS,
  spatialCoverage: { '@type': 'Place', name: 'Paraguay' },
  creator: { '@id': idOrganizacion(sitio) },
  keywords: ['carreras', 'universidades', 'institutos', 'educación superior', 'Paraguay', 'CONES', 'ANEAES'],
});
