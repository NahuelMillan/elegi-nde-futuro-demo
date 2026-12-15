// Envía los formularios a Supabase (tablas solicitudes_informacion y mensajes_contacto)
// y una copia a Google Sheets a través de /api/lead/ (ver src/pages/api/lead.ts).
// La conexión está en src/data/supabase.ts. La clave pública solo puede ENVIAR filas, no leerlas.
import { SUPABASE_CLAVE_PUBLICA as CLAVE_ANON, SUPABASE_URL as URL_SUPABASE } from '../data/supabase';
import { registrarEnPlanilla } from './planilla';

type Fila = Record<string, string | number | boolean | null>;

/** Convierte los campos del formulario en una fila: casillas → boolean, vacíos → null, `data-numero` → número. */
function filaDe(formulario: HTMLFormElement): Fila {
  const fila: Fila = {};
  for (const campo of formulario.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('[name]')) {
    if (campo.closest('[hidden]') && !(campo instanceof HTMLInputElement && campo.type === 'hidden')) continue;
    if (campo.dataset.extra !== undefined) continue;
    if (campo instanceof HTMLInputElement && campo.type === 'checkbox') fila[campo.name] = campo.checked;
    else if (campo instanceof HTMLInputElement && campo.type === 'radio') { if (campo.checked) fila[campo.name] = campo.value; }
    else fila[campo.name] = campo.value.trim() === '' ? null : campo.dataset.numero !== undefined ? Number(campo.value) : campo.value.trim();
  }
  return fila;
}

async function enviar(tabla: string, fila: Fila): Promise<'enviado' | 'demo'> {
  if (!URL_SUPABASE || !CLAVE_ANON) return 'demo';
  const respuesta = await fetch(`${URL_SUPABASE}/rest/v1/${tabla}`, {
    method: 'POST',
    headers: { apikey: CLAVE_ANON, Authorization: `Bearer ${CLAVE_ANON}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify(fila),
  });
  if (!respuesta.ok) throw new Error(await respuesta.text());
  return 'enviado';
}

/** Datos legibles para la planilla que no van a Supabase: nombre de la institución y carrera escrita. */
function extrasDe(formulario: HTMLFormElement): Record<string, string> {
  const extras: Record<string, string> = {};
  const institucion = formulario.querySelector<HTMLSelectElement>('[data-institucion]');
  if (institucion?.value) extras.institucion = institucion.selectedOptions[0]?.text.trim() ?? '';
  const carrera = formulario.querySelector<HTMLInputElement>('[name="carrera"]')?.value.trim();
  if (carrera) extras.carrera = carrera;
  return extras;
}

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

/** Mensaje claro, en castellano, para el primer problema de un campo. */
function mensajeDe(campo: Control): string {
  const v = campo.validity;
  if (v.valueMissing) {
    if (campo instanceof HTMLInputElement && campo.type === 'checkbox') return 'Marcá esta casilla para continuar.';
    if (campo instanceof HTMLSelectElement) return 'Elegí una opción.';
    return 'Este dato es obligatorio.';
  }
  if (v.typeMismatch && campo.type === 'email') return 'Revisá el correo: debería verse como nombre@correo.com.';
  if (v.tooShort) return `Escribí al menos ${(campo as HTMLInputElement).minLength} caracteres.`;
  if (v.tooLong) return `Usá como máximo ${(campo as HTMLInputElement).maxLength} caracteres.`;
  return campo.validationMessage;
}

/** Muestra o borra el error de un campo, debajo de él y enlazado con aria-describedby. */
function marcarError(campo: Control, mensaje: string | null): void {
  const id = `error-${campo.name}`;
  let nota = document.getElementById(id);
  if (!mensaje) {
    nota?.remove();
    campo.removeAttribute('aria-invalid');
    campo.removeAttribute('aria-describedby');
    return;
  }
  if (!nota) {
    nota = document.createElement('p');
    nota.id = id;
    nota.className = 'error-campo';
    (campo.closest('label') ?? campo).insertAdjacentElement('afterend', nota);
  }
  nota.textContent = mensaje;
  campo.setAttribute('aria-invalid', 'true');
  campo.setAttribute('aria-describedby', id);
}

/** Valida todo el formulario; devuelve el primer campo con problemas (o null si está bien). */
function validar(formulario: HTMLFormElement): Control | null {
  let primero: Control | null = null;
  formulario.querySelectorAll<Control>('input, select, textarea').forEach((campo) => {
    if (!campo.name || campo.closest('[hidden]')) return;
    const ok = campo.checkValidity();
    marcarError(campo, ok ? null : mensajeDe(campo));
    if (!ok && !primero) primero = campo;
  });
  return primero;
}

/** Conecta un `<form data-tabla="…">`. `preparar` puede ajustar la fila antes de enviarla. */
export function iniciarFormulario(formulario: HTMLFormElement, preparar?: (fila: Fila, formulario: HTMLFormElement) => Fila): void {
  const estado = formulario.querySelector<HTMLElement>('[data-estado]')!;
  const boton = formulario.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const mostrar = (texto: string, tipo: 'ok' | 'error' | 'demo') => {
    estado.hidden = false;
    estado.textContent = texto;
    estado.className = tipo === 'error' ? 'aviso !bg-red-50 !text-red-800 !outline-red-200' : tipo === 'demo' ? 'aviso' : 'aviso !bg-emerald-50 !text-emerald-800 !outline-emerald-200';
  };

  // Un campo con error se corrige en vivo: el mensaje desaparece apenas el dato es válido.
  formulario.addEventListener('input', (e) => {
    const campo = e.target as Control;
    if (campo.getAttribute('aria-invalid') && campo.checkValidity()) marcarError(campo, null);
  });
  formulario.addEventListener('change', (e) => {
    const campo = e.target as Control;
    if (campo.getAttribute('aria-invalid') && campo.checkValidity()) marcarError(campo, null);
  });

  formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const conError = validar(formulario);
    if (conError) {
      conError.focus();
      mostrar('Revisá los campos marcados en rojo.', 'error');
      return;
    }
    estado.hidden = true;
    boton.disabled = true;
    try {
      let fila = filaDe(formulario);
      if (preparar) fila = preparar(fila, formulario);
      const resultado = await enviar(formulario.dataset.tabla!, fila);
      registrarEnPlanilla(formulario.dataset.tabla!, fila, extrasDe(formulario));
      if (resultado === 'demo') mostrar('Demo: el formulario está completo, pero todavía no está conectado a la base de datos, así que no se envió.', 'demo');
      else { mostrar(formulario.dataset.gracias ?? '¡Listo! Recibimos tu mensaje.', 'ok'); formulario.reset(); }
    } catch {
      mostrar('No pudimos enviarlo. Revisá los datos y probá de nuevo en unos minutos.', 'error');
    } finally {
      boton.disabled = false;
    }
  });
}

/** Muestra un bloque `[data-si="campo"]` solo cuando la casilla o la opción `campo` está marcada. */
export function conectarCondicionales(formulario: HTMLFormElement): void {
  const actualizar = () => {
    formulario.querySelectorAll<HTMLElement>('[data-si]').forEach((bloque) => {
      const [nombre, valor] = bloque.dataset.si!.split('=');
      const campos = [...formulario.querySelectorAll<HTMLInputElement>(`[name="${nombre}"]`)];
      const visible = campos.some((c) => (valor ? c.checked && c.value === valor : c.checked));
      bloque.hidden = !visible;
      bloque.querySelectorAll<HTMLInputElement>('[data-requerido]').forEach((c) => { c.required = visible; });
    });
  };
  formulario.addEventListener('change', actualizar);
  actualizar();
}
