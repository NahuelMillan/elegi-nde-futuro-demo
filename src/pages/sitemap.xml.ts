// Mapa del sitio para buscadores: páginas fijas, fichas de instituciones y noticias.
import type { APIRoute } from 'astro';
import { INSTITUCIONES, rutaInstitucion } from '../data/catalogo';
import { NOTICIAS, RUTAS_CONTENIDO } from '../data/contenido';

const PAGINAS_FIJAS = [
  '/', '/herramientas/test-vocacional/', '/herramientas/buscador/', '/instituciones/', '/admision/', '/becas/',
  '/mercado-laboral/', '/eventos/', '/noticias/', '/contacto/', '/solicitar-informacion/', '/nosotros/', '/privacidad/', '/terminos/',
];

export const GET: APIRoute = ({ site }) => {
  const rutas = [
    ...PAGINAS_FIJAS,
    ...INSTITUCIONES.map((i) => rutaInstitucion(i.slug)),
    ...NOTICIAS.map((n) => RUTAS_CONTENIDO.noticia(n.slug)),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${rutas.map((r) => `  <url><loc>${new URL(r, site)}</loc></url>`).join('\n')}
</urlset>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
