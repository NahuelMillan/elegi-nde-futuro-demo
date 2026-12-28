// Mapa del sitio para buscadores: páginas fijas, fichas de instituciones y noticias.
import type { APIRoute } from 'astro';
import { INSTITUCIONES, rutaInstitucion } from '../data/catalogo';
import { NOTICIAS, RUTAS_CONTENIDO } from '../data/contenido';
import { AREAS_SEO, CARRERAS_SEO, CIUDADES_SEO, RUTAS_ESTUDIAR } from '../data/estudiar';

const PAGINAS_FIJAS = [
  '/', '/herramientas/test-vocacional/', '/herramientas/buscador/', '/instituciones/', '/admision/', '/becas/',
  '/mercado-laboral/', '/eventos/', '/noticias/', '/contacto/', '/solicitar-informacion/', '/nosotros/', '/privacidad/', '/terminos/',
];

export const GET: APIRoute = ({ site }) => {
  const rutas = [
    ...PAGINAS_FIJAS,
    RUTAS_ESTUDIAR.guia, RUTAS_ESTUDIAR.distancia,
    ...CARRERAS_SEO.map((p) => RUTAS_ESTUDIAR.carrera(p.slug)),
    ...CIUDADES_SEO.map((p) => RUTAS_ESTUDIAR.ciudad(p.slug)),
    ...AREAS_SEO.map((p) => RUTAS_ESTUDIAR.area(p.slug)),
    ...INSTITUCIONES.map((i) => rutaInstitucion(i.slug)),
    ...NOTICIAS.map((n) => RUTAS_CONTENIDO.noticia(n.slug)),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${rutas.map((r) => `  <url><loc>${new URL(r, site)}</loc></url>`).join('\n')}
</urlset>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
