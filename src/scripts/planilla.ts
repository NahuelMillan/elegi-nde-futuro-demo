// Envía una copia del lead al endpoint /api/lead/, que lo agrega a Google Sheets.
// Va en segundo plano: si falla, el formulario igual muestra su mensaje de éxito.
// También avisa a Google Analytics (evento generate_lead) y a Microsoft Clarity que hubo un lead.

type Medidores = { gtag?: (...a: unknown[]) => void; clarity?: (...a: unknown[]) => void };

/** Evento de conversión: tipo de formulario y página de origen. Sin datos personales. */
function marcarLead(tabla: string, fila: Record<string, unknown>): void {
  const w = window as unknown as Medidores;
  const tipo = tabla === 'resultados_test' ? 'test_vocacional' : tabla === 'mensajes_contacto' ? 'contacto' : 'solicitud_informacion';
  try {
    w.gtag?.('event', 'generate_lead', { tipo_lead: tipo, pagina_origen: location.pathname, institucion_codigo: fila.institucion_codigo ?? undefined });
    w.clarity?.('event', `lead_${tipo}`);
    w.clarity?.('set', 'lead', tipo);
  } catch { /* la medición nunca debe romper el formulario */ }
}
export function registrarEnPlanilla(
  tabla: string,
  fila: Record<string, unknown>,
  extra: Record<string, string> = {},
): void {
  marcarLead(tabla, fila);
  fetch('/api/lead/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tabla, fila, extra: { url: location.href, ...extra } }),
    keepalive: true,
  })
    .then(async (r) => { if (!r.ok) console.warn('[planilla]', r.status, await r.text()); })
    .catch((e) => console.warn('[planilla]', e));
}
