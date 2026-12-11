// Buscador de carreras sobre el catálogo real (pages/herramientas/carreras.json). No importa data/catalogo.ts
// para no meter el catálogo completo en el JavaScript de la página: lo descarga una vez y filtra en memoria.
import type { DatosBuscador } from '../data/catalogo';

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
  nivel: string;
  modalidad: string;
  departamento: string;
  distrito: string;
  area: string;
  acreditada: string;
  texto: string;
}

function desempacar(d: DatosBuscador): Carrera[] {
  return d.filas.map(([carrera, titulo, inst, nivel, modalidad, departamento, distrito, area, acreditada]) => {
    const [institucion, ruta, gestion] = d.instituciones[inst];
    return {
      carrera, titulo, institucion, ruta, gestion, distrito,
      nivel: d.niveles[nivel], modalidad: d.modalidades[modalidad], departamento: d.departamentos[departamento],
      area: d.areas[area], acreditada: d.acreditaciones[acreditada],
      texto: normalizar(`${carrera} ${titulo} ${institucion} ${distrito}`),
    };
  });
}

function tarjeta(c: Carrera): string {
  const lugar = [c.distrito, c.departamento].filter(Boolean).join(', ');
  return `<article class="tarjeta-institucion">
    <p class="text-[11px] font-extrabold uppercase tracking-widest text-azul">${escapar(c.nivel)}${c.area ? ` · ${escapar(c.area)}` : ''}</p>
    <h2 class="mt-2 text-lg font-extrabold leading-snug text-tinta">${escapar(c.carrera)}</h2>
    ${c.titulo ? `<p class="mt-1 text-sm text-gris">${escapar(c.titulo)}</p>` : ''}
    <div class="mt-4 flex flex-wrap gap-1.5">
      ${c.acreditada ? `<span class="etiqueta-acreditada">Acreditada ${escapar(c.acreditada)}</span>` : ''}
      ${c.modalidad ? `<span class="etiqueta-nivel">${escapar(c.modalidad)}</span>` : ''}
      ${lugar ? `<span class="etiqueta-nivel">${escapar(lugar)}</span>` : ''}
    </div>
    <a href="${c.ruta}" class="mt-auto pt-5 text-xs font-extrabold uppercase tracking-widest text-rojo hover:underline">${escapar(c.institucion)} →</a>
  </article>`;
}

/** Conecta el buscador real: filtros `[data-filtro]`, resultados en `[data-resultados]`, botón `[data-mas]`. */
export async function iniciarBuscador(raiz: HTMLElement): Promise<void> {
  const resultados = raiz.querySelector<HTMLElement>('[data-resultados]')!;
  const contador = raiz.querySelector<HTMLElement>('[data-contador]')!;
  const vacio = raiz.querySelector<HTMLElement>('[data-vacio]')!;
  const mas = raiz.querySelector<HTMLButtonElement>('[data-mas]')!;
  const control = <T extends HTMLInputElement | HTMLSelectElement>(nombre: string) =>
    raiz.querySelector<T>(`[data-filtro="${nombre}"]`)!;
  const q = control<HTMLInputElement>('q');
  const acreditadas = control<HTMLInputElement>('acreditadas');
  const selects = ['departamento', 'nivel', 'modalidad', 'area', 'gestion'].map((nombre) => [nombre, control<HTMLSelectElement>(nombre)] as const);

  let carreras: Carrera[] = [];
  try {
    const respuesta = await fetch(raiz.dataset.datos!);
    carreras = desempacar(await respuesta.json());
  } catch {
    contador.textContent = 'No se pudo cargar el catálogo. Recargá la página.';
    return;
  }

  let filtradas: Carrera[] = [];
  let mostradas = 0;

  const pintarMas = () => {
    resultados.insertAdjacentHTML('beforeend', filtradas.slice(mostradas, mostradas + POR_PAGINA).map(tarjeta).join(''));
    mostradas = Math.min(mostradas + POR_PAGINA, filtradas.length);
    mas.hidden = mostradas >= filtradas.length;
    mas.textContent = `Ver más (${(filtradas.length - mostradas).toLocaleString('es-PY')} restantes)`;
  };

  const aplicar = () => {
    const palabras = normalizar(q.value.trim()).split(/\s+/).filter(Boolean);
    const elegidos = selects.filter(([, s]) => s.value);
    filtradas = carreras.filter((c) =>
      palabras.every((p) => c.texto.includes(p)) &&
      elegidos.every(([nombre, s]) => c[nombre as keyof Carrera] === s.value) &&
      (!acreditadas.checked || c.acreditada !== ''));
    contador.textContent = `${filtradas.length.toLocaleString('es-PY')} ${filtradas.length === 1 ? 'carrera' : 'carreras'}`;
    vacio.hidden = filtradas.length > 0;
    resultados.innerHTML = '';
    mostradas = 0;
    pintarMas();
  };

  let espera: number | undefined;
  q.addEventListener('input', () => { clearTimeout(espera); espera = window.setTimeout(aplicar, 150); });
  [acreditadas, ...selects.map(([, s]) => s)].forEach((el) => el.addEventListener('change', aplicar));
  mas.addEventListener('click', pintarMas);
  aplicar();
}

/** Conecta el buscador de la portada (PortadaPagina) con el filtro de texto `[data-f="q"]` de la página. */
export function conectarBusquedaPortada(raiz: ParentNode = document): void {
  const formulario = raiz.querySelector<HTMLFormElement>('[data-busqueda-portada]');
  const campo = formulario?.querySelector<HTMLInputElement>('input');
  const filtro = raiz.querySelector<HTMLInputElement>('[data-f="q"]');
  if (!formulario || !campo || !filtro) return;

  campo.addEventListener('input', () => {
    filtro.value = campo.value;
    filtro.dispatchEvent(new Event('input'));
  });
  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    document.getElementById(formulario.dataset.destino ?? 'buscador')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}
