// Filtros del catálogo real: lista de instituciones y lista de carreras de cada institución.
// Las tarjetas vienen renderizadas desde Astro con atributos data-*; aquí solo se muestran u ocultan.

const normalizar = (texto: string): string => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const valor = (raiz: ParentNode, filtro: string): string =>
  raiz.querySelector<HTMLInputElement | HTMLSelectElement>(`[data-filtro="${filtro}"]`)?.value ?? '';

const marcado = (raiz: ParentNode, filtro: string): boolean =>
  raiz.querySelector<HTMLInputElement>(`[data-filtro="${filtro}"]`)?.checked ?? false;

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

  escucharFiltros(raiz, () => {
    const texto = normalizar(valor(raiz, 'q').trim());
    const tipo = valor(raiz, 'tipo');
    const gestion = valor(raiz, 'gestion');
    const departamento = valor(raiz, 'departamento');
    const soloAcreditadas = marcado(raiz, 'acreditadas');

    let visibles = 0;
    tarjetas.forEach((tarjeta) => {
      const d = tarjeta.dataset;
      const coincide =
        (!texto || (d.texto ?? '').includes(texto)) &&
        (!tipo || d.tipo === tipo) &&
        (!gestion || d.gestion === gestion) &&
        (!departamento || (d.departamentos ?? '').split('|').includes(departamento)) &&
        (!soloAcreditadas || d.acreditadas === 'si');
      tarjeta.hidden = !coincide;
      if (coincide) visibles += 1;
    });
    if (contador) contador.textContent = `${visibles.toLocaleString('es-PY')} ${visibles === 1 ? 'institución' : 'instituciones'}`;
    if (vacio) vacio.hidden = visibles > 0;
  });
}

/** Ficha de una institución: texto y nivel; oculta los grupos de nivel que quedan vacíos. */
export function iniciarOfertasInstitucion(raiz: HTMLElement): void {
  const grupos = [...raiz.querySelectorAll<HTMLElement>('[data-nivel]')];
  const contador = raiz.querySelector<HTMLElement>('[data-contador]');

  escucharFiltros(raiz, () => {
    const texto = normalizar(valor(raiz, 'q').trim());
    const nivel = valor(raiz, 'nivel');
    let visibles = 0;

    grupos.forEach((grupo) => {
      let enGrupo = 0;
      grupo.querySelectorAll<HTMLElement>('[data-oferta]').forEach((oferta) => {
        const coincide = (!nivel || grupo.dataset.nivel === nivel) && (!texto || (oferta.dataset.texto ?? '').includes(texto));
        oferta.hidden = !coincide;
        if (coincide) enGrupo += 1;
      });
      grupo.hidden = enGrupo === 0;
      visibles += enGrupo;
    });
    if (contador) contador.textContent = `${visibles.toLocaleString('es-PY')} ${visibles === 1 ? 'carrera' : 'carreras'}`;
  });
}
