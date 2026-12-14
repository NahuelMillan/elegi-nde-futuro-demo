// Descarga el logo de cada institución desde su sitio web oficial (etl/logos/sitios.json)
// y lo guarda en Descargas\Logos Instituciones con el nombre de la institución.
// Uso: npm run logos   (necesita Node 18 o más nuevo; no instala nada)
//
// Para cada sitio prueba, en este orden: una imagen del encabezado cuyo nombre, clase o texto
// alternativo diga "logo"; el ícono grande del sitio (apple-touch-icon / icon); la imagen para
// redes (og:image); y por último /favicon.ico. Al final escribe un informe con lo que no encontró.
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const DESTINO = process.env.CARPETA_LOGOS ?? join(homedir(), 'Downloads', 'Logos Instituciones');
const ESPERA_MS = 20000;
const NAVEGADOR = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

const EXTENSION = {
  'image/png': '.png', 'image/jpeg': '.jpg', 'image/jpg': '.jpg', 'image/webp': '.webp',
  'image/svg+xml': '.svg', 'image/gif': '.gif', 'image/x-icon': '.ico', 'image/vnd.microsoft.icon': '.ico',
};

/** Nombre de archivo válido en Windows, a partir del nombre de la institución. */
const nombreArchivo = (texto) => texto.replace(/[\\/:*?"<>|“”]/g, '').replace(/\s+/g, ' ').trim();
const clave = (texto) => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

async function pedir(url, referer) {
  const control = new AbortController();
  const reloj = setTimeout(() => control.abort(), ESPERA_MS);
  try {
    return await fetch(url, { redirect: 'follow', signal: control.signal, headers: { 'User-Agent': NAVEGADOR, 'Accept-Language': 'es', ...(referer ? { Referer: referer } : {}) } });
  } finally {
    clearTimeout(reloj);
  }
}

/** Abre la portada; si https falla, prueba por http. Devuelve el HTML y la dirección final. */
async function abrirSitio(sitio) {
  const intentos = [sitio, sitio.replace(/^https:/, 'http:')];
  let ultimoError;
  for (const url of intentos) {
    try {
      const respuesta = await pedir(url);
      if (respuesta.ok) return { html: await respuesta.text(), base: respuesta.url };
      ultimoError = `respondió ${respuesta.status}`;
    } catch (error) {
      ultimoError = error.cause?.code ?? error.name ?? String(error);
    }
  }
  throw new Error(`no abre (${ultimoError})`);
}

const atributo = (etiqueta, nombre) =>
  etiqueta.match(new RegExp(`\\s${nombre}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'))?.slice(1).find((v) => v !== undefined) ?? '';

/** Direcciones posibles del logo, de la más probable a la menos. */
function candidatos(html, base) {
  const absoluta = (src) => { try { return new URL(src.trim(), base).href; } catch { return null; } };
  const lista = [];

  // 1. Imágenes que se llaman o se describen como logo (las del principio de la página primero).
  for (const [etiqueta] of html.matchAll(/<img\b[^>]*>/gi)) {
    const src = atributo(etiqueta, 'src') || atributo(etiqueta, 'data-src') || atributo(etiqueta, 'data-lazy-src');
    const pistas = `${src} ${atributo(etiqueta, 'class')} ${atributo(etiqueta, 'id')} ${atributo(etiqueta, 'alt')}`.toLowerCase();
    if (src && !src.startsWith('data:') && /logo|brand|marca|escudo/.test(pistas)) lista.push(absoluta(src));
  }
  // También logos en SVG enlazados desde <a class="logo"> o similares, vía <source srcset>.
  for (const [etiqueta] of html.matchAll(/<source\b[^>]*>/gi)) {
    const srcset = atributo(etiqueta, 'srcset').split(',')[0]?.trim().split(/\s+/)[0];
    if (srcset && /logo/i.test(srcset)) lista.push(absoluta(srcset));
  }
  // 2. Íconos del sitio, el más grande primero.
  const iconos = [...html.matchAll(/<link\b[^>]*>/gi)]
    .map(([etiqueta]) => ({ rel: atributo(etiqueta, 'rel').toLowerCase(), href: atributo(etiqueta, 'href'), tam: parseInt(atributo(etiqueta, 'sizes')) || 0 }))
    .filter((l) => l.href && /(apple-touch-icon|icon)/.test(l.rel))
    .sort((a, b) => (b.rel.includes('apple') - a.rel.includes('apple')) || b.tam - a.tam);
  lista.push(...iconos.map((l) => absoluta(l.href)));
  // 3. Imagen para redes sociales (a veces es el logo, a veces una foto).
  const og = html.match(/<meta\b[^>]*property\s*=\s*["']og:image["'][^>]*>/i)?.[0];
  if (og) lista.push(absoluta(atributo(og, 'content')));
  // 4. Último recurso.
  lista.push(absoluta('/favicon.ico'));

  return [...new Set(lista.filter(Boolean))];
}

async function bajarImagen(url, referer) {
  const respuesta = await pedir(url, referer);
  if (!respuesta.ok) return null;
  const tipo = (respuesta.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
  const extension = EXTENSION[tipo] ?? (url.match(/\.(png|jpe?g|webp|svg|gif|ico)(?:\?|$)/i)?.[0].split('?')[0].toLowerCase().replace('.jpeg', '.jpg'));
  if (!extension) return null;
  const datos = Buffer.from(await respuesta.arrayBuffer());
  if (datos.length < 200) return null; // imagen vacía o de seguimiento
  return { datos, extension };
}

async function main() {
  const sitios = JSON.parse(await readFile(join(AQUI, 'sitios.json'), 'utf8'));
  await mkdir(DESTINO, { recursive: true });
  const yaEstan = new Set((await readdir(DESTINO)).map((f) => clave(f.replace(/\.[^.]+$/, ''))));

  const informe = [['Institución', 'Sitio web', 'Resultado', 'Logo tomado de', 'Archivo']];
  let bajados = 0;

  for (const { institucion, sitio, logos = [] } of sitios) {
    const nombre = nombreArchivo(institucion);
    if (yaEstan.has(clave(nombre))) { informe.push([institucion, sitio, 'ya estaba en la carpeta', '', '']); continue; }
    if (!sitio) { informe.push([institucion, '', 'sin sitio web conocido', '', '']); console.log(`–  ${institucion}: sin sitio web`); continue; }

    try {
      // "logos" en sitios.json: direcciones exactas del logo, encontradas a mano en el navegador.
      let lista = logos;
      if (!lista.length) {
        const { html, base } = await abrirSitio(sitio);
        lista = candidatos(html, base);
      }
      let guardado = null;
      for (const url of lista) {
        try {
          const imagen = await bajarImagen(url, sitio);
          if (!imagen) continue;
          const archivo = `${nombre}${imagen.extension}`;
          await writeFile(join(DESTINO, archivo), imagen.datos);
          guardado = { url, archivo };
          break;
        } catch { /* probar el siguiente candidato */ }
      }
      if (guardado) {
        bajados++;
        const aviso = /favicon|icon/i.test(guardado.url) ? 'bajado (es un ícono chico, revisar)' : 'bajado';
        informe.push([institucion, sitio, aviso, guardado.url, guardado.archivo]);
        console.log(`✓  ${institucion} → ${guardado.archivo}`);
      } else {
        informe.push([institucion, sitio, 'no se encontró logo', '', '']);
        console.log(`✗  ${institucion}: no se encontró logo`);
      }
    } catch (error) {
      informe.push([institucion, sitio, error.message, '', '']);
      console.log(`✗  ${institucion}: ${error.message}`);
    }
  }

  const csv = informe.map((fila) => fila.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\r\n');
  await writeFile(join(DESTINO, '_informe-logos.csv'), '﻿' + csv);
  console.log(`\nListo: ${bajados} logos nuevos en "${DESTINO}".`);
  console.log('Revisá _informe-logos.csv en esa carpeta para ver cuáles faltan o son íconos chicos.');
}

main();
