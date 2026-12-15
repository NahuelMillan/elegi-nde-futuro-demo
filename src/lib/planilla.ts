// Escribe leads en Google Sheets con una cuenta de servicio de Google.
// SOLO SE USA EN EL SERVIDOR (endpoint /api/lead/): la clave privada nunca llega al navegador.
// Variables en .env (sin PUBLIC_):
//   GOOGLE_SA_EMAIL        correo de la cuenta de servicio (…@….iam.gserviceaccount.com)
//   GOOGLE_SA_PRIVATE_KEY  clave privada del JSON de la cuenta, entre comillas, con \n
//   SHEETS_LEADS_ID        ID de la planilla (lo que va entre /d/ y /edit en la URL)
import { createSign } from 'node:crypto';

/** Orden de las columnas de la planilla (fila 1). */
export const COLUMNAS = [
  'fecha', 'origen', 'nombre', 'email', 'telefono', 'mensaje', 'tema_consulta', 'perfil_riasec',
  'carreras_interes', 'carrera', 'institucion', 'profesion', 'url_origen', 'id_evento', 'id_bitrix',
] as const;
export type Columna = (typeof COLUMNAS)[number];
export type FilaPlanilla = Partial<Record<Columna, string>>;

const variable = (nombre: string): string =>
  ((import.meta.env as Record<string, string | undefined>)[nombre] ?? process.env[nombre] ?? '').trim();

function configuracion() {
  const email = variable('GOOGLE_SA_EMAIL');
  const clave = variable('GOOGLE_SA_PRIVATE_KEY').replace(/^"|"$/g, '').replace(/\\n/g, '\n');
  const planilla = variable('SHEETS_LEADS_ID');
  if (!email || !clave || !planilla) {
    throw new Error('Faltan GOOGLE_SA_EMAIL, GOOGLE_SA_PRIVATE_KEY o SHEETS_LEADS_ID en el archivo .env');
  }
  return { email, clave, planilla };
}

const base64url = (texto: string | Buffer) =>
  Buffer.from(texto).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

// El token de Google dura 1 hora: se reutiliza mientras no venza.
let cache: { token: string; vence: number } | null = null;

async function tokenDeAcceso(email: string, clave: string): Promise<string> {
  if (cache && cache.vence > Date.now() + 60_000) return cache.token;
  const ahora = Math.floor(Date.now() / 1000);
  const cabecera = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const datos = base64url(JSON.stringify({
    iss: email,
    scope: 'https://www.googleapis.com/auth/spreadsheets',
    aud: 'https://oauth2.googleapis.com/token',
    iat: ahora,
    exp: ahora + 3600,
  }));
  const firma = base64url(createSign('RSA-SHA256').update(`${cabecera}.${datos}`).sign(clave));

  const respuesta = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${cabecera}.${datos}.${firma}`,
    }),
  });
  if (!respuesta.ok) throw new Error(`Google rechazó la cuenta de servicio: ${await respuesta.text()}`);
  const json = (await respuesta.json()) as { access_token: string; expires_in: number };
  cache = { token: json.access_token, vence: Date.now() + json.expires_in * 1000 };
  return json.access_token;
}

/** Agrega una fila al final de la primera hoja de la planilla. */
export async function agregarFila(fila: FilaPlanilla): Promise<void> {
  const { email, clave, planilla } = configuracion();
  const token = await tokenDeAcceso(email, clave);
  const valores = COLUMNAS.map((c) => fila[c] ?? '');
  // RAW: lo que escribe el usuario nunca se interpreta como fórmula.
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${planilla}/values/A1:append`
    + '?valueInputOption=RAW&insertDataOption=INSERT_ROWS';
  const respuesta = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ values: [valores] }),
  });
  if (!respuesta.ok) throw new Error(`Google Sheets no aceptó la fila: ${await respuesta.text()}`);
}
