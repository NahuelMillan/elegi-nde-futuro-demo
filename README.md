# Elige Tu Futuro Paraguay · demo

Demo de Elige Tu Futuro Paraguay, la versión paraguaya de EligeTuFuturo.cl, hecha con **Astro** y **TailwindCSS v4**.

## Marca

Usa el kit de marca ETF_PY (carpeta `public/marca/`): logo a color y en blanco, favicons, y fotos recortadas de los banners oficiales.

- Paleta: fondos `#EDEDFF`, principal `#FF1935` y `#004CC6`, secundario `#161766`, textos `#2A0056`.
- Tipografías: Poppins Black Italic (títulos), Poppins Bold (subtítulos) y Montserrat (desarrollo), servidas con `@fontsource`.

> Los datos son ficticios: las instituciones y los estados regulatorios son de ejemplo.

## Cómo correrla

Requiere Node.js 18.20 o superior.

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # sitio estático en dist/
npm run preview   # sirve dist/
```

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
  data/carreras.ts        Datos de ejemplo, estados del semáforo y helpers
  layouts/Base.astro      Cabecera, aviso de demo y pie con el logo de IPG
  components/             Logo, Semaforo y CarreraCard
  pages/                  index, herramientas/test-vocacional, herramientas/buscador y carrera/[slug]
  scripts/                Lógica del navegador: test, buscador y tarjeta compartida
  styles/global.css       Tailwind v4 con la paleta en @theme
public/ipg.png            Logo de IPG
```

## Próximos pasos para pasar de demo a producto

1. Reemplazar `src/data/carreras.ts` por la carga (ETL) desde el Registro Nacional de Carreras del MEC, el CONES y la ANEAES.
2. Conectar el formulario a la base propia y al CRM (n8n), con el consentimiento versionado.
3. Recalibrar el test con el catálogo paraguayo y validar las preguntas.
4. Validar los textos en jopará con un hablante nativo (RN-08).

## Abrir y correr en VS Code (Windows)

1. En PowerShell: `code "$HOME\proyectos\elegi-nde-futuro-demo"` (o en VS Code: Archivo → Abrir carpeta).
2. Si VS Code ofrece instalar las extensiones recomendadas (Astro y Tailwind CSS), aceptá.
3. Abrí la terminal con `Ctrl + ñ` (o Terminal → Nueva terminal) y corré:
   - `npm install` (solo la primera vez o si cambian las dependencias)
   - `npm run dev` → se abre solo el navegador en http://localhost:4321
4. Atajo: `Ctrl + Shift + B` corre la tarea "2. Correr la web". Para detenerla, `Ctrl + C` en la terminal.

Nota: `package.json` fuerza la versión WebAssembly de Rollup (`overrides`) para que Smart App Control de Windows no bloquee el binario nativo.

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
