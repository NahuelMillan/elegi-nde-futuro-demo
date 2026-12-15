// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import vercel from '@astrojs/vercel';

// Sitio estático: todas las fichas se generan en el build (getStaticPaths).
// Excepción: /api/lead/ corre en el servidor (prerender = false) para escribir en Google Sheets;
// el adaptador de Vercel la convierte en función al publicar.
export default defineConfig({
  site: 'https://elegi-nde-futuro-demo.vercel.app',
  trailingSlash: 'always',
  adapter: vercel(),
  // Precarga la página de destino al pasar el mouse o enfocar un enlace: la navegación se siente instantánea.
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  vite: { plugins: [tailwindcss()] },
});
