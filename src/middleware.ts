// Protección de las rutas que corren en el servidor (hoy, /api/lead/) en Hostinger.
// 1) Límite de envíos: como máximo 10 POST por minuto por IP en /api/ (RNF-03). El 11.º responde 429.
// 2) Cabeceras de seguridad (HSTS, CSP y demás) en toda respuesta que pasa por el servidor.
// Límite conocido: el middleware no corre en las páginas prerenderizadas (casi todo el sitio);
// para ellas hay que agregar las cabeceras en el servidor o en el panel de Hostinger.
import { defineMiddleware } from 'astro:middleware';

const VENTANA_MS = 60_000;
const MAX_POST = 10;
const envios = new Map<string, number[]>();

const SUPABASE = 'https://upchxnzlqdrhujcguovq.supabase.co';
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https:",
  "font-src 'self' data:",
  `connect-src 'self' ${SUPABASE}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

const CABECERAS: Record<string, string> = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'Content-Security-Policy': CSP,
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

/** IP del visitante: Hostinger la pasa en x-forwarded-for (la primera es la del cliente). */
function ipDe(request: Request, clientAddress: () => string): string {
  const reenviada = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (reenviada) return reenviada;
  try { return clientAddress(); } catch { return 'desconocida'; }
}

function superaLimite(clave: string): boolean {
  const ahora = Date.now();
  const recientes = (envios.get(clave) ?? []).filter((t) => ahora - t < VENTANA_MS);
  recientes.push(ahora);
  envios.set(clave, recientes);
  if (envios.size > 5000) {
    for (const [k, v] of envios) if (!v.some((t) => ahora - t < VENTANA_MS)) envios.delete(k);
  }
  return recientes.length > MAX_POST;
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { request, url } = context;
  if (request.method === 'POST' && url.pathname.startsWith('/api/')) {
    const ip = ipDe(request, () => context.clientAddress);
    if (superaLimite(`${ip}|${url.pathname}`)) {
      return new Response(JSON.stringify({ ok: false, mensaje: 'Demasiados envíos. Probá de nuevo en un minuto.' }), {
        status: 429,
        headers: { 'Content-Type': 'application/json', 'Retry-After': '60', ...CABECERAS },
      });
    }
  }
  const respuesta = await next();
  for (const [nombre, valor] of Object.entries(CABECERAS)) {
    try { respuesta.headers.set(nombre, valor); } catch { /* respuesta inmutable */ }
  }
  return respuesta;
});
