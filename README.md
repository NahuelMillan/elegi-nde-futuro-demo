# Elige Tu Futuro Paraguay · v1.0

Elige Tu Futuro Paraguay, la versión paraguaya de EligeTuFuturo.cl, hecha con **Astro**, **TailwindCSS v4** y **Supabase**.

## Marca

Usa el kit de marca ETF_PY (carpeta `public/marca/`): logo a color y en blanco, favicons, y fotos recortadas de los banners oficiales.

- Paleta: fondos `#EDEDFF`, principal `#FF1935` y `#004CC6`, secundario `#161766`, textos `#2A0056`.
- Tipografías: Poppins Black Italic (títulos), Poppins Bold (subtítulos) y Montserrat (desarrollo), servidas con `@fontsource`.

> Carreras e instituciones: registro de ofertas de educación superior de Paraguay (MEC / CONES), cargado con el ETL de `etl/` y respaldado en Supabase (ver `etl/supabase/LEEME.md`).

## Cómo correrla

Requiere Node.js 22.23.4 o superior (lo pide Astro 7).

```bash
npm install
npm run dev                 # http://localhost:4321
npm run build               # compila en dist/ (páginas estáticas + servidor Node)
npm start                   # sirve dist/ con node ./dist/server/entry.mjs
npm run probar-produccion   # instala, compila y levanta el servidor como en Hostinger (lee el .env)
```

Variables de entorno: ver `.env.example`.

## Páginas

| Ruta | Qué muestra |
| --- | --- |
| `/` | Inicio: héroe en jopará, carreras destacadas, Arancel Cero, herramientas, semáforo y preguntas frecuentes |
| `/herramientas/test-vocacional/` | Test RIASEC de 12 preguntas, contexto del postulante y recomendaciones |
| `/herramientas/buscador/` | Buscador con filtros y comparador de hasta 4 carreras |
| `/carrera/[slug]/` | Ficha con semáforo, fuente y fecha, datos, Arancel Cero y formulario «¿Te interesa?» |

Las rutas y la estructura siguen a EligeTuFuturo.cl.

## Reglas de negocio que ya aplica

- **RN-01:** las carreras sin habilitación del CONES no se publican ni se recomiendan (ver `kinesiologia-lago` en los datos).
- **RN-02:** cada estado muestra su fuente y la fecha de consulta.
- **RN-03:** el patrocinio solo agrega la etiqueta «Patrocinado»; no cambia el orden del buscador ni del test.
- **RN-04:** el formulario de contacto solo aparece en carreras en verde o amarillo.
- **RN-06:** el contexto del test (departamento, modalidad, presupuesto) ordena las recomendaciones, pero no excluye ninguna.
- **RN-07:** el jopará se usa solo en captación (inicio y test); costos, requisitos y semáforo van en castellano claro.

## Estructura

```
src/
  data/                   Catálogo oficial (catalogo.ts + catalogo/*.json), contenidos, test, SEO y textos
  layouts/Base.astro      Cabecera, menú, pie y datos para buscadores
  components/             Inicio, contenido, logos y datos estructurados
  pages/                  Inicio, herramientas (test y buscador), instituciones, admisión, becas,
                          mercado laboral, eventos, noticias, contacto, formularios y legales
  scripts/                Lógica del navegador: test, buscador, formularios, navegación y carrusel
  styles/                 Tailwind v4 con la paleta de marca y estilos por sección
etl/                      Carga del catálogo y scripts SQL de Supabase
```

## Publicar

El sitio se publica en **https://eligetufuturo.com.py**, en Hostinger (app web Node.js), **subiendo un zip a mano**. El push a GitHub guarda el código, pero no publica el sitio.

1. En VS Code, panel **NPM Scripts** → **todo-a-produccion**: sube a `pre-prod` y hace merge a `main`.
2. En la terminal, generá el zip con lo que quedó en `main` (no incluye `.env`, `node_modules` ni `dist`):

   ```powershell
   git archive --format=zip -o "$HOME\Downloads\etf-main-$(git rev-parse --short main).zip" main
   ```

3. En hPanel → eligetufuturo.com.py → **Despliegues**, subí ese zip sin descomprimirlo y sin cambiar la configuración (Astro, Node 22.x, directorio `./`) ni las variables de entorno. Hostinger lo compila y reinicia la app (entrada `dist/server/entry.mjs`).
4. Cuando diga **Se ha completado**, comprobá los cambios en el sitio.

Volver atrás: hPanel → Despliegues → Retroceder.

El dominio sale de `PUBLIC_SITE_URL` (o, si falta, de `site` en `astro.config.mjs`); con él se generan el mapa del sitio, `robots.txt`, `llms.txt` y los datos estructurados.

## Abrir y correr en VS Code (Windows)

1. En PowerShell: `code "$HOME\proyectos\elegi-nde-futuro-demo"` (o en VS Code: Archivo → Abrir carpeta).
2. Si VS Code ofrece instalar las extensiones recomendadas (Astro y Tailwind CSS), aceptá.
3. Abrí la terminal con `Ctrl + ñ` (o Terminal → Nueva terminal) y corré:
   - `npm install` (solo la primera vez o si cambian las dependencias)
   - `npm run dev` → se abre solo el navegador en http://localhost:4321
4. Atajo: `Ctrl + Shift + B` corre la tarea "2. Correr la web". Para detenerla, `Ctrl + C` en la terminal.

Nota: `package.json` fuerza `css-what` 8.1 o superior (`overrides`) porque `svgo`, que llega con Astro, todavía pide una versión con vulnerabilidades. Se puede quitar cuando `svgo` la actualice.

## Estructura del código (clean code)

```
src/
├─ data/
│  ├─ carreras.ts        → datos de carreras, instituciones, estados del semáforo y rutas
│  └─ inicio.ts          → textos de la portada: accesos rápidos, herramientas, preguntas, orden del semáforo
├─ components/
│  ├─ inicio/            → una sección de la página de inicio por archivo
│  │  ├─ Portada.astro, CarrerasDestacadas.astro, BotonCarrusel.astro, ArancelCero.astro
│  │  ├─ Herramientas.astro, TarjetaHerramienta.astro, PromoTest.astro
│  │  └─ SemaforoExplicado.astro, PreguntasFrecuentes.astro
│  ├─ CarreraCard.astro, Semaforo.astro, Logo.astro   → piezas compartidas
├─ pages/index.astro     → solo compone las secciones
├─ scripts/inicio/       → carrusel.ts, animaciones.ts, acordeon.ts e index.ts (punto de entrada)
└─ styles/
   ├─ global.css         → solo importa los demás, en orden
   ├─ marca.css          → paleta y tipografías del kit de marca (@theme)
   ├─ base.css, utilidades.css
   └─ secciones/         → portada, carrusel, herramientas, promo, semáforo, faq
```

Reglas que seguimos: el contenido (textos, listas) va en `src/data`, el marcado en componentes chicos con un solo propósito,
los números mágicos de los scripts son constantes con nombre, y cada archivo empieza con un comentario que dice qué hace.
Para cambiar un texto de la portada, editá `src/data/inicio.ts`; no hace falta tocar los componentes.
