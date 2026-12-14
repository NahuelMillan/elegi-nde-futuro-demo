// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

// Sitio estático: todas las fichas se generan en el build (getStaticPaths).
export default defineConfig({
  site: 'https://elegi-nde-futuro-demo.vercel.app',
  trailingSlash: 'always',
  // Precarga la página de destino al pasar el mouse o enfocar un enlace: la navegación se siente instantánea.
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  vite: { plugins: [tailwindcss()] },
});
