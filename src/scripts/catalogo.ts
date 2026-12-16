// Filtros del catálogo real: lista de instituciones y lista de carreras de cada institución.
// Las tarjetas vienen renderizadas desde Astro con atributos data-*; aquí solo se muestran u ocultan.

const normalizar = (texto: string): string => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const valor = (raiz: ParentNode, filtro: string): string =>
  raiz.querySelector<HTMLInputElement | HTMLSelectElement>(`[data-filtro="${filtro}"]`)?.value ?? '';

const marcado = (raiz: ParentNode, filtro: string): boolean =>
  raiz.querySelector<HTMLInputElement>(`[data-filtro="${filtro}"]`)?.checked ?? false;

/**
 * Listas largas (521 instituciones, hasta 533 carreras en una ficha): se muestran de a tandas.
 * Un botón «Ver más» agrega la siguiente tanda y también se carga sola al acercarse al final.
 */
function crearTandas(despuesDe: Element, texto: string, porTanda: number, alPedirMas: () => void) {
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.hidden = true;
  boton.className = 'mx-auto mt-8 block rounded-xl bg-azul px-6 py-3 text-xs font-extrabold uppercase tracking-widest text-white hover:bg-marino';
  despuesDe.after(boton);
  let limite = porTanda;
  boton.addEventListener('click', () => { limite += porTanda; alPedirMas(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((e) => { if (e[0].isIntersecting && !boton.hidden) { limite += porTanda; alPedirMas(); } }, { rootMargin: '400px 0px' }).observe(boton);
  }
  return {
    reiniciar: () => { limite = porTanda; },
    /** Muestra los primeros `limite` elementos que coinciden y actualiza el botón. */
    mostrar: (coinciden: HTMLElement[], todos: HTMLElement[]) => {
      const visibles = new Set(coinciden.slice(0, limite));
      todos.forEach((el) => { el.hidden = !visibles.has(el); });
      const quedan = coinciden.length - visibles.size;
      boton.hidden = quedan <= 0;
      boton.textContent = `Ver más ${texto} (${quedan.toLocaleString('es-PY')})`;
    },
  };
}

function escucharFiltros(raiz: HTMLElement, aplicar: () => void): void {
  raiz.querySelectorAll('[data-filtro]').forEach((control) => {
    control.addEventListener('input', aplicar);
    control.addEventListener('change', aplicar);
  });
  aplicar();
}

/** Página /instituciones/: texto, tipo, gestión, departamento y "solo con carreras acreditadas". */
export function iniciarCatalogoInstituciones(raiz: HTMLElement): void {
  const tarjetas = [...raiz.querySelectorAll<HTMLElement>('[data-institucion]')];
  const contador = raiz.querySelector<HTMLElement>('[data-contador]');
  const vacio = raiz.querySelector<HTMLElement>('[data-vacio]');

  let aplicar = () => {};
  const tandas = crearTandas(tarjetas[0]?.parentElement ?? raiz, 'instituciones', 24, () => aplicar());
  aplicar = () => {
    const texto = normalizar(valor(raiz, 'q').trim());
    const tipo = valor(raiz, 'tipo');
    const gestion = valor(raiz, 'gestion');
    const departamento = valor(raiz, 'departamento');
    const soloAcreditadas = marcado(raiz, 'acreditadas');

    const coinciden = tarjetas.filter((tarjeta) => {
      const d = tarjeta.dataset;
      return (
        (!texto || (d.texto ?? '').includes(texto)) &&
        (!tipo || d.tipo === tipo) &&
        (!gestion || d.gestion === gestion) &&
        (!departamento || (d.departamentos ?? '').split('|').includes(departamento)) &&
        (!soloAcreditadas || d.acreditadas === 'si')
      );
    });
    tandas.mostrar(coinciden, tarjetas);
    const visibles = coinciden.length;
    if (contador) contador.textContent = `${visibles.toLocaleString('es-PY')} ${visibles === 1 ? 'institución' : 'instituciones'}`;
    if (vacio) vacio.hidden = visibles > 0;
  };
  escucharFiltros(raiz, () => { tandas.reiniciar(); aplicar(); });
}

/** Ficha de una institución: texto y nivel; oculta los grupos de nivel que quedan vacíos. */
export function iniciarOfertasInstitucion(raiz: HTMLElement): void {
  const grupos = [...raiz.querySelectorAll<HTMLElement>('[data-nivel]')];
  const contador = raiz.querySelector<HTMLElement>('[data-contador]');

  const ofertas = [...raiz.querySelectorAll<HTMLElement>('[data-oferta]')];
  let aplicar = () => {};
  const tandas = crearTandas(grupos.at(-1) ?? raiz, 'carreras', 30, () => aplicar());
  aplicar = () => {
    const texto = normalizar(valor(raiz, 'q').trim());
    const nivel = valor(raiz, 'nivel');
    const coinciden = ofertas.filter((oferta) => {
      const grupo = oferta.closest<HTMLElement>('[data-nivel]');
      return (!nivel || grupo?.dataset.nivel === nivel) && (!texto || (oferta.dataset.texto ?? '').includes(texto));
    });
    tandas.mostrar(coinciden, ofertas);
    // Un nivel se ve solo si tiene alguna carrera a la vista
    grupos.forEach((grupo) => { grupo.hidden = !grupo.querySelector('[data-oferta]:not([hidden])'); });
    const visibles = coinciden.length;
    if (contador) contador.textContent = `${visibles.toLocaleString('es-PY')} ${visibles === 1 ? 'carrera' : 'carreras'}`;
  };
  escucharFiltros(raiz, () => { tandas.reiniciar(); aplicar(); });
}
