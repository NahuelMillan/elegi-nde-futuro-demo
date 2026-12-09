// Piezas compartidas por el buscador y el test (se ejecutan en el navegador).
// El marcado es el mismo que src/components/CarreraCard.astro.
import { ESTADOS, RUTAS, type CarreraCliente } from '../data/carreras';

export const leerDatos = (): CarreraCliente[] => JSON.parse(document.getElementById('datos')!.textContent || '[]');

/** En la vista previa de un solo archivo las rutas van con #; en Astro son páginas reales. */
const enPreview = () => (typeof document === 'undefined' ? Boolean((globalThis as { __PREVIEW?: boolean }).__PREVIEW) : Boolean(document.documentElement.dataset.preview));
export const rutaFicha = (slug: string) => (enPreview() ? `#/carrera/${slug}` : RUTAS.carrera(slug));

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export const gsCorto = (n: number) => (n === 0 ? 'Sin arancel' : `Gs. ${n.toLocaleString('es-PY')}`);

export function semaforo(c: CarreraCliente) {
  const e = ESTADOS[c.estado];
  return `<span class="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-tinta ring-1 ring-black/10"><span class="size-2.5 rounded-full ${e.clase}"></span>${e.corto}</span>`;
}

export interface Extra { razon?: string; chips?: string[]; comparar?: boolean; elegida?: boolean }

export function tarjeta(c: CarreraCliente, x: Extra = {}) {
  const chips = (x.chips || []).map((t) => `<span class="rounded-full bg-violeta-claro px-2.5 py-1 text-[11px] font-bold text-violeta">${esc(t)}</span>`).join('');
  return `<article class="relative flex flex-col rounded-[32px] bg-white p-6 shadow-[0_20px_50px_rgba(30,0,62,0.08)] ring-1 ring-black/5 transition duration-300 hover:-translate-y-1 hover:shadow-[0_25px_60px_rgba(101,68,255,0.18)]">
    <div class="flex flex-wrap items-center gap-2">
      <span class="rounded-full bg-violeta-claro px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-violeta">Universidad ${c.tipo === 'Pública' ? 'pública' : 'privada'}</span>
      ${c.patrocinado ? '<span class="rounded-full bg-amber-100 px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-amber-800">Patrocinado</span>' : ''}
    </div>
    <h3 class="mt-4 text-2xl font-black uppercase italic leading-none tracking-tight text-violeta">${esc(c.nombre)}</h3>
    <div class="mt-4 flex items-center gap-3 rounded-2xl bg-fondo p-3">
      <span class="grid size-11 shrink-0 place-items-center rounded-xl bg-white text-sm font-black text-tinta ring-1 ring-black/5">${c.sigla}</span>
      <div class="min-w-0"><p class="text-[10px] font-bold uppercase tracking-widest text-gris">Impartido por</p><p class="truncate text-sm font-extrabold uppercase text-tinta">${esc(c.institucionNombre)}</p></div>
    </div>
    <div class="mt-3">${semaforo(c)}</div>
    <div class="mt-3 grid grid-cols-2 gap-2">
      <div class="rounded-2xl p-3 ring-1 ring-black/5"><p class="text-[10px] font-bold uppercase tracking-widest text-gris">Arancel mensual</p><p class="mt-1 text-sm font-black">${gsCorto(c.arancelMensual)}</p></div>
      <div class="rounded-2xl bg-marino p-3 text-white"><p class="text-[10px] font-bold uppercase tracking-widest text-white/60">${esc(c.ciudad)}</p><p class="mt-1 text-sm font-black">${c.duracion} años · ${c.modalidad}</p></div>
    </div>
    ${x.razon ? `<p class="mt-4 text-sm leading-relaxed text-gris">${esc(x.razon)}</p>` : ''}
    ${chips ? `<div class="mt-3 flex flex-wrap gap-1.5">${chips}</div>` : ''}
    <a href="${rutaFicha(c.slug)}" class="mt-5 rounded-full bg-violeta-claro py-2.5 text-center text-xs font-extrabold uppercase tracking-widest text-violeta after:absolute after:inset-0">Ver detalles ↗</a>
    ${x.comparar ? `<label class="relative z-10 mt-3 flex cursor-pointer items-center justify-center gap-2 text-xs font-bold uppercase tracking-widest text-gris"><input type="checkbox" data-comparar="${c.slug}" ${x.elegida ? 'checked' : ''} class="size-4 accent-violeta"> Comparar</label>` : ''}
  </article>`;
}
