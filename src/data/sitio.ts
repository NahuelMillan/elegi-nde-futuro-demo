// Navegación y pie de página del sitio (diseño Figma "Carreras"). Un enlace sin `href` se muestra como texto (aún sin página).
import { RUTAS } from './carreras';
import { RUTA_INSTITUCIONES } from './catalogo';

export interface EnlaceSitio {
  texto: string;
  href?: string;
}

/** Menú principal (Figma: cuatro grupos con flecha desplegable). `activa` marca el grupo de la página actual. */
export const MENU: { titulo: string; activa: string[]; enlaces: Required<EnlaceSitio>[] }[] = [
  {
    titulo: 'Orientación vocacional',
    activa: ['test'],
    enlaces: [
      { texto: 'Test vocacional', href: RUTAS.test },
      { texto: 'Semáforo regulatorio', href: '/#semaforo' },
    ],
  },
  {
    titulo: 'Carreras e instituciones',
    activa: ['buscador', 'instituciones'],
    enlaces: [
      { texto: 'Buscador de carreras', href: RUTAS.buscador },
      { texto: 'Universidades e institutos', href: RUTA_INSTITUCIONES },
      { texto: 'Carreras destacadas', href: '/#destacadas' },
    ],
  },
  {
    titulo: 'Admisión y becas',
    activa: [],
    enlaces: [{ texto: 'Arancel Cero y becas', href: '/#arancel-cero' }],
  },
  {
    titulo: 'Comunidad y futuro',
    activa: [],
    enlaces: [
      { texto: 'Herramientas', href: '/#herramientas' },
      { texto: 'Preguntas frecuentes', href: '/#preguntas' },
    ],
  },
];

export const LEMA_PIE = 'La plataforma gratuita que te ayuda a elegir tu carrera ideal.';

export const COLUMNAS_PIE: { titulo: string; enlaces: EnlaceSitio[] }[] = [
  {
    titulo: 'Herramientas',
    enlaces: [
      { texto: 'Test vocacional', href: RUTAS.test },
      { texto: 'Buscador de carreras', href: RUTAS.buscador },
      { texto: 'Semáforo regulatorio', href: '/#semaforo' },
      { texto: 'Mercado laboral' },
    ],
  },
  {
    titulo: 'Información',
    enlaces: [
      { texto: 'Términos y condiciones' },
      { texto: 'Arancel Cero y becas', href: '/#arancel-cero' },
      { texto: 'Calendario de ingreso' },
      { texto: 'Instituciones', href: RUTA_INSTITUCIONES },
      { texto: 'Eventos y charlas' },
    ],
  },
];

/** Contacto: ícono (trazo fucsia) + texto. El sitio web es el que figura en las piezas del kit. */
export const CONTACTO: { icono: 'personas' | 'web'; texto: string; href?: string }[] = [
  { icono: 'personas', texto: 'Contactanos' },
  { icono: 'web', texto: 'eligetufuturoparaguay.py' },
];
