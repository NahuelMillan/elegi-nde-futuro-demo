// Semáforo: Habilitada (verde) / No habilitada (rojo). Es la única definición de las etiquetas;
// la usan el buscador, las fichas, el test, el carrusel y la sección del inicio.
// Todas las ofertas activas de la base vienen del registro oficial de ofertas habilitadas (CONES y/o ANEAES),
// así que toda carrera que mostramos está habilitada y sale en verde. «No habilitada» es para lo que no figura en el registro.
export const HABILITACION = {
  habilitada: {
    texto: 'Habilitada',
    clase: 'verde',
    punto: 'bg-sema-verde',
    ayuda: 'Habilitada por el CONES y/o la ANEAES: figura en el registro oficial de carreras de educación superior de Paraguay.',
  },
  noHabilitada: {
    texto: 'No habilitada',
    clase: 'rojo',
    punto: 'bg-sema-rojo',
    ayuda: 'No está habilitada por el CONES ni por la ANEAES: su título podría no tener validez. Antes de inscribirte, pedile a la institución la resolución de habilitación.',
  },
} as const;

/** Etiqueta del semáforo para una oferta. Las ofertas activas del catálogo están habilitadas. */
export const habilitacionDe = (activa = true) => (activa ? HABILITACION.habilitada : HABILITACION.noHabilitada);

/** Texto de ayuda del semáforo. Solo habla de habilitación (el parámetro queda por compatibilidad y no se usa). */
export const ayudaHabilitada = (_acreditadaPor?: string | null): string => HABILITACION.habilitada.ayuda;
