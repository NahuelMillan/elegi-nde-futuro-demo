// Carrusel de carreras destacadas: flechas, puntos y avance automático.

const SEPARACION_DIAPOS_PX = 24;
const AJUSTE_BORDE_PX = 4;
const RETARDO_SCROLL_MS = 60;
const INTERVALO_AUTOAVANCE_MS = 5000;

// El punto se ve chico, pero la zona para tocar (after) mide 26 px.
const CLASE_PUNTO = 'relative h-2.5 rounded-full transition-all duration-300 after:absolute after:-inset-2';
const CLASE_PUNTO_ACTIVO = 'w-8 bg-rojo';
const CLASE_PUNTO_INACTIVO = 'w-2.5 bg-marino/20 hover:bg-marino/40';

const prefiereMenosMovimiento = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Índice circular: -1 pasa al último y n vuelve al primero. */
const circular = (indice: number, total: number): number => ((indice % total) + total) % total;

export function iniciarCarrusel(raiz: HTMLElement): void {
  const pista = raiz.querySelector<HTMLElement>('[data-pista]');
  const puntos = raiz.querySelector<HTMLElement>('[data-puntos]');
  const botonAnterior = raiz.querySelector<HTMLButtonElement>('[data-ant]');
  const botonSiguiente = raiz.querySelector<HTMLButtonElement>('[data-sig]');
  if (!pista || !puntos || !botonAnterior || !botonSiguiente) return;

  const diapos = [...pista.children] as HTMLElement[];
  if (diapos.length === 0) return;

  const anchoDiapo = (): number => diapos[0].getBoundingClientRect().width;
  const diaposPorVista = (): number => Math.max(1, Math.round(pista.clientWidth / anchoDiapo()));
  const totalPaginas = (): number => Math.max(1, diapos.length - diaposPorVista() + 1);
  const paginaActual = (): number => Math.round(pista.scrollLeft / (anchoDiapo() + SEPARACION_DIAPOS_PX));

  function irA(pagina: number): void {
    const destino = diapos[circular(pagina, totalPaginas())];
    pista!.scrollTo({ left: destino.offsetLeft - pista!.offsetLeft - AJUSTE_BORDE_PX });
  }

  function crearPuntos(total: number): void {
    puntos!.innerHTML = Array.from(
      { length: total },
      (_, i) => `<button type="button" aria-label="Ir a la carrera ${i + 1}" data-p="${i}" class="${CLASE_PUNTO}"></button>`,
    ).join('');
  }

  function pintarPuntos(): void {
    const total = totalPaginas();
    const activa = Math.min(paginaActual(), total - 1);
    if (puntos!.childElementCount !== total) crearPuntos(total);
    [...puntos!.children].forEach((punto, i) => {
      punto.className = `${CLASE_PUNTO} ${i === activa ? CLASE_PUNTO_ACTIVO : CLASE_PUNTO_INACTIVO}`;
    });
  }

  botonAnterior.addEventListener('click', () => irA(paginaActual() - 1));
  botonSiguiente.addEventListener('click', () => irA(paginaActual() + 1));
  puntos.addEventListener('click', (evento) => {
    const punto = (evento.target as HTMLElement).closest<HTMLElement>('[data-p]');
    if (punto) irA(Number(punto.dataset.p));
  });

  let esperaScroll: number | undefined;
  pista.addEventListener('scroll', () => {
    clearTimeout(esperaScroll);
    esperaScroll = window.setTimeout(pintarPuntos, RETARDO_SCROLL_MS);
  }, { passive: true });
  let esperaResize: number | undefined;
  window.addEventListener('resize', () => { clearTimeout(esperaResize); esperaResize = window.setTimeout(pintarPuntos, 120); }, { passive: true });

  // Avance automático: se detiene mientras la persona interactúa con el carrusel.
  let autoavance: number | undefined;
  let enPantalla = true;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => { enPantalla = e.isIntersecting; }).observe(raiz);
  }
  const detener = (): void => clearInterval(autoavance);
  const arrancar = (): void => {
    if (prefiereMenosMovimiento()) return;
    detener();
    autoavance = window.setInterval(() => {
      // Solo avanza si el carrusel está en pantalla y la pestaña está abierta: no gasta trabajo de más.
      if (enPantalla && !document.hidden) irA(paginaActual() + 1);
    }, INTERVALO_AUTOAVANCE_MS);
  };

  raiz.addEventListener('mouseenter', detener);
  raiz.addEventListener('mouseleave', arrancar);
  raiz.addEventListener('touchstart', detener, { passive: true });
  raiz.addEventListener('focusin', detener);

  pintarPuntos();
  arrancar();
}
