// Recibe un lead de la página (solicitud, test o contacto).
// Si el .env tiene N8N_LEADS_URL y N8N_LEADS_TOKEN, lo reenvía al webhook de n8n (que lo guarda en la planilla).
// Si no, lo escribe directo en Google Sheets con la cuenta de servicio (GOOGLE_SA_*).
// Corre en el servidor (no se genera estática): en localhost con `npm run dev` y en Hostinger dentro del servidor Node.
import type { APIRoute } from 'astro';
import { agregarFila, type FilaPlanilla } from '../../lib/planilla';
import { enviarAN8n, n8nConfigurado } from '../../lib/n8n';
import { avisarLeadNuevo, confirmarAlEstudiante, correoConfigurado, type DatosLead } from '../../lib/correo';

/** Clave de origen que entiende el nodo «Normalizar Lead» de n8n. */
const ORIGEN_N8N = {
  solicitudes_informacion: 'solicitud_institucion',
  resultados_test: 'test_vocacional',
  mensajes_contacto: 'contacto_web',
} as const;

export const prerender = false;

const TABLAS = ['solicitudes_informacion', 'mensajes_contacto', 'resultados_test'] as const;
type Tabla = (typeof TABLAS)[number];

const ORIGENES: Record<Tabla, string> = {
  solicitudes_informacion: 'Pidió información a una universidad o instituto',
  resultados_test: 'Test vocacional',
  mensajes_contacto: 'Formulario de contacto',
};

const RIASEC: Record<string, string> = {
  R: 'Realista', I: 'Investigativo', A: 'Artístico', S: 'Social', E: 'Emprendedor', C: 'Convencional',
};

/** Casillas obligatorias de cada formulario: las mismas que exige Supabase (05_contenido_esquema.sql y 07_test_vocacional.sql). */
const CONSENTIMIENTOS: Record<Tabla, readonly string[]> = {
  solicitudes_informacion: ['acepta_privacidad', 'acepta_contacto'],
  resultados_test: ['acepta_terminos'],
  mensajes_contacto: ['acepta_privacidad'],
};

/** Motivo por el que falta el consentimiento, o null si está completo. Solo vale `true`, no "true" ni 1. */
function consentimientoFaltante(tabla: Tabla, f: Record<string, unknown>): string | null {
  if (CONSENTIMIENTOS[tabla].some((casilla) => f[casilla] !== true)) return 'Falta aceptar las condiciones del formulario';
  // El formulario de contacto no pregunta la edad.
  if (tabla !== 'mensajes_contacto' && f.es_menor !== false && f.autorizacion_tutor !== true) {
    return 'Falta la autorización de la madre, el padre o el tutor';
  }
  return null;
}

/** Texto limpio y con largo máximo; cualquier otro tipo queda vacío. */
const texto = (v: unknown, max = 500): string =>
  typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max)
  : typeof v === 'number' ? String(v) : '';

const respuesta = (status: number, mensaje: string) =>
  new Response(JSON.stringify({ ok: status === 200, mensaje }), {
    status, headers: { 'Content-Type': 'application/json' },
  });

/** "Investigativo + Social (IS)" a partir de los puntajes del test. */
function perfilDe(perfil: unknown): string {
  if (!perfil || typeof perfil !== 'object') return '';
  const top = Object.entries(perfil as Record<string, number>)
    .filter(([l, n]) => RIASEC[l] && Number(n) > 0)
    .sort((a, b) => Number(b[1]) - Number(a[1]) || a[0].localeCompare(b[0]))
    .slice(0, 2)
    .map(([l]) => l);
  return top.length ? `${top.map((l) => RIASEC[l]).join(' + ')} (${top.join('')})` : '';
}

const fechaParaguay = () =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Asuncion', dateStyle: 'short', timeStyle: 'short' })
    .format(new Date());

export const POST: APIRoute = async ({ request }) => {
  let cuerpo: { tabla?: string; fila?: Record<string, unknown>; extra?: Record<string, unknown> };
  try {
    cuerpo = await request.json();
  } catch {
    return respuesta(400, 'JSON inválido');
  }

  const tabla = cuerpo.tabla as Tabla;
  if (!TABLAS.includes(tabla)) return respuesta(400, 'Formulario no reconocido');
  const f = cuerpo.fila ?? {};
  const extra = cuerpo.extra ?? {};

  // Sin consentimiento no se guarda ni se reenvía nada (RF-13, CA-14).
  const faltante = consentimientoFaltante(tabla, f);
  if (faltante) return respuesta(400, faltante);

  const email = texto(f.email, 200).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return respuesta(400, 'Correo inválido');

  const fila: FilaPlanilla = {
    fecha: fechaParaguay(),
    origen: ORIGENES[tabla],
    nombre: texto(f.nombre, 120),
    email,
    telefono: texto(f.telefono, 30),
    url_origen: /^https?:\/\//.test(texto(extra.url, 300)) ? texto(extra.url, 300) : '',
    id_evento: crypto.randomUUID(),
  };

  if (tabla === 'solicitudes_informacion') {
    const mensaje = typeof f.mensaje === 'string' ? f.mensaje : '';
    fila.carrera = texto(extra.carrera, 200) || texto(mensaje.match(/^Carrera: (.+)$/m)?.[1], 200);
    fila.mensaje = texto(mensaje.replace(/^Carrera: .*\n?/, ''), 800);
    fila.institucion = texto(extra.institucion, 200);
    fila.tema_consulta = texto(f.situacion, 100);
  } else if (tabla === 'mensajes_contacto') {
    fila.mensaje = texto(f.mensaje, 2000);
    fila.tema_consulta = texto(f.tipo, 100);
    fila.institucion = texto(f.organizacion, 200);
  } else {
    fila.nombre = texto(`${texto(f.nombre, 80)} ${texto(f.apellido, 80)}`, 160);
    fila.perfil_riasec = perfilDe(f.perfil);
    const recomendadas = Array.isArray(f.recomendadas) ? (f.recomendadas as Record<string, unknown>[]) : [];
    fila.carreras_interes = texto(recomendadas.map((r) => texto(r.carrera, 120)).filter(Boolean).join(', '), 800);
    fila.carrera = texto(recomendadas[0]?.carrera, 200);
    fila.institucion = texto(recomendadas[0]?.institucion, 200);
  }

  let errorPlanilla: string | null = null;
  try {
    if (n8nConfigurado()) {
      await enviarAN8n({
        idEvento: fila.id_evento ?? '',
        origen: ORIGEN_N8N[tabla],
        fecha: new Date().toISOString(),
        nombre: fila.nombre ?? '',
        email: fila.email ?? '',
        telefono: fila.telefono ?? '',
        mensaje: fila.mensaje ?? '',
        temaConsulta: fila.tema_consulta ?? '',
        perfilRiasec: fila.perfil_riasec ?? '',
        carrerasInteres: fila.carreras_interes ?? '',
        carrera: fila.carrera ?? '',
        institucion: fila.institucion ?? '',
        urlOrigen: fila.url_origen ?? '',
      });
    } else {
      await agregarFila(fila);
    }
  } catch (error) {
    console.error('[api/lead]', error);
    // En localhost (npm run dev) se muestra el motivo exacto; en producción, solo un mensaje genérico.
    const detalle = import.meta.env.DEV && error instanceof Error ? ` · ${error.message}` : '';
    errorPlanilla = `No se pudo guardar en la planilla${detalle}`;
  }

  // Correos con Resend: confirmación al estudiante y aviso interno. El lead ya quedó en Supabase (lo guarda el
  // navegador), así que se envían aunque falle la copia a la planilla; si fallan los correos, no se pierde nada.
  if (correoConfigurado() && tabla !== 'mensajes_contacto') {
    const datos: DatosLead = {
      tipo: tabla === 'resultados_test' ? 'test' : 'solicitud',
      nombre: fila.nombre ?? '', email: fila.email ?? '', telefono: fila.telefono, carrera: fila.carrera,
      institucion: fila.institucion, carrerasInteres: fila.carreras_interes, perfil: fila.perfil_riasec, urlOrigen: fila.url_origen,
    };
    const resultados = await Promise.allSettled([confirmarAlEstudiante(datos), avisarLeadNuevo(datos)]);
    resultados.forEach((r) => { if (r.status === 'rejected') console.error('[api/lead] correo', r.reason); });
  }
  return errorPlanilla ? respuesta(502, errorPlanilla) : respuesta(200, 'Registrado');
};
