// Buscador de carreras sobre el catálogo real (pages/herramientas/carreras.json). No importa data/catalogo.ts
// para no meter el catálogo completo en el JavaScript de la página: lo descarga una vez y filtra en memoria.
import type { ColorSemaforo, DatosBuscador } from '../data/catalogo';
import { conTildes } from '../data/textos';
import { ayudaHabilitada, habilitacionDe } from '../data/acreditacion';

const POR_PAGINA = 24;

const normalizar = (texto: string): string => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const escapar = (texto: string): string =>
  texto.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

interface Carrera {
  carrera: string;
  titulo: string;
  institucion: string;
  ruta: string;
  gestion: string;
  logo: string;
  logoOscuro: boolean;
  nivel: string;
  modalidad: string;
  departamento: string;
  distrito: string;
  area: string;
  acreditada: string;
  semaforo: ColorSemaforo;
  texto: string;
}

function desempacar(d: DatosBuscador): Carrera[] {
  return d.filas.map(([carrera, titulo, inst, nivel, modalidad, departamento, distrito, area, acreditada, semaforo]) => {
    const [institucion, ruta, gestion, logo, oscuro] = d.instituciones[inst];
    return {
      carrera, titulo, institucion, ruta, gestion, logo, logoOscuro: oscuro === 1, distrito,
      nivel: d.niveles[nivel], modalidad: d.modalidades[modalidad], departamento: d.departamentos[departamento],
      area: d.areas[area], acreditada: d.acreditaciones[acreditada], semaforo,
      texto: normalizar(`${carrera} ${titulo} ${institucion} ${distrito}`),
    };
  });
}

/** Semáforo: todas las carreras del buscador están habilitadas (verde). */
function semaforo(c: Carrera): string {
  const h = habilitacionDe();
  const ayuda = ayudaHabilitada(c.semaforo === 'verde' ? c.acreditada : null);
  return `<span class="semaforo ${h.clase}" title="${escapar(ayuda)}">${h.texto}</span>`;
}

function tarjeta(c: Carrera): string {
  const lugar = [c.distrito, c.departamento].filter(Boolean).join(', ');
  return `<article class="tarjeta-institucion">
    <p class="text-[11px] font-extrabold uppercase tracking-widest text-azul">${escapar(c.nivel)}</p>
    <h2 class="mt-2 text-lg font-extrabold leading-snug text-tinta">${escapar(conTildes(c.carrera))}</h2>
    ${c.titulo ? `<p class="mt-1 text-sm text-gris">${escapar(c.titulo)}</p>` : ''}
    <div class="mt-4 flex flex-wrap gap-1.5">
      ${semaforo(c)}
      ${c.modalidad ? `<span class="etiqueta-nivel">${escapar(c.modalidad)}</span>` : ''}
      ${lugar ? `<span class="etiqueta-nivel">${escapar(lugar)}</span>` : ''}
    </div>
    <a href="${c.ruta}" class="mt-auto flex items-center gap-3 pt-5 text-xs font-extrabold uppercase tracking-widest text-rojo-accesible hover:underline">
      ${c.logo ? `<span class="logo-institucion chico${c.logoOscuro ? ' oscuro' : ''}"><img src="${c.logo}" alt="" width="96" height="96" loading="lazy" decoding="async"></span>` : ''}
      <span>${escapar(c.institucion)} →</span>
    </a>
  </article>`;
}

const ETIQUETAS_FILTRO: Record<string, string> = {
  departamento: 'Departamento', nivel: 'Nivel', modalidad: 'Modalidad', area: 'Área', gestion: 'Gestión',
};
const ICONO_QUITAR = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>';

/** Conecta el buscador real: filtros `[data-filtro]`, resultados en `[data-resultados]`, botón `[data-mas]`.
 * Los filtros se guardan en la dirección (?q=…&departamento=…): al volver desde una ficha se ven los mismos
 * resultados y la búsqueda se puede compartir. */
export async function iniciarBuscador(raiz: HTMLElement): Promise<void> {
  const resultados = raiz.querySelector<HTMLElement>('[data-resultados]')!;
  const contador = raiz.querySelector<HTMLElement>('[data-contador]')!;
  const vacio = raiz.querySelector<HTMLElement>('[data-vacio]')!;
  const mas = raiz.querySelector<HTMLButtonElement>('[data-mas]')!;
  const chips = raiz.querySelector<HTMLElement>('[data-chips]')!;
  const limpiar = [...raiz.querySelectorAll<HTMLButtonElement>('[data-limpiar]')];
  const panel = raiz.querySelector<HTMLDetailsElement>('[data-panel-filtros]');
  const cuentaFiltros = raiz.querySelector<HTMLElement>('[data-cuenta-filtros]');
  const control = <T extends HTMLInputElement | HTMLSelectElement>(nombre: string) =>
    raiz.querySelector<T>(`[data-filtro="${nombre}"]`)!;
  const q = control<HTMLInputElement>('q');
  const estados = [...raiz.querySelectorAll<HTMLInputElement>('[data-filtro="estado"]')];
  const estadosIniciales = estados.map((e) => e.checked);
  const selects = ['departamento', 'nivel', 'modalidad', 'area', 'gestion'].map((nombre) => [nombre, control<HTMLSelectElement>(nombre)] as const);

  // En celular los filtros empiezan plegados para que los resultados se vean primero.
  const escritorio = matchMedia('(min-width: 1024px)');
  if (panel) {
    panel.open = escritorio.matches;
    escritorio.addEventListener('change', () => { panel.open = escritorio.matches; });
  }

  // Filtros que llegan en la dirección: /herramientas/buscador/?q=enfermeria&area=Salud%20y%20bienestar&estado=verde
  const parametros = new URLSearchParams(location.search);
  if (parametros.get('q')) q.value = parametros.get('q')!;
  for (const [nombre, select] of selects) {
    const valor = parametros.get(nombre);
    if (valor && [...select.options].some((o) => o.value === valor)) select.value = valor;
  }
  const estadosUrl = parametros.getAll('estado');
  if (estadosUrl.length) estados.forEach((e) => { e.checked = estadosUrl.some((v) => v === e.value || e.value.split(',').includes(v)); });

  let carreras: Carrera[] = [];
  try {
    const respuesta = await fetch(raiz.dataset.datos!);
    if (!respuesta.ok) throw new Error(String(respuesta.status));
    carreras = desempacar(await respuesta.json());
  } catch {
    resultados.removeAttribute('aria-busy');
    resultados.innerHTML = '<div class="vacio sm:col-span-2"><p class="text-lg font-extrabold text-tinta">No pudimos cargar las carreras</p><p class="mt-2 text-gris">Revisá tu conexión y probá de nuevo.</p><button type="button" class="boton-tarjeta principal mx-auto mt-5 px-6" onclick="location.reload()">Reintentar</button></div>';
    contador.textContent = 'Sin conexión';
    return;
  }

  let filtradas: Carrera[] = [];
  let mostradas = 0;

  const pintarMas = () => {
    const primeraNueva = mostradas;
    resultados.insertAdjacentHTML('beforeend', filtradas.slice(mostradas, mostradas + POR_PAGINA).map(tarjeta).join(''));
    // Fundido corto y escalonado para las tarjetas recién agregadas
    [...resultados.children].slice(primeraNueva).forEach((t, i) => {
      (t as HTMLElement).classList.add('entra');
      (t as HTMLElement).style.setProperty('--i', String(Math.min(i, 12)));
    });
    mostradas = Math.min(mostradas + POR_PAGINA, filtradas.length);
    mas.hidden = mostradas >= filtradas.length;
    mas.textContent = `Ver más (${(filtradas.length - mostradas).toLocaleString('es-PY')} restantes)`;
    return primeraNueva;
  };

  /** Escribe los filtros en la dirección sin agregar entradas al historial. */
  const guardarEnUrl = () => {
    const p = new URLSearchParams();
    if (q.value.trim()) p.set('q', q.value.trim());
    for (const [nombre, select] of selects) if (select.value) p.set(nombre, select.value);
    if (estados.some((e, i) => e.checked !== estadosIniciales[i])) estados.filter((e) => e.checked).forEach((e) => p.append('estado', e.value));
    const texto = p.toString();
    history.replaceState(history.state, '', `${location.pathname}${texto ? `?${texto}` : ''}${location.hash}`);
  };

  /** Chips de los filtros activos: tocarlos quita ese filtro. */
  const pintarChips = () => {
    const activos: { texto: string; quitar: () => void }[] = [];
    if (q.value.trim()) activos.push({ texto: `“${q.value.trim()}”`, quitar: () => { q.value = ''; } });
    for (const [nombre, select] of selects) {
      if (select.value) activos.push({ texto: `${ETIQUETAS_FILTRO[nombre]}: ${select.value}`, quitar: () => { select.value = ''; } });
    }
    const semaforoCambiado = estados.some((e, i) => e.checked !== estadosIniciales[i]);
    if (semaforoCambiado) {
      activos.push({ texto: `Acreditación: ${estados.filter((e) => e.checked).map((e) => e.dataset.texto).join(' y ') || 'ninguna'}`, quitar: () => estados.forEach((e, i) => { e.checked = estadosIniciales[i]; }) });
    }
    chips.innerHTML = activos.map((a, i) => `<button type="button" class="chip-filtro" data-chip="${i}" aria-label="Quitar filtro ${escapar(a.texto)}">${escapar(a.texto)}${ICONO_QUITAR}</button>`).join('');
    chips.querySelectorAll<HTMLButtonElement>('[data-chip]').forEach((boton) => boton.addEventListener('click', () => {
      activos[Number(boton.dataset.chip)].quitar();
      aplicar();
    }));
    limpiar[0].hidden = activos.length === 0;
    if (cuentaFiltros) {
      cuentaFiltros.hidden = activos.length === 0;
      cuentaFiltros.textContent = String(activos.length);
    }
  };

  function aplicar() {
    const palabras = normalizar(q.value.trim()).split(/\s+/).filter(Boolean);
    const elegidos = selects.filter(([, s]) => s.value);
    const colores = new Set(estados.filter((e) => e.checked).flatMap((e) => e.value.split(',')));
    filtradas = carreras.filter((c) =>
      palabras.every((p) => c.texto.includes(p)) &&
      elegidos.every(([nombre, s]) => c[nombre as keyof Carrera] === s.value) &&
      (estados.length === 0 || colores.has(c.semaforo)));
    contador.textContent = `${filtradas.length.toLocaleString('es-PY')} ${filtradas.length === 1 ? 'carrera' : 'carreras'}`;
    vacio.hidden = filtradas.length > 0;
    resultados.removeAttribute('aria-busy');
    resultados.innerHTML = '';
    mostradas = 0;
    pintarMas();
    pintarChips();
    guardarEnUrl();
  }

  limpiar.forEach((boton) => boton.addEventListener('click', () => {
    q.value = '';
    selects.forEach(([, s]) => { s.value = ''; });
    estados.forEach((e, i) => { e.checked = estadosIniciales[i]; });
    aplicar();
    q.focus();
  }));

  let espera: number | undefined;
  q.addEventListener('input', () => { clearTimeout(espera); espera = window.setTimeout(aplicar, 150); });
  [...estados, ...selects.map(([, s]) => s)].forEach((el) => el.addEventListener('change', aplicar));
  mas.addEventListener('click', () => {
    // Lleva el foco a la primera tarjeta nueva: quien navega con teclado sigue leyendo desde ahí.
    const primera = pintarMas();
    resultados.children[primera]?.querySelector<HTMLAnchorElement>('a')?.focus({ preventScroll: true });
  });
  // Carga continua: al acercarse al final de la lista se agregan más tarjetas solas (el botón queda de respaldo).
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entradas) => {
      if (entradas[0].isIntersecting && !mas.hidden) pintarMas();
    }, { rootMargin: '600px 0px' }).observe(mas);
  }
  aplicar();
}

/** Conecta el buscador de la portada (PortadaPagina) con el filtro de texto `[data-f="q"]` de la página. */
export function conectarBusquedaPortada(raiz: ParentNode = document): void {
  const formulario = raiz.querySelector<HTMLFormElement>('[data-busqueda-portada]');
  const campo = formulario?.querySelector<HTMLInputElement>('input');
  const filtro = raiz.querySelector<HTMLInputElement>('[data-f="q"]');
  if (!formulario || !campo || !filtro) return;
  campo.value = filtro.value; // si llegó una búsqueda en la dirección, se ve también arriba

  campo.addEventListener('input', () => {
    filtro.value = campo.value;
    filtro.dispatchEvent(new Event('input'));
  });
  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    document.getElementById(formulario.dataset.destino ?? 'buscador')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}
