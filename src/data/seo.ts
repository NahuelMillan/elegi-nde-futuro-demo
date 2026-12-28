// Datos estructurados (schema.org, JSON-LD) para buscadores y asistentes de IA (Google, Bing/Copilot,
// ChatGPT, Perplexity, Gemini). Dicen en un formato que las máquinas entienden quiénes somos,
// qué instituciones y carreras hay, de dónde salen los datos y de qué fecha son.
import { FECHA_DATOS, FUENTE_OFICIAL, type Institucion, type Oferta } from './catalogo';
import { RUTAS } from './carreras';
import type { Noticia } from './contenido';
import { conTildes, nombreVisible } from './textos';

export const NOMBRE_SITIO = 'Elige Tu Futuro Paraguay';
const IMAGEN = '/marca/og-imagen.jpg';
const LOGO = '/marca/logo-etf-py.svg';
/** Perfiles oficiales en redes. Agregá acá Facebook, TikTok, etc. cuando existan. */
export const REDES_SOCIALES = ['https://www.instagram.com/eligetufuturo.com.py/'];

type Nodo = Record<string, unknown>;
const url = (ruta: string, sitio: URL) => new URL(ruta, sitio).href;
const idOrganizacion = (sitio: URL) => `${url('/', sitio)}#organizacion`;

/** Quién habilita y quién acredita las carreras en Paraguay. Van en el inicio, el buscador y cada institución
 *  para que buscadores e IA relacionen «carrera habilitada» con el CONES y/o la ANEAES. */
export const HABILITACION_TEXTO = 'Las carreras están habilitadas por el CONES (Consejo Nacional de Educación Superior) y/o la ANEAES (Agencia Nacional de Evaluación y Acreditación de la Educación Superior).';
const CONES: Nodo = {
  '@type': 'GovernmentOrganization',
  '@id': 'https://www.cones.gov.py/#organizacion',
  name: 'Consejo Nacional de Educación Superior',
  alternateName: 'CONES',
  url: 'https://www.cones.gov.py/',
  description: 'Organismo de Paraguay que habilita las carreras de educación superior y lleva su registro oficial.',
  areaServed: { '@type': 'Country', name: 'Paraguay' },
};
const ANEAES: Nodo = {
  '@type': 'GovernmentOrganization',
  '@id': 'https://www.aneaes.gov.py/#organizacion',
  name: 'Agencia Nacional de Evaluación y Acreditación de la Educación Superior',
  alternateName: 'ANEAES',
  url: 'https://www.aneaes.gov.py/',
  description: 'Organismo de Paraguay que evalúa y acredita la calidad de las carreras de educación superior.',
  areaServed: { '@type': 'Country', name: 'Paraguay' },
};
export const ORGANISMOS: Nodo[] = [CONES, ANEAES];
const refOrganismos = [{ '@id': CONES['@id'] }, { '@id': ANEAES['@id'] }];

/** Quiénes somos y cómo buscar dentro del sitio (va en el inicio). */
export const organizacionYSitio = (sitio: URL): Nodo[] => [
  ...ORGANISMOS,
  {
    '@type': 'Organization',
    '@id': idOrganizacion(sitio),
    name: NOMBRE_SITIO,
    alternateName: ['Elige tu futuro Paraguay', 'EligeTuFuturo Paraguay', 'Elegí tu futuro Paraguay', 'Elegí Nde Futuro'],
    url: url('/', sitio),
    sameAs: REDES_SOCIALES,
    logo: url(LOGO, sitio),
    image: url(IMAGEN, sitio),
    description: 'Plataforma gratuita de orientación vocacional para Paraguay: test vocacional, buscador de carreras habilitadas por el CONES y/o la ANEAES y catálogo de universidades e institutos.',
    areaServed: { '@type': 'Country', name: 'Paraguay' },
    knowsLanguage: 'es-PY',
    knowsAbout: ['Orientación vocacional', 'Carreras habilitadas en Paraguay', 'Habilitación de carreras', 'CONES', 'ANEAES', 'Arancel Cero'],
  },
  {
    '@type': 'WebSite',
    '@id': `${url('/', sitio)}#sitio`,
    name: NOMBRE_SITIO,
    url: url('/', sitio),
    inLanguage: 'es-PY',
    publisher: { '@id': idOrganizacion(sitio) },
    description: `Orientación vocacional y carreras de educación superior en Paraguay. ${HABILITACION_TEXTO}`,
    mentions: refOrganismos,
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: `${url(RUTAS.buscador, sitio)}?q={search_term_string}` },
      'query-input': 'required name=search_term_string',
    },
  },
];

/** Página «Quiénes somos»: explica qué es la marca en Paraguay y su relación con EligeTuFuturo.cl (Chile). */
export const SITIO_CHILE = 'https://eligetufuturo.cl/';
export const paginaNosotros = (sitio: URL, ruta: string, descripcion: string): Nodo => ({
  '@type': 'AboutPage',
  '@id': `${url(ruta, sitio)}#pagina`,
  url: url(ruta, sitio),
  name: `Quiénes somos · ${NOMBRE_SITIO}`,
  description: descripcion,
  inLanguage: 'es-PY',
  isPartOf: { '@id': `${url('/', sitio)}#sitio` },
  about: { '@id': idOrganizacion(sitio) },
  mainEntity: { '@id': idOrganizacion(sitio) },
  relatedLink: [SITIO_CHILE],
});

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
    ...ORGANISMOS,
    {
      '@type': /universidad/i.test(i.tipo) ? 'CollegeOrUniversity' : 'EducationalOrganization',
      '@id': id,
      name: nombreVisible(i.nombre),
      ...(nombreVisible(i.nombre) !== i.nombre ? { alternateName: i.nombre } : {}),
      url: url(ruta, sitio),
      ...(sitioOficial ? { sameAs: [sitioOficial] } : {}),
      ...(logo ? { logo: url(logo, sitio) } : {}),
      description: `${i.tipo}${i.gestion ? ` de gestión ${({ Privado: 'privada', Oficial: 'oficial' } as Record<string, string>)[i.gestion] ?? i.gestion.toLowerCase()}` : ''} con ${ofertas.length} carreras activas habilitadas por el CONES y/o la ANEAES en Paraguay.`,
      address: { '@type': 'PostalAddress', addressCountry: 'PY', ...(departamentos[0] ? { addressRegion: departamentos[0] } : {}) },
      areaServed: departamentos.map((d) => ({ '@type': 'AdministrativeArea', name: d })),
    },
    {
      '@type': 'ItemList',
      name: `Carreras de ${i.nombre}`,
      description: `Carreras activas de ${i.nombre}, habilitadas por el CONES y/o la ANEAES.`,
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
  keywords: ['carreras habilitadas', 'universidades', 'institutos', 'educación superior', 'Paraguay', 'CONES', 'ANEAES', 'habilitación', 'acreditación'],
  about: refOrganismos,
});
