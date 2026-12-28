// Texto propio de cada ficha de institución: describe su oferta real (áreas, ciudades, modalidades, niveles)
// para que cada ficha sea distinta de las demás y Google la indexe ("Rastreada: actualmente sin indexar"
// suele deberse a páginas demasiado parecidas). Todo sale del catálogo oficial; no se inventa nada.
import { INSTITUCIONES, nombreDepartamento, nombreNivel, normalizar, ofertasDe, type Institucion, type Oferta } from './catalogo';
import { conTildes, nombreVisible } from './textos';
import { AREAS_SEO, CIUDADES_SEO, RUTAS_ESTUDIAR, enumerar, masFrecuentes, rutaCarrera } from './estudiar';

const DISTANCIA = new Set(['A distancia', 'Virtual', 'Semipresencial']);

export interface Enlace { texto: string; ruta: string }

export interface PerfilInstitucion {
  parrafos: string[];
  preguntas: { pregunta: string; respuesta: string }[];
  carrerasDestacadas: Enlace[];
  ciudades: Enlace[];
  areas: Enlace[];
  similares: Enlace[];
}

const RUTA_CIUDAD = new Map(CIUDADES_SEO.map((p) => [normalizar(p.nombre), RUTAS_ESTUDIAR.ciudad(p.slug)]));
const RUTA_AREA = new Map(AREAS_SEO.map((p) => [p.nombre, RUTAS_ESTUDIAR.area(p.slug)]));

const plural = (n: number, uno: string, varios: string) => `${n.toLocaleString('es-PY')} ${n === 1 ? uno : varios}`;
const minuscula = (texto: string) => texto.charAt(0).toLowerCase() + texto.slice(1);

/** Instituciones parecidas: mismo tipo y al menos un departamento en común, las de más oferta primero. */
function similaresDe(i: Institucion, limite = 6): Enlace[] {
  const deps = new Set(i.departamentos);
  return INSTITUCIONES
    .filter((x) => x.id !== i.id && x.tipo === i.tipo && x.departamentos.some((d) => deps.has(d)))
    .map((x) => ({ x, n: ofertasDe(x).length }))
    .filter(({ n }) => n > 0)
    .sort((a, b) => b.n - a.n || a.x.nombre.localeCompare(b.x.nombre, 'es'))
    .slice(0, limite)
    .map(({ x }) => ({ texto: nombreVisible(x.nombre), ruta: `/instituciones/${x.slug}/` }));
}

export function perfilInstitucion(i: Institucion, ofertas: Oferta[] = ofertasDe(i)): PerfilInstitucion | null {
  if (ofertas.length === 0) return null;

  const nombre = nombreVisible(i.nombre);
  const areas = masFrecuentes(ofertas.map((o) => o.area).filter((a) => a && a !== 'Programas y certificaciones genéricos'));
  const ciudades = masFrecuentes(ofertas.map((o) => o.distrito.trim()));
  const departamentos = masFrecuentes(ofertas.map((o) => nombreDepartamento(o.departamento)));
  const modalidades = masFrecuentes(ofertas.map((o) => o.modalidad));
  const niveles = masFrecuentes(ofertas.map((o) => o.nivel)).map((n) => ({ nombre: nombreNivel(n), cantidad: ofertas.filter((o) => o.nivel === n).length }));
  const carreras = masFrecuentes(ofertas.map((o) => conTildes(o.carrera.trim())));
  const distancia = ofertas.filter((o) => DISTANCIA.has(o.modalidad));
  const acreditadas = ofertas.filter((o) => o.acreditada);
  const gestion = ({ Privado: 'privada', Oficial: 'pública (oficial)' } as Record<string, string>)[i.gestion] ?? minuscula(i.gestion || '');

  const parrafos: string[] = [];
  parrafos.push(
    `${nombre} ofrece ${plural(ofertas.length, 'carrera activa habilitada', 'carreras activas habilitadas')} en el registro oficial` +
    (niveles.length === 1
      ? `, ${ofertas.length === 1 ? 'de nivel' : 'todas de nivel'} ${minuscula(niveles[0].nombre)}.`
      : `: ${enumerar(niveles.map((n) => `${n.cantidad.toLocaleString('es-PY')} de ${minuscula(n.nombre)}`))}.`) +
    (areas.length ? ` Su oferta se concentra en ${enumerar(areas.slice(0, 3).map(minuscula))}${areas.length > 3 ? `, entre ${plural(areas.length, 'área', 'áreas')} de estudio` : ''}.` : ''),
  );
  if (ciudades.length) {
    parrafos.push(
      ciudades.length === 1
        ? `${ofertas.length === 1 ? 'Su carrera se dicta' : 'Todas sus carreras se dictan'} en ${ciudades[0]} (${departamentos[0]}).`
        : `Dicta carreras en ${plural(ciudades.length, 'ciudad', 'ciudades')} de ${plural(departamentos.length, 'departamento', 'departamentos')}: ${enumerar(ciudades.slice(0, 6))}${ciudades.length > 6 ? ', entre otras' : ''}.`,
    );
  }
  const frases: string[] = [];
  if (modalidades.length === 1) frases.push(ofertas.length === 1 ? `La modalidad es ${minuscula(modalidades[0])}.` : `Todas se dictan en modalidad ${minuscula(modalidades[0])}.`);
  else if (modalidades.length > 1) frases.push(`Las modalidades disponibles son ${enumerar(modalidades.map(minuscula))}.`);
  if (distancia.length) frases.push(`${plural(distancia.length, 'carrera se puede', 'carreras se pueden')} cursar a distancia, de forma virtual o semipresencial.`);
  if (acreditadas.length) frases.push(`${plural(acreditadas.length, 'carrera cuenta', 'carreras cuentan')} además con acreditación de calidad (ANEAES o ARCU-SUR).`);
  if (frases.length) parrafos.push(frases.join(' '));

  const enlazadas = carreras.map((c) => ({ texto: c, ruta: rutaCarrera(c) })).filter((c): c is Enlace => Boolean(c.ruta));
  const carrerasDestacadas = enlazadas.slice(0, 8);

  const preguntas = [
    {
      pregunta: `¿Qué carreras tiene ${nombre}?`,
      respuesta: carreras.length === 1
        ? `Tiene ${plural(ofertas.length, 'carrera activa', 'carreras activas')} en el registro oficial: ${carreras[0]}.`
        : `Tiene ${plural(ofertas.length, 'carrera activa', 'carreras activas')} en el registro oficial. ${carreras.length > 5 ? 'Algunas son' : 'Son'} ${enumerar(carreras.slice(0, 5))}.`,
    },
    {
      pregunta: `¿Dónde queda ${nombre}?`,
      respuesta: ciudades.length === 1
        ? `Sus carreras se dictan en ${ciudades[0]}, departamento de ${departamentos[0]}, Paraguay.`
        : `Tiene carreras en ${enumerar(ciudades.slice(0, 5))}${ciudades.length > 5 ? ' y otras ciudades' : ''} (${enumerar(departamentos.slice(0, 3))}).`,
    },
    {
      pregunta: `¿${nombre} tiene carreras a distancia o virtuales?`,
      respuesta: distancia.length
        ? `Sí. ${plural(distancia.length, 'carrera se dicta', 'carreras se dictan')} a distancia, de forma virtual o semipresencial, por ejemplo ${enumerar(masFrecuentes(distancia.map((o) => conTildes(o.carrera.trim())), 3))}.`
        : `No. Según el registro oficial, ${ofertas.length === 1 ? 'su carrera se dicta' : 'sus carreras se dictan'} en modalidad ${enumerar(modalidades.map(minuscula)) || 'presencial'}.`,
    },
  ];
  if (gestion) {
    preguntas.push({
      pregunta: `¿${nombre} es pública o privada?`,
      respuesta: `Es ${/^universidad/i.test(i.tipo) ? 'una' : 'un'} ${minuscula(i.tipo)} de gestión ${gestion}.`,
    });
  }
  preguntas.push({
    pregunta: `¿Cómo pido información a ${nombre}?`,
    respuesta: 'Completá el formulario de esta página con tu nombre y tu contacto. Te escribimos con información sobre carreras, requisitos, costos y becas. Es gratis.',
  });

  return {
    parrafos,
    preguntas,
    carrerasDestacadas,
    ciudades: ciudades.map((c) => ({ texto: c, ruta: RUTA_CIUDAD.get(normalizar(c)) ?? '' })).filter((c) => c.ruta).slice(0, 6),
    areas: areas.map((a) => ({ texto: a, ruta: RUTA_AREA.get(a) ?? '' })).filter((a) => a.ruta).slice(0, 6),
    similares: similaresDe(i),
  };
}
