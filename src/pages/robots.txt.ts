// robots.txt: se permite el acceso a todos los buscadores y asistentes de IA. El mapa del sitio sale de `site` en astro.config.mjs.
import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ site }) =>
  new Response(`User-agent: *\nAllow: /\n\nSitemap: ${new URL('/sitemap.xml', site).href}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
