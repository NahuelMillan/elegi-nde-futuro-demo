// Test vocacional RIASEC: preguntas → contexto → recomendaciones.
// Reglas: solo carreras habilitadas (RN-01, ya filtradas en los datos), el contexto
// ordena pero nunca excluye (RN-06) y el patrocinio no cambia el orden (RN-03).
import { LETRAS, type Letra, type CarreraCliente } from '../data/carreras';
import { leerDatos, tarjeta } from './tarjeta';

export const PREGUNTAS: [Letra, string][] = [
  ['R', 'Me gusta armar, reparar o construir cosas con las manos.'],
  ['I', 'Me gusta investigar por qué pasan las cosas.'],
  ['A', 'Me gusta dibujar, diseñar, escribir o crear contenido.'],
  ['S', 'Me gusta ayudar, enseñar o cuidar a otras personas.'],
  ['E', 'Me gusta liderar grupos y convencer a otros.'],
  ['C', 'Me gusta ordenar información, datos o documentos.'],
  ['R', 'Prefiero trabajar al aire libre o con máquinas y herramientas.'],
  ['I', 'Disfruto resolver problemas de matemática o ciencias.'],
  ['A', 'Prefiero tareas donde pueda proponer ideas nuevas.'],
  ['S', 'Me siento cómodo escuchando los problemas de otras personas.'],
  ['E', 'Me imagino teniendo mi propio emprendimiento.'],
  ['C', 'Prefiero tareas claras, con pasos bien definidos.'],
];
const OPCIONES: [number, string][] = [[0, 'Nada que ver'], [1, 'Más o menos'], [2, '¡Ese soy yo!']];

interface Contexto { departamento: string; modalidad: string; colegio: string; presupuesto: string }

export function recomendar(perfil: Record<Letra, number>, ctx: Contexto, datos: CarreraCliente[]) {
  const max = 4; // 2 preguntas × 2 puntos por letra
  const pesos = [1, 0.7, 0.5];
  const tope = ctx.presupuesto === 'no-se' ? Infinity : Number(ctx.presupuesto);
  return datos.map((c) => {
    const afinidad = c.riasec.reduce((a, l, i) => a + (perfil[l] / max) * pesos[i], 0) / c.riasec.reduce((a, _, i) => a + pesos[i], 0);
    const chips: string[] = [];
    let bono = 0;
    if (ctx.departamento !== 'no-se' && c.departamento === ctx.departamento) { bono += 0.08; chips.push(`En ${c.departamento}`); }
    if (ctx.modalidad !== 'no-se' && c.modalidad === ctx.modalidad) { bono += 0.05; chips.push(c.modalidad); }
    if (c.arancelMensual <= tope) { bono += 0.04; if (tope !== Infinity) chips.push('Dentro de tu presupuesto'); }
    if (c.tipo === 'Pública' && (ctx.colegio === 'publico' || ctx.colegio === 'subvencionado')) chips.push('Podría ser gratuita (Arancel Cero)');
    const top = [...c.riasec].sort((a, b) => perfil[b] - perfil[a]).slice(0, 2).map((l) => LETRAS[l]);
    return { c, puntaje: afinidad + bono, afinidad, chips, razon: `Coincide con tu lado ${top.join(' e ')}.` };
  }).sort((a, b) => b.puntaje - a.puntaje);
}

export function iniciarTest(raiz: HTMLElement = document.body) {
  const datos = leerDatos();
  const $ = <T extends HTMLElement>(s: string) => raiz.querySelector<T>(s)!;
  const pPreg = $('[data-paso="preguntas"]'), pCtx = $('[data-paso="contexto"]'), pRes = $('[data-paso="resultados"]');
  const barra = $('[data-barra]'), cuenta = $('[data-cuenta]'), texto = $('[data-texto]'), botones = $('[data-opciones]'), volver = $<HTMLButtonElement>('[data-volver]');
  let i = 0; const resp: number[] = [];

  function mostrar(p: HTMLElement) { [pPreg, pCtx, pRes].forEach((x) => x.classList.toggle('hidden', x !== p)); raiz.scrollIntoView({ behavior: 'smooth', block: 'start' }); }

  function pregunta() {
    barra.style.width = `${(i / PREGUNTAS.length) * 100}%`;
    cuenta.textContent = `Pregunta ${i + 1} de ${PREGUNTAS.length}`;
    texto.textContent = PREGUNTAS[i][1];
    volver.disabled = i === 0;
    botones.innerHTML = OPCIONES.map(([v, t]) => `<button type="button" data-v="${v}" class="rounded-2xl border-2 px-5 py-5 text-center text-base font-extrabold uppercase tracking-wide transition hover:border-violeta hover:bg-violeta-claro hover:text-violeta ${resp[i] === v ? 'border-violeta bg-violeta-claro text-violeta' : 'border-gray-200 bg-white'}">${t}</button>`).join('');
  }
  botones.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-v]'); if (!b) return;
    resp[i] = Number(b.dataset.v);
    if (i < PREGUNTAS.length - 1) { i++; pregunta(); } else { barra.style.width = '100%'; mostrar(pCtx); }
  });
  volver.addEventListener('click', () => { if (i > 0) { i--; pregunta(); } });

  $<HTMLFormElement>('[data-contexto]').addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(e.target as HTMLFormElement);
    const ctx = Object.fromEntries(f) as unknown as Contexto;
    const perfil = { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 } as Record<Letra, number>;
    PREGUNTAS.forEach(([l], k) => (perfil[l] += resp[k] ?? 0));
    const orden = (Object.keys(perfil) as Letra[]).sort((a, b) => perfil[b] - perfil[a]);
    $('[data-perfil]').innerHTML = orden.map((l, k) => `<div class="flex items-center gap-3"><span class="grid size-9 place-items-center rounded-xl ${k < 2 ? 'bg-violeta text-white' : 'bg-white/10 text-white'} font-black">${l}</span><span class="w-28 text-sm font-semibold">${LETRAS[l]}</span><span class="h-2.5 flex-1 overflow-hidden rounded-full bg-white/10"><span class="block h-full rounded-full bg-gradient-to-r from-azul to-rojo" style="width:${(perfil[l] / 4) * 100}%"></span></span></div>`).join('');
    $('[data-titulo-perfil]').textContent = `${LETRAS[orden[0]]} e ${LETRAS[orden[1]]}`;
    const rec = recomendar(perfil, ctx, datos).slice(0, 6);
    $('[data-recomendadas]').innerHTML = rec.map((r) => tarjeta(r.c, { razon: r.razon, chips: r.chips })).join('');
    mostrar(pRes);
  });
  $('[data-reiniciar]').addEventListener('click', () => { i = 0; resp.length = 0; pregunta(); mostrar(pPreg); });

  pregunta();
}
