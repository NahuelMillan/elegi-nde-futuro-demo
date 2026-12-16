// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import node from '@astrojs/node';

// Sitio estático: todas las fichas se generan en el build (getStaticPaths).
// Excepción: /api/lead/ corre en el servidor (prerender = false) para registrar los leads.
// Se publica en Hostinger como app web Node.js (igual que eligetufuturo.cl): el servidor
// standalone de @astrojs/node sirve las páginas estáticas y la API. Entrada: dist/server/entry.mjs.
export default defineConfig({
  // De acá salen el canonical, el sitemap, robots.txt, llms.txt y los datos estructurados.
  site: process.env.PUBLIC_SITE_URL || 'https://eligetufuturo.com.py',
  trailingSlash: 'always',
  adapter: node({
    mode: 'standalone',
    host: process.env.HOST || '0.0.0.0',
    port: Number(process.env.PORT) || 4321,
    bodySizeLimit: 1024 * 1024,
  }),
  // Precarga la página de destino al pasar el mouse o enfocar un enlace: la navegación se siente instantánea.
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  vite: { plugins: [tailwindcss()] },
});
