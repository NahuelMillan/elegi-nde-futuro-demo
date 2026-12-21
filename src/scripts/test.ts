// Test vocacional (flujo de eligetufuturo.cl): nombre → contacto → 12 preguntas → 4 de contexto → análisis → resultado.
// Las carreras salen de Supabase (rpc recomendar_carreras) y el resultado se guarda en resultados_test.
import { CONTEXTO, DIMENSIONES, FRASES_ANALISIS, ICONOS, PREGUNTAS, type Letra } from '../data/test';
import { SUPABASE_CLAVE_PUBLICA, SUPABASE_URL } from '../data/supabase';
import { registrarEnPlanilla } from './planilla';
import { conTildes } from '../data/textos';
import { habilitacionDe } from '../data/acreditacion';

const LETRAS: Letra[] = ['R', 'I', 'A', 'S', 'E', 'C'];
const BORRADOR = 'etf_py_test_v1';
const PASO = { NOMBRE: 0, CONTACTO: 1, PRIMERA: 2 } as const;
const ULTIMA_PREGUNTA = PASO.PRIMERA + PREGUNTAS.length - 1;
const PRIMER_CONTEXTO = ULTIMA_PREGUNTA + 1;
const ANALISIS = PRIMER_CONTEXTO + CONTEXTO.length;
const RESULTADO = ANALISIS + 1;
const TOTAL_PREGUNTAS = PREGUNTAS.length + CONTEXTO.length;

interface Datos {
  nombre: string; apellido: string; email: string; telefono: string;
  es_menor: boolean; autorizacion_tutor: boolean; acepta_terminos: boolean; acepta_novedades: boolean;
}
interface Recomendada {
  carrera: string; titulo: string | null; nivel: string; modalidad: string; departamento: string; distrito: string | null;
  semaforo: 'verde' | 'amarillo' | 'naranja' | 'gris'; acreditacion: string | null;
  institucion: string; institucion_slug: string; institucion_logo: string | null; logo_fondo_oscuro: boolean;
  sitio_web: string | null; destacada: boolean; letras: string; opciones: number;
}
interface Estado {
  paso: number;
  datos: Datos;
  respuestas: Record<number, Letra>;
  contexto: Record<string, string | null>;
  guardadoEn?: number;
}

const escapar = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const icono = (nombre: keyof typeof ICONOS, clase = 'size-8') =>
  `<svg viewBox="0 0 24 24" class="${clase}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONOS[nombre]}"/></svg>`;
const emailValido = (t: string) => /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(t.trim());

const nuevoEstado = (): Estado => ({
  paso: PASO.NOMBRE,
  datos: { nombre: '', apellido: '', email: '', telefono: '', es_menor: false, autorizacion_tutor: false, acepta_terminos: false, acepta_novedades: false },
  respuestas: {},
  contexto: {},
});

/** Recupera el avance de las últimas 2 horas (si recargás la página, seguís donde estabas). */
function leerBorrador(): Estado | null {
  try {
    const e = JSON.parse(sessionStorage.getItem(BORRADOR) ?? 'null') as Estado | null;
    if (!e || Date.now() - (e.guardadoEn ?? 0) > 2 * 3600 * 1000 || e.paso >= ANALISIS) return null;
    return e.paso > PASO.CONTACTO && !e.datos.acepta_terminos ? { ...e, paso: PASO.CONTACTO } : e;
  } catch { return null; }
}

async function rpc<T>(funcion: string, cuerpo: unknown): Promise<T> {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${funcion}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_CLAVE_PUBLICA, Authorization: `Bearer ${SUPABASE_CLAVE_PUBLICA}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(cuerpo),
  });
  if (!r.ok) throw new Error(await r.text());
  return r.json() as Promise<T>;
}

async function guardarResultado(fila: Record<string, unknown>): Promise<void> {
  registrarEnPlanilla('resultados_test', fila);   // copia a Google Sheets, en segundo plano
  await fetch(`${SUPABASE_URL}/rest/v1/resultados_test`, {
    method: 'POST',
    headers: { apikey: SUPABASE_CLAVE_PUBLICA, Authorization: `Bearer ${SUPABASE_CLAVE_PUBLICA}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify(fila),
  });
}


function tarjetaCarrera(r: Recomendada, perfil: Record<Letra, number>, principal: boolean): string {
  const fuertes = [...new Set(r.letras.split(''))].filter((l) => perfil[l as Letra] > 0).slice(0, 2).map((l) => DIMENSIONES[l as Letra].nombre);
  // Tono de amigo: te cuenta por qué la carrera va con vos.
  const lado = fuertes.join(' y ').toLowerCase();
  const motivo = fuertes.length
    ? (principal ? `Es la que más va con vos: pega justo con tu lado ${lado}.` : `Va con tu lado ${lado}.`)
    : 'Tiene bastante de lo que te gusta.';
  const lugar = [r.distrito, r.departamento].filter((v, i, a) => v && a.indexOf(v) === i).join(', ');
  const { clase: color, texto: textoSemaforo } = habilitacionDe();
  const logo = r.institucion_logo
    ? `<span class="logo-institucion chico${r.logo_fondo_oscuro ? ' oscuro' : ''}"><img src="${escapar(r.institucion_logo)}" alt="" width="96" height="96" loading="lazy" decoding="async"></span>`
    : `<span class="logo-institucion chico sin-logo">${escapar(r.institucion.split(/\s+/).filter((p) => p.length > 2).slice(0, 2).map((p) => p[0]).join('').toUpperCase())}</span>`;
  const masOpciones = r.opciones > 1
    ? `<a href="/herramientas/buscador/?q=${encodeURIComponent(r.carrera)}" class="text-xs font-bold text-azul hover:underline">Mirá ${r.opciones - 1 === 1 ? 'otro lugar' : `${(r.opciones - 1).toLocaleString('es-PY')} lugares más`} donde la podés estudiar →</a>`
    : '';
  return `<article class="${principal ? 'test-recomendada principal' : 'test-recomendada'}">
    ${principal ? '<p class="eyebrow self-start">La que más va con vos</p>' : ''}
    <p class="${principal ? 'mt-4' : ''} text-[11px] font-extrabold uppercase tracking-widest text-azul">${escapar(r.nivel)}</p>
    <h3 class="mt-1 ${principal ? 'text-2xl' : 'text-xl'} font-black uppercase italic leading-tight tracking-tight text-tinta">${escapar(conTildes(r.carrera))}</h3>
    <p class="mt-2 text-sm font-semibold text-violeta">${escapar(motivo)}</p>
    <div class="mt-4 flex flex-col items-start gap-2 rounded-2xl bg-fondo p-3">
      ${logo}
      <div class="min-w-0"><p class="text-sm font-extrabold leading-tight text-tinta">${escapar(r.institucion)}</p><p class="text-xs text-gris">${escapar(lugar)}</p></div>
    </div>
    <div class="mt-3 flex flex-wrap gap-1.5">
      ${r.destacada ? '<span class="rounded-full bg-[#fff2c7] px-3 py-1 text-[11px] font-extrabold uppercase tracking-widest text-[#8a5a00]">Destacada</span>' : ''}
      <span class="semaforo ${color}">${textoSemaforo}</span>
      ${r.modalidad && r.modalidad !== 'Sin dato' ? `<span class="etiqueta-nivel">${escapar(r.modalidad)}</span>` : ''}
    </div>
    <div class="mt-auto pt-5">
      ${masOpciones}
      <div class="mt-3 grid grid-cols-2 gap-2">
        <a href="/instituciones/${escapar(r.institucion_slug)}/" class="boton-tarjeta principal">Conocé el lugar</a>
        <a href="/solicitar-informacion/?institucion=${escapar(r.institucion_slug)}" class="boton-tarjeta">Pedí info</a>
      </div>
      ${r.sitio_web ? `<a href="${escapar(r.sitio_web)}" target="_blank" rel="noopener" class="tocable mt-3 text-xs font-bold text-azul hover:underline">Pegale una mirada a su web ↗</a>` : ''}
    </div>
  </article>`;
}

export function iniciarTest(raiz: HTMLElement): void {
  const $ = <T extends HTMLElement>(s: string) => raiz.querySelector<T>(s)!;
  const pasos = [...raiz.querySelectorAll<HTMLElement>('[data-paso]')];
  const progreso = $('[data-progreso]');
  const barra = $('[data-barra]');
  const cuenta = $('[data-cuenta]');
  const volver = $<HTMLButtonElement>('[data-volver]');
  let estado: Estado = leerBorrador() ?? nuevoEstado();

  const guardar = () => {
    try { sessionStorage.setItem(BORRADOR, JSON.stringify({ ...estado, guardadoEn: Date.now() })); } catch { /* sin almacenamiento */ }
  };

  // --- Paso 1: nombre -------------------------------------------------------
  const fNombre = $<HTMLFormElement>('[data-form-nombre]');
  const nombre = fNombre.querySelector<HTMLInputElement>('[name="nombre"]')!;
  const apellido = fNombre.querySelector<HTMLInputElement>('[name="apellido"]')!;
  const btnNombre = fNombre.querySelector<HTMLButtonElement>('button')!;
  const pistaNombre = fNombre.querySelector<HTMLElement>('[data-pista-nombre]');
  const validarNombre = () => {
    btnNombre.disabled = nombre.value.trim().length < 2 || apellido.value.trim().length < 2;
    if (pistaNombre) pistaNombre.hidden = !btnNombre.disabled;
  };
  [nombre, apellido].forEach((c) => c.addEventListener('input', validarNombre));
  fNombre.addEventListener('submit', (e) => {
    e.preventDefault();
    if (btnNombre.disabled) return;
    estado.datos.nombre = nombre.value.trim();
    estado.datos.apellido = apellido.value.trim();
    ir(PASO.CONTACTO);
  });

  // --- Paso 2: contacto y consentimiento ------------------------------------
  const fContacto = $<HTMLFormElement>('[data-form-contacto]');
  const campo = (n: string) => fContacto.querySelector<HTMLInputElement>(`[name="${n}"]`)!;
  const btnContacto = fContacto.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const bloqueTutor = $('[data-tutor]');
  const validarContacto = () => {
    bloqueTutor.hidden = !campo('es_menor').checked;
    btnContacto.disabled = !emailValido(campo('email').value) || !campo('acepta_terminos').checked
      || (campo('es_menor').checked && !campo('autorizacion_tutor').checked);
  };
  fContacto.addEventListener('input', validarContacto);
  fContacto.addEventListener('change', validarContacto);
  fContacto.addEventListener('submit', (e) => {
    e.preventDefault();
    validarContacto();
    if (btnContacto.disabled) return;
    Object.assign(estado.datos, {
      email: campo('email').value.trim(), telefono: campo('telefono').value.trim(),
      es_menor: campo('es_menor').checked, autorizacion_tutor: campo('es_menor').checked && campo('autorizacion_tutor').checked,
      acepta_terminos: true, acepta_novedades: campo('acepta_novedades').checked,
    });
    ir(PASO.PRIMERA);
  });

  // --- Preguntas y contexto (botones con data-opcion) -----------------------
  const tituloPregunta = $('[data-pregunta]');
  const ayudaPregunta = $('[data-ayuda]');
  const opciones = $('[data-opciones]');
  opciones.addEventListener('click', (e) => {
    const boton = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-opcion]');
    if (!boton || opciones.dataset.bloqueado) return;
    opciones.dataset.bloqueado = '1';
    opciones.querySelectorAll('[data-opcion]').forEach((b) => b.setAttribute('aria-pressed', String(b === boton)));
    if (estado.paso <= ULTIMA_PREGUNTA) estado.respuestas[estado.paso - PASO.PRIMERA] = boton.dataset.opcion as Letra;
    else {
      const c = CONTEXTO[estado.paso - PRIMER_CONTEXTO];
      estado.contexto[c.clave] = boton.dataset.opcion === '' ? null : boton.dataset.opcion!;
    }
    // Pequeña pausa para que se vea la elección antes de pasar.
    window.setTimeout(() => ir(estado.paso + 1), 300);
  });

  function pintarPregunta() {
    delete opciones.dataset.bloqueado;
    const k = estado.paso - PASO.PRIMERA;
    if (estado.paso <= ULTIMA_PREGUNTA) {
      const p = PREGUNTAS[k];
      tituloPregunta.textContent = p.pregunta;
      ayudaPregunta.textContent = '';
      ayudaPregunta.hidden = true;
      opciones.className = 'test-opciones dos';
      opciones.innerHTML = p.opciones.map((o) => `<button type="button" class="test-opcion" data-opcion="${o.letra}" aria-pressed="${estado.respuestas[k] === o.letra}">
        <span class="test-opcion-icono">${icono(o.icono)}</span><span>${escapar(o.texto)}</span></button>`).join('');
    } else {
      const c = CONTEXTO[estado.paso - PRIMER_CONTEXTO];
      tituloPregunta.textContent = c.pregunta;
      ayudaPregunta.textContent = c.ayuda;
      ayudaPregunta.hidden = false;
      const elegido = estado.contexto[c.clave];
      opciones.className = `test-opciones ${c.columnas === 3 ? 'tres compacta' : 'dos'}`;
      opciones.innerHTML = c.opciones.map((o) => `<button type="button" class="test-opcion${o.icono ? '' : ' sin-icono'}" data-opcion="${o.valor ?? ''}" aria-pressed="${elegido !== undefined && elegido === o.valor}">
        ${o.icono ? `<span class="test-opcion-icono">${icono(o.icono)}</span>` : ''}<span>${escapar(o.texto)}</span></button>`).join('');
    }
    const n = estado.paso - PASO.PRIMERA + 1;
    cuenta.textContent = `Pregunta ${n} de ${TOTAL_PREGUNTAS}`;
    barra.style.width = `${Math.round(((n - 1) / TOTAL_PREGUNTAS) * 100)}%`;
  }

  // --- Navegación entre pasos ------------------------------------------------
  function ir(paso: number) {
    estado.paso = paso;
    const fase = paso <= PASO.CONTACTO ? String(paso) : paso < ANALISIS ? 'pregunta' : paso === ANALISIS ? 'analisis' : 'resultado';
    pasos.forEach((p) => { p.hidden = p.dataset.paso !== fase; });
    progreso.hidden = !(paso >= PASO.PRIMERA && paso < ANALISIS);
    volver.hidden = !(paso > PASO.NOMBRE && paso < ANALISIS);
    if (paso === PASO.CONTACTO) {
      $('[data-saludo]').textContent = `Un último paso, ${estado.datos.nombre.split(' ')[0]}`;
      campo('email').value = estado.datos.email;
      campo('telefono').value = estado.datos.telefono;
      validarContacto();
    }
    if (paso >= PASO.PRIMERA && paso < ANALISIS) pintarPregunta();
    if (paso === ANALISIS) analizar();
    if (paso < ANALISIS) guardar();
    // Lleva la vista y el foco al test (útil con teclado y en celular).
    raiz.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    const foco = raiz.querySelector<HTMLElement>(`[data-paso="${fase}"] input, [data-paso="${fase}"] h2, [data-paso="${fase}"] [data-pregunta]`);
    foco?.focus({ preventScroll: true });
  }
  volver.addEventListener('click', () => { if (estado.paso > PASO.NOMBRE && estado.paso < ANALISIS) ir(estado.paso - 1); });

  // --- Análisis y resultado --------------------------------------------------
  async function analizar() {
    const frase = $('[data-frase]');
    let f = 0;
    frase.textContent = FRASES_ANALISIS[0];
    const reloj = window.setInterval(() => { f = (f + 1) % FRASES_ANALISIS.length; frase.textContent = FRASES_ANALISIS[f]; }, 1300);
    const perfil = Object.fromEntries(LETRAS.map((l) => [l, 0])) as Record<Letra, number>;
    Object.values(estado.respuestas).forEach((l) => { perfil[l] += 1; });
    const inicio = Date.now();
    try {
      const pedir = (nivel: string | null | undefined) => rpc<Recomendada[]>('recomendar_carreras', {
        p_puntajes: perfil, p_departamento: estado.contexto.departamento ?? null, p_modalidad: estado.contexto.modalidad ?? null,
        p_gestion: estado.contexto.gestion ?? null, p_nivel: nivel ?? null, p_limite: 6,
      });
      let recomendadas = await pedir(estado.contexto.nivel);
      if (!recomendadas.length) recomendadas = await pedir(null);
      await new Promise((r) => setTimeout(r, Math.max(0, 1800 - (Date.now() - inicio))));
      mostrarResultado(perfil, recomendadas);
      // Se guarda en segundo plano: si falla, el resultado igual se ve.
      guardarResultado({
        ...estado.datos, telefono: estado.datos.telefono || null,
        respuestas: estado.respuestas, contexto: estado.contexto, perfil,
        recomendadas: recomendadas.map((r) => ({ carrera: r.carrera, institucion: r.institucion, departamento: r.departamento })),
      }).catch(() => {});
      try { sessionStorage.removeItem(BORRADOR); } catch { /* nada */ }
    } catch {
      $('[data-error]').hidden = false;
    } finally {
      window.clearInterval(reloj);
    }
  }
  $('[data-reintentar]').addEventListener('click', () => { $('[data-error]').hidden = true; analizar(); });

  function mostrarResultado(perfil: Record<Letra, number>, recomendadas: Recomendada[]) {
    const orden = [...LETRAS].sort((a, b) => perfil[b] - perfil[a]);
    const [primera, segunda] = orden;
    const total = PREGUNTAS.length;
    $('[data-titulo-resultado]').textContent = `¡Listo, ${estado.datos.nombre.split(' ')[0]}!`;
    $('[data-perfil-nombre]').textContent = perfil[segunda] > 0 ? `${DIMENSIONES[primera].nombre} + ${DIMENSIONES[segunda].nombre}` : DIMENSIONES[primera].nombre;
    $('[data-perfil-texto]').textContent = `${DIMENSIONES[primera].descripcion} ${perfil[segunda] > 0 ? `Además, ${DIMENSIONES[segunda].descripcion.charAt(0).toLowerCase()}${DIMENSIONES[segunda].descripcion.slice(1)}` : ''}`;
    $('[data-perfil-barras]').innerHTML = orden.map((l, k) => `<div class="flex min-w-0 items-center gap-2 sm:gap-3">
      <span class="grid size-9 shrink-0 place-items-center rounded-xl font-black ${k < 2 ? 'bg-violeta text-white' : 'bg-white/10 text-white'}">${l}</span>
      <span class="w-[6.5rem] shrink-0 truncate text-sm font-semibold text-white sm:w-28">${DIMENSIONES[l].nombre}</span>
      <span class="h-2.5 min-w-8 flex-1 overflow-hidden rounded-full bg-white/10"><span class="block h-full rounded-full bg-linear-to-r from-azul to-rojo" style="width:${Math.round((perfil[l] / total) * 100)}%"></span></span>
      <span class="w-11 shrink-0 text-right text-xs font-bold tabular-nums text-white/70">${Math.round((perfil[l] / total) * 100)}%</span></div>`).join('');
    $('[data-recomendadas]').innerHTML = recomendadas.length
      ? recomendadas.map((r, i) => tarjetaCarrera(r, perfil, i === 0)).join('')
      : '<p class="vacio sm:col-span-2">Uy, con lo que elegiste no encontramos carreras. Probá de nuevo y marcá «Me da lo mismo» en alguna pregunta: así te mostramos más opciones.</p>';
    ir(RESULTADO);
  }

  $('[data-repetir]').addEventListener('click', () => {
    const datos = estado.datos;
    estado = { ...nuevoEstado(), datos };
    ir(PASO.PRIMERA);
  });

  // Arranque: si había un avance guardado, se retoma.
  nombre.value = estado.datos.nombre;
  apellido.value = estado.datos.apellido;
  validarNombre();
  pasos.forEach((p) => { p.hidden = true; });
  const fase = estado.paso <= PASO.CONTACTO ? String(estado.paso) : 'pregunta';
  if (estado.paso === PASO.NOMBRE) {
    $(`[data-paso="${fase}"]`).hidden = false;
    progreso.hidden = true;
    volver.hidden = true;
  } else {
    $('[data-retomado]').hidden = false;
    ir(estado.paso);
  }
}
