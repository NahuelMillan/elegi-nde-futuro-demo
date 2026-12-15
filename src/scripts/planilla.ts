// Envía una copia del lead al endpoint /api/lead/, que lo agrega a Google Sheets.
// Va en segundo plano: si falla, el formulario igual muestra su mensaje de éxito.
export function registrarEnPlanilla(
  tabla: string,
  fila: Record<string, unknown>,
  extra: Record<string, string> = {},
): void {
  fetch('/api/lead/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tabla, fila, extra: { url: location.href, ...extra } }),
    keepalive: true,
  })
    .then(async (r) => { if (!r.ok) console.warn('[planilla]', r.status, await r.text()); })
    .catch((e) => console.warn('[planilla]', e));
}
