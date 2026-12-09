// Buscador y comparador de carreras (hasta 4 lado a lado).
import { ESTADOS, gs, type CarreraCliente, type Estado } from '../data/carreras';
import { leerDatos, tarjeta, semaforo } from './tarjeta';

export function iniciarBuscador(raiz: HTMLElement = document.body) {
  const datos = leerDatos();
  const $ = <T extends HTMLElement>(s: string) => raiz.querySelector<T>(s)!;
  const q = $<HTMLInputElement>('[data-f="q"]'), dep = $<HTMLSelectElement>('[data-f="dep"]'), mod = $<HTMLSelectElement>('[data-f="mod"]');
  const pub = $<HTMLInputElement>('[data-f="pub"]'), estados = [...raiz.querySelectorAll<HTMLInputElement>('[data-f="estado"]')];
  const lista = $('[data-resultados]'), total = $('[data-total]'), bandeja = $('[data-bandeja]'), tabla = $('[data-tabla]');
  const elegidas = new Set<string>();

  const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  function filtrar(): CarreraCliente[] {
    const t = norm(q.value.trim()), on = new Set(estados.filter((e) => e.checked).map((e) => e.value as Estado));
    // Orden alfabético: el pago no cambia el orden (RN-03).
    return datos.filter((c) =>
      (!t || norm(`${c.nombre} ${c.institucionNombre} ${c.ciudad}`).includes(t)) &&
      (!dep.value || c.departamento === dep.value) && (!mod.value || c.modalidad === mod.value) &&
      (!pub.checked || c.tipo === 'Pública') && on.has(c.estado),
    ).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }

  function pintar() {
    const r = filtrar();
    total.textContent = `${r.length} ${r.length === 1 ? 'carrera' : 'carreras'}`;
    lista.innerHTML = r.length ? r.map((c) => tarjeta(c, { comparar: true, elegida: elegidas.has(c.slug) })).join('')
      : '<p class="col-span-full rounded-2xl border border-dashed border-slate-300 p-10 text-center text-gris">No hay carreras con esos filtros. Probá quitar alguno.</p>';
    pintarBandeja();
  }

  function pintarBandeja() {
    const sel = datos.filter((c) => elegidas.has(c.slug));
    bandeja.classList.toggle('hidden', sel.length === 0);
    bandeja.querySelector('[data-n]')!.textContent = `${sel.length} de 4 para comparar`;
    if (!sel.length) { tabla.classList.add('hidden'); return; }
    const fila = (t: string, f: (c: CarreraCliente) => string) => `<tr class="border-t border-slate-100"><th class="py-3 pr-4 text-left text-xs font-semibold uppercase tracking-wide text-gris">${t}</th>${sel.map((c) => `<td class="px-3 py-3 align-top text-sm">${f(c)}</td>`).join('')}</tr>`;
    tabla.querySelector('table')!.innerHTML = `<thead><tr><th></th>${sel.map((c) => `<th class="px-3 pb-3 text-left align-bottom"><span class="block text-base font-bold">${c.nombre}</span><span class="text-xs font-medium text-gris">${c.institucionNombre}</span></th>`).join('')}</tr></thead><tbody>
      ${fila('Estado', (c) => semaforo(c) + `<p class="mt-2 text-xs text-gris">${ESTADOS[c.estado].mensaje}</p>`)}
      ${fila('Ciudad', (c) => `${c.ciudad}, ${c.departamento}`)}
      ${fila('Modalidad', (c) => c.modalidad)}
      ${fila('Duración', (c) => `${c.duracion} años`)}
      ${fila('Arancel', (c) => gs(c.arancelMensual) + (c.tipo === 'Pública' ? '<p class="mt-1 text-xs font-semibold text-sema-verde">Podría aplicar Arancel Cero</p>' : ''))}
      ${fila('Ingreso', (c) => c.ingreso)}</tbody>`;
  }

  lista.addEventListener('change', (e) => {
    const t = e.target as HTMLInputElement; if (!t.dataset.comparar) return;
    if (t.checked && elegidas.size >= 4) { t.checked = false; alertaMax(); return; }
    t.checked ? elegidas.add(t.dataset.comparar) : elegidas.delete(t.dataset.comparar); pintarBandeja();
  });
  const alertaMax = () => { const a = bandeja.querySelector('[data-max]')!; a.classList.remove('hidden'); setTimeout(() => a.classList.add('hidden'), 2500); };
  bandeja.querySelector('[data-ver]')!.addEventListener('click', () => { tabla.classList.toggle('hidden'); tabla.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  bandeja.querySelector('[data-limpiar]')!.addEventListener('click', () => { elegidas.clear(); tabla.classList.add('hidden'); pintar(); });
  [q, dep, mod, pub, ...estados].forEach((el) => el.addEventListener('input', pintar));
  pintar();
}
