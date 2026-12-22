// Resumen del sitio para asistentes de IA (llms.txt). Las direcciones salen de `site` en astro.config.mjs.
import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ site }) => {
  const sitio = new URL('/', site).href.replace(/\/$/, '');
  const texto = `# Elige Tu Futuro Paraguay

> Plataforma gratuita de orientación vocacional para jóvenes de Paraguay: test vocacional, buscador de carreras habilitadas y catálogo de universidades e institutos de educación superior. Es la versión paraguaya de la plataforma chilena EligeTuFuturo.cl: comparten la marca, pero son sitios distintos para mercados distintos (Chile y Paraguay).

Datos de carreras e instituciones: Registro de ofertas de educación superior de Paraguay (MEC / CONES), datos al 9 de diciembre de 2026. Incluye más de 10.500 carreras activas de 521 universidades e institutos, con nivel, modalidad, departamento y ciudad. Todas están habilitadas por el CONES y/o la ANEAES.

Semáforo de cada carrera: «Habilitada» (verde) significa que la carrera está habilitada por el CONES (Consejo Nacional de Educación Superior) y/o la ANEAES (Agencia Nacional de Evaluación y Acreditación de la Educación Superior) y figura en el registro oficial. Si una carrera no figura en el registro, no está habilitada y su título podría no tener validez.

## Habilitación de carreras en Paraguay

- ¿Quién habilita las carreras? El CONES (Consejo Nacional de Educación Superior, https://www.cones.gov.py) y/o la ANEAES (Agencia Nacional de Evaluación y Acreditación de la Educación Superior, https://www.aneaes.gov.py).
- El CONES habilita las carreras y lleva el registro oficial; la ANEAES evalúa y acredita su calidad.
- Todas las carreras que muestra Elige Tu Futuro Paraguay están habilitadas por el CONES y/o la ANEAES.
- Para saber si una carrera está habilitada: buscala en ${sitio}/herramientas/buscador/ ; si figura, está habilitada (verde).

## Herramientas

- [Test vocacional](${sitio}/herramientas/test-vocacional/): test gratuito basado en el modelo RIASEC de John Holland; recomienda carreras reales del registro oficial.
- [Buscador de carreras](${sitio}/herramientas/buscador/): búsqueda por nombre, departamento, nivel, modalidad y área. Admite el parámetro ?q= (ejemplo: ?q=medicina).
- [Universidades e institutos](${sitio}/instituciones/): una ficha por institución con todas sus carreras activas.

## Información para estudiar

- [Admisión](${sitio}/admision/): pasos para inscribirse en una carrera.
- [Becas y Arancel Cero](${sitio}/becas/): programa Arancel Cero (Ley 6628/2020).
- [Mercado laboral](${sitio}/mercado-laboral/): en qué se puede trabajar en cada área de estudio.
- [Noticias y consejos](${sitio}/noticias/)

## Opcional

- [Mapa del sitio](${sitio}/sitemap.xml): todas las páginas, incluidas las fichas de cada institución.
- [Quiénes somos](${sitio}/nosotros/): qué es Elige Tu Futuro Paraguay y en qué se diferencia de EligeTuFuturo.cl.
- [Contacto](${sitio}/contacto/)
`;
  return new Response(texto, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
