// Navegación y pie de página del sitio. Textos del documento «Elige tu futuro» (Kit Paraguay, Eligetufuturo.py).
import { RUTAS } from './carreras';
import { RUTA_INSTITUCIONES } from './catalogo';
import { RUTAS_CONTENIDO } from './contenido';
import { RUTAS_ESTUDIAR } from './estudiar';

export interface EnlaceSitio {
  texto: string;
  href?: string;
}

/** Páginas que marcan como activo un grupo del menú. */
export type PaginaActiva =
  | 'inicio' | 'test' | 'buscador' | 'instituciones' | 'admision' | 'becas' | 'eventos' | 'mercado' | 'noticias' | 'contacto';

/** Menú principal: cuatro grupos con flecha desplegable. `activa` marca el grupo de la página actual. */
export const MENU: { titulo: string; activa: PaginaActiva[]; enlaces: Required<EnlaceSitio>[] }[] = [
  {
    titulo: 'Orientación vocacional',
    activa: ['test'],
    enlaces: [
      { texto: 'Test vocacional', href: RUTAS.test },
      { texto: 'Descubrí tus intereses', href: `${RUTAS.test}#test` },
    ],
  },
  {
    titulo: 'Carreras e instituciones',
    activa: ['buscador', 'instituciones'],
    enlaces: [
      { texto: 'Qué estudiar en Paraguay', href: RUTAS_ESTUDIAR.guia },
      { texto: 'Buscador de carreras', href: RUTAS.buscador },
      { texto: 'Todas las carreras', href: `${RUTAS.buscador}#buscador` },
      { texto: 'Universidades e institutos', href: RUTA_INSTITUCIONES },
      { texto: 'Carreras a distancia', href: RUTAS_ESTUDIAR.distancia },
    ],
  },
  {
    titulo: 'Admisión y becas',
    activa: ['admision', 'becas'],
    enlaces: [
      { texto: 'Fechas de inscripción', href: RUTAS_CONTENIDO.fechas },
      { texto: 'Requisitos de ingreso', href: RUTAS_CONTENIDO.requisitos },
      { texto: 'Becas y financiamiento', href: RUTAS_CONTENIDO.becas },
    ],
  },
  {
    titulo: 'Comunidad y futuro',
    activa: ['eventos', 'mercado', 'noticias'],
    enlaces: [
      { texto: 'Eventos y charlas', href: RUTAS_CONTENIDO.eventos },
      { texto: 'Mercado laboral', href: RUTAS_CONTENIDO.mercado },
      { texto: 'Noticias y consejos', href: RUTAS_CONTENIDO.noticias },
    ],
  },
];

export const NOMBRE_PIE = 'Elige Tu Futuro Paraguay';
export const LEMA_PIE =
  'Una plataforma gratuita para descubrir carreras, conocer instituciones de educación superior y encontrar nuevas oportunidades académicas en Paraguay.';

export const COLUMNAS_PIE: { titulo: string; enlaces: EnlaceSitio[] }[] = [
  {
    titulo: 'Explorá',
    enlaces: [
      { texto: 'Test vocacional', href: RUTAS.test },
      { texto: 'Qué estudiar en Paraguay', href: RUTAS_ESTUDIAR.guia },
      { texto: 'Carreras', href: RUTAS.buscador },
      { texto: 'Universidades e institutos', href: RUTA_INSTITUCIONES },
      { texto: 'Becas', href: RUTAS_CONTENIDO.becas },
      { texto: 'Admisión', href: RUTAS_CONTENIDO.admision },
      { texto: 'Noticias', href: RUTAS_CONTENIDO.noticias },
    ],
  },
  {
    titulo: 'Información',
    enlaces: [
      { texto: 'Quiénes somos', href: RUTAS_CONTENIDO.nosotros },
      { texto: 'Contacto', href: RUTAS_CONTENIDO.contacto },
      { texto: 'Preguntas frecuentes', href: '/#preguntas' },
      { texto: 'Política de privacidad', href: RUTAS_CONTENIDO.privacidad },
      { texto: 'Términos y condiciones', href: RUTAS_CONTENIDO.terminos },
    ],
  },
];

/** Contacto: ícono (trazo fucsia) + texto. El sitio web es el que figura en las piezas del kit. */
export const CONTACTO: { icono: 'personas' | 'web' | 'instagram'; texto: string; href?: string; externo?: boolean }[] = [
  { icono: 'personas', texto: 'Contactanos', href: RUTAS_CONTENIDO.contacto },
  { icono: 'web', texto: 'eligetufuturo.com.py', href: 'https://eligetufuturo.com.py/' },
  { icono: 'instagram', texto: '@eligetufuturo.com.py', href: 'https://www.instagram.com/eligetufuturo.com.py/', externo: true },
];
