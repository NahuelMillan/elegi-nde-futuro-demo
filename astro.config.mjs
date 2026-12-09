// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

// Sitio estático: todas las fichas se generan en el build (getStaticPaths).
export default defineConfig({
  site: 'https://elegi-nde-futuro-demo.vercel.app',
  trailingSlash: 'always',
  vite: { plugins: [tailwindcss()] },
});
