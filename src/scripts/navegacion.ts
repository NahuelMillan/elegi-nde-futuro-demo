// Comportamiento común a todas las páginas: cabecera compacta al bajar, menú de celular
// (se cierra con Escape, al tocar fuera o al elegir un enlace) y botón «volver arriba».
export function iniciarNavegacion(): void {
  const cabecera = document.querySelector<HTMLElement>('[data-cabecera]');
  const arriba = document.querySelector<HTMLAnchorElement>('[data-volver-arriba]');
  const menu = document.querySelector<HTMLDetailsElement>('[data-menu-movil]');

  // Un solo listener pasivo y como mucho un cambio por cuadro.
  let pendiente = false;
  const alDesplazar = () => {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      cabecera?.classList.toggle('compacta', y > 60);
      if (arriba) arriba.hidden = y < 900;
      pendiente = false;
    });
  };
  window.addEventListener('scroll', alDesplazar, { passive: true });
  alDesplazar();

  arriba?.addEventListener('click', (evento) => {
    evento.preventDefault();
    const suave = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: suave ? 'smooth' : 'auto' });
    document.getElementById('contenido')?.focus({ preventScroll: true });
  });

  if (menu) {
    const cerrar = () => { menu.open = false; };
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menu.open) { cerrar(); menu.querySelector('summary')?.focus(); }
    });
    document.addEventListener('click', (e) => { if (menu.open && !menu.contains(e.target as Node)) cerrar(); });
    menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', cerrar));
    menu.addEventListener('toggle', () => menu.querySelector('summary')?.setAttribute('aria-expanded', String(menu.open)));
  }

  // Menú de escritorio: Escape cierra el desplegable que tiene el foco.
  document.querySelectorAll<HTMLElement>('.menu-grupo').forEach((grupo) => {
    grupo.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') (grupo.querySelector('.menu-boton') as HTMLElement | null)?.blur();
    });
  });

  revelarSecciones();
}

/** Las secciones que arrancan fuera de pantalla aparecen con un fundido al llegar a ellas. */
function revelarSecciones(): void {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const alto = window.innerHeight;
  const secciones = [...document.querySelectorAll<HTMLElement>('main section')]
    .filter((s) => !s.parentElement?.closest('section') && s.getBoundingClientRect().top > alto);
  if (!secciones.length) return;
  const observador = new IntersectionObserver((entradas) => {
    entradas.filter((e) => e.isIntersecting).forEach((e) => {
      e.target.classList.add('visible');
      observador.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  secciones.forEach((s) => { s.classList.add('revelar'); observador.observe(s); });
}
