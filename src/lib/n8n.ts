// Reenvía un lead al webhook de n8n (que lo guarda en Google Sheets y, más adelante, en Bitrix24).
// SOLO SE USA EN EL SERVIDOR (endpoint /api/lead/): la clave nunca llega al navegador.
// Variables en .env (sin PUBLIC_):
//   N8N_LEADS_URL    URL de producción del webhook de n8n (la que muestra el nodo Webhook)
//   N8N_LEADS_TOKEN  valor del header Authorization configurado en n8n: "Bearer …"

const variable = (nombre: string): string =>
  ((import.meta.env as Record<string, string | undefined>)[nombre] ?? process.env[nombre] ?? '').trim();

/** true si el .env tiene configurado el webhook de n8n. */
export const n8nConfigurado = (): boolean => Boolean(variable('N8N_LEADS_URL') && variable('N8N_LEADS_TOKEN'));

/** Envía el lead con el formato que espera el nodo «Normalizar Lead» de n8n. */
export async function enviarAN8n(lead: Record<string, string>): Promise<void> {
  const url = variable('N8N_LEADS_URL');
  const token = variable('N8N_LEADS_TOKEN').replace(/^"|"$/g, '');
  const respuesta = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: token.startsWith('Bearer ') ? token : `Bearer ${token}`,
    },
    body: JSON.stringify(lead),
    signal: AbortSignal.timeout(15_000),
  });
  if (!respuesta.ok) {
    const texto = await respuesta.text().catch(() => '');
    const pista = respuesta.status === 404
      ? ' (¿el workflow está publicado en n8n?)'
      : respuesta.status === 403 || respuesta.status === 401 ? ' (revisá N8N_LEADS_TOKEN)' : '';
    throw new Error(`n8n respondió ${respuesta.status}${pista}: ${texto.slice(0, 300)}`);
  }
}
