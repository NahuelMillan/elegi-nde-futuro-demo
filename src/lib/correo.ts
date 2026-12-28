// Correos con Resend (https://resend.com). SOLO SE USA EN EL SERVIDOR (endpoint /api/lead/): la clave nunca llega al navegador.
// Variables de entorno (en Hostinger: Variables de entorno; en local: .env):
//   RESEND_API_KEY      clave de la API de Resend (re_…)
//   RESEND_FROM         remitente con dominio verificado en Resend, ej.: Elige Tu Futuro Paraguay <hola@eligetufuturo.com.py>
//   RESEND_REPLY_TO     (opcional) correo al que llegan las respuestas del estudiante
//   LEADS_AVISO_EMAIL   (opcional) si existe, también te llega un aviso con los datos de cada lead nuevo
// Si falta RESEND_API_KEY o RESEND_FROM no se envía nada y el lead se guarda igual.

const variable = (nombre: string): string =>
  ((import.meta.env as Record<string, string | undefined>)[nombre] ?? process.env[nombre] ?? '').trim().replace(/^"|"$/g, '');

export const correoConfigurado = (): boolean => Boolean(variable('RESEND_API_KEY') && variable('RESEND_FROM'));

const escapar = (t: string): string =>
  t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const SITIO = 'https://eligetufuturo.com.py';

async function enviar(para: string, asunto: string, html: string, texto: string): Promise<void> {
  const replyTo = variable('RESEND_REPLY_TO');
  const respuesta = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${variable('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: variable('RESEND_FROM'), to: [para], subject: asunto, html, text: texto, ...(replyTo ? { reply_to: replyTo } : {}) }),
  });
  if (!respuesta.ok) throw new Error(`Resend ${respuesta.status}: ${await respuesta.text()}`);
}

function plantilla(titulo: string, parrafos: string[], boton?: { texto: string; href: string }): string {
  return `<!doctype html><html lang="es"><body style="margin:0;background:#f3f2ff;font-family:Arial,Helvetica,sans-serif;color:#1d1a4d">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:18px;overflow:hidden">
      <tr><td style="background:#161766;padding:22px 28px;color:#ffffff;font-size:18px;font-weight:bold">Elige Tu Futuro Paraguay</td></tr>
      <tr><td style="padding:28px">
        <h1 style="margin:0 0 16px;font-size:22px;color:#161766">${titulo}</h1>
        ${parrafos.map((p) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.55">${p}</p>`).join('')}
        ${boton ? `<p style="margin:22px 0 6px"><a href="${boton.href}" style="display:inline-block;background:#e0123c;color:#ffffff;text-decoration:none;font-weight:bold;padding:13px 22px;border-radius:12px">${boton.texto}</a></p>` : ''}
      </td></tr>
      <tr><td style="padding:18px 28px;background:#f7f7fb;font-size:12px;color:#6b6990">Recibiste este correo porque dejaste tus datos en <a href="${SITIO}" style="color:#3b3fd8">eligetufuturo.com.py</a>. Si no fuiste vos, podés ignorarlo.</td></tr>
    </table>
  </td></tr></table></body></html>`;
}

export interface DatosLead {
  tipo: 'solicitud' | 'test';
  nombre: string;
  email: string;
  telefono?: string;
  carrera?: string;
  institucion?: string;
  carrerasInteres?: string;
  perfil?: string;
  urlOrigen?: string;
}

/** Correo al estudiante confirmando que recibimos su solicitud o su test. */
export async function confirmarAlEstudiante(d: DatosLead): Promise<void> {
  const nombre = escapar(d.nombre.split(' ')[0] || 'Hola');
  if (d.tipo === 'solicitud') {
    const que = [d.carrera && `<strong>${escapar(d.carrera)}</strong>`, d.institucion && `en <strong>${escapar(d.institucion)}</strong>`].filter(Boolean).join(' ');
    await enviar(
      d.email,
      'Recibimos tu solicitud · Elige Tu Futuro Paraguay',
      plantilla(`¡Hola, ${nombre}!`, [
        `Recibimos tu pedido de información${que ? ` sobre ${que}` : ''}.`,
        'En los próximos días te vamos a contactar por correo, teléfono o WhatsApp con información sobre requisitos de ingreso, costos y becas. Es gratis y no te compromete a nada.',
        'Mientras tanto, si todavía no lo hiciste, probá el test vocacional: en pocos minutos te muestra carreras que van con vos.',
      ], { texto: 'Hacer el test vocacional', href: `${SITIO}/herramientas/test-vocacional/` }),
      `¡Hola, ${d.nombre}! Recibimos tu pedido de información${d.carrera ? ` sobre ${d.carrera}` : ''}${d.institucion ? ` en ${d.institucion}` : ''}. En los próximos días te vamos a contactar con información sobre requisitos, costos y becas. ${SITIO}`,
    );
  } else {
    const carreras = (d.carrerasInteres ?? '').split(',').map((c) => c.trim()).filter(Boolean).slice(0, 5);
    await enviar(
      d.email,
      'Tu resultado del test vocacional · Elige Tu Futuro Paraguay',
      plantilla(`¡Hola, ${nombre}! Este es tu resultado`, [
        d.perfil ? `Tu perfil vocacional es <strong>${escapar(d.perfil)}</strong>.` : 'Gracias por hacer el test vocacional.',
        carreras.length ? `Carreras que van con vos: ${carreras.map((c) => `<strong>${escapar(c)}</strong>`).join(', ')}.` : '',
        'Si querés, te contactamos con información de las universidades e institutos que las dictan: requisitos, costos y becas. Solo tenés que pedirla en la página de cada carrera.',
      ].filter(Boolean), { texto: 'Ver dónde estudiarlas', href: `${SITIO}/estudiar/` }),
      `¡Hola, ${d.nombre}! ${d.perfil ? `Tu perfil vocacional es ${d.perfil}. ` : ''}${carreras.length ? `Carreras que van con vos: ${carreras.join(', ')}. ` : ''}Mirá dónde estudiarlas: ${SITIO}/estudiar/`,
    );
  }
}

/** Aviso interno con los datos del lead (solo si LEADS_AVISO_EMAIL está configurado). */
export async function avisarLeadNuevo(d: DatosLead): Promise<void> {
  const para = variable('LEADS_AVISO_EMAIL');
  if (!para) return;
  const filas: [string, string | undefined][] = [
    ['Tipo', d.tipo === 'solicitud' ? 'Pidió información' : 'Test vocacional'], ['Nombre', d.nombre], ['Correo', d.email],
    ['Teléfono', d.telefono], ['Carrera', d.carrera], ['Institución', d.institucion], ['Carreras de interés', d.carrerasInteres],
    ['Perfil', d.perfil], ['Página', d.urlOrigen],
  ];
  const visibles = filas.filter(([, v]) => v);
  await enviar(
    para,
    `Lead nuevo: ${d.nombre}${d.carrera ? ` · ${d.carrera}` : ''}`,
    plantilla('Lead nuevo', [visibles.map(([k, v]) => `<strong>${k}:</strong> ${escapar(v!)}`).join('<br>')]),
    visibles.map(([k, v]) => `${k}: ${v}`).join('\n'),
  );
}
