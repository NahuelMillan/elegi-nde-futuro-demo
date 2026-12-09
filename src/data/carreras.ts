// DATOS DE EJEMPLO. Las instituciones son ficticias y los estados regulatorios
// son inventados para la demo. En producción este archivo se reemplaza por la
// carga (ETL) desde el Registro Nacional de Carreras del MEC, el CONES y la ANEAES.

export type Estado = 'verde' | 'amarillo' | 'naranja' | 'gris';
export type Letra = 'R' | 'I' | 'A' | 'S' | 'E' | 'C';
export type Modalidad = 'Presencial' | 'Semipresencial' | 'Virtual';

export interface Institucion {
  id: string;
  nombre: string;
  sigla: string; // iniciales para el avatar (sin logos reales)
  tipo: 'Pública' | 'Privada';
  ciudad: string;
  departamento: string;
}

export interface Carrera {
  slug: string;
  nombre: string;
  institucion: string;
  modalidad: Modalidad;
  duracion: number; // años
  arancelMensual: number; // guaraníes; 0 en universidades públicas
  habilitada: boolean; // habilitación del CONES (RN-01)
  estado: Estado; // estado ante la ANEAES
  fechaConsulta: string; // AAAA-MM-DD (RN-02)
  riasec: Letra[];
  patrocinado: boolean; // solo cambia la etiqueta, nunca el orden (RN-03)
  ingreso: string;
  descripcion: string;
}

export const DEPARTAMENTOS = ['Asunción', 'Central', 'Alto Paraná', 'Itapúa', 'Concepción'] as const;
export const MODALIDADES: Modalidad[] = ['Presencial', 'Semipresencial', 'Virtual'];

export const INSTITUCIONES: Institucion[] = [
  { id: 'arandu', sigla: 'AR', nombre: 'Universidad Pública Arandu', tipo: 'Pública', ciudad: 'Encarnación', departamento: 'Itapúa' },
  { id: 'kaaguy', sigla: 'KA', nombre: "Universidad Pública Ka'aguy", tipo: 'Pública', ciudad: 'Concepción', departamento: 'Concepción' },
  { id: 'nanduti', sigla: 'ÑA', nombre: 'Universidad Ñandutí', tipo: 'Privada', ciudad: 'San Lorenzo', departamento: 'Central' },
  { id: 'ypacarai', sigla: 'LA', nombre: 'Universidad del Lago', tipo: 'Privada', ciudad: 'Areguá', departamento: 'Central' },
  { id: 'yvaga', sigla: 'YV', nombre: 'Instituto Superior Yvága', tipo: 'Privada', ciudad: 'Asunción', departamento: 'Asunción' },
  { id: 'mborayhu', sigla: 'MB', nombre: 'Universidad Mborayhu', tipo: 'Privada', ciudad: 'Ciudad del Este', departamento: 'Alto Paraná' },
];

const F = '2026-12-01';

export const CARRERAS: Carrera[] = [
  { slug: 'enfermeria-arandu', nombre: 'Enfermería', institucion: 'arandu', modalidad: 'Presencial', duracion: 5, arancelMensual: 0, habilitada: true, estado: 'verde', fechaConsulta: F, riasec: ['S', 'I'], patrocinado: false, ingreso: 'Curso probatorio · febrero 2027', descripcion: 'Cuidado de la salud de personas y comunidades, en hospitales, centros de salud y atención domiciliaria.' },
  { slug: 'medicina-arandu', nombre: 'Medicina', institucion: 'arandu', modalidad: 'Presencial', duracion: 6, arancelMensual: 0, habilitada: true, estado: 'amarillo', fechaConsulta: F, riasec: ['I', 'S'], patrocinado: false, ingreso: 'Examen de admisión · enero 2027', descripcion: 'Formación médica general con prácticas hospitalarias desde los primeros años.' },
  { slug: 'ingenieria-civil-arandu', nombre: 'Ingeniería Civil', institucion: 'arandu', modalidad: 'Presencial', duracion: 5, arancelMensual: 0, habilitada: true, estado: 'verde', fechaConsulta: F, riasec: ['R', 'I'], patrocinado: false, ingreso: 'Curso probatorio · febrero 2027', descripcion: 'Diseño y construcción de rutas, puentes, edificios y obras hidráulicas.' },
  { slug: 'agronomia-kaaguy', nombre: 'Ingeniería Agronómica', institucion: 'kaaguy', modalidad: 'Presencial', duracion: 5, arancelMensual: 0, habilitada: true, estado: 'verde', fechaConsulta: F, riasec: ['R', 'I'], patrocinado: false, ingreso: 'Curso probatorio · marzo 2027', descripcion: 'Producción agrícola y ganadera sostenible, suelos, cultivos y agronegocios.' },
  { slug: 'ciencias-educacion-kaaguy', nombre: 'Ciencias de la Educación', institucion: 'kaaguy', modalidad: 'Semipresencial', duracion: 4, arancelMensual: 0, habilitada: true, estado: 'naranja', fechaConsulta: F, riasec: ['S', 'A'], patrocinado: false, ingreso: 'Inscripción directa · marzo 2027', descripcion: 'Docencia, gestión educativa y diseño de propuestas pedagógicas.' },
  { slug: 'ingenieria-informatica-nanduti', nombre: 'Ingeniería Informática', institucion: 'nanduti', modalidad: 'Presencial', duracion: 5, arancelMensual: 1650000, habilitada: true, estado: 'verde', fechaConsulta: F, riasec: ['I', 'R', 'C'], patrocinado: true, ingreso: 'Curso de nivelación · febrero 2027', descripcion: 'Desarrollo de software, redes, datos y sistemas, con laboratorio desde el primer año.' },
  { slug: 'administracion-nanduti', nombre: 'Administración de Empresas', institucion: 'nanduti', modalidad: 'Semipresencial', duracion: 4, arancelMensual: 1200000, habilitada: true, estado: 'amarillo', fechaConsulta: F, riasec: ['E', 'C'], patrocinado: true, ingreso: 'Inscripción directa · todo el año', descripcion: 'Gestión de organizaciones, finanzas, personas y proyectos.' },
  { slug: 'psicologia-lago', nombre: 'Psicología', institucion: 'ypacarai', modalidad: 'Presencial', duracion: 5, arancelMensual: 1400000, habilitada: true, estado: 'verde', fechaConsulta: F, riasec: ['S', 'I', 'A'], patrocinado: false, ingreso: 'Entrevista y curso de ingreso · febrero 2027', descripcion: 'Comprensión del comportamiento humano en salud, educación y organizaciones.' },
  { slug: 'arquitectura-lago', nombre: 'Arquitectura', institucion: 'ypacarai', modalidad: 'Presencial', duracion: 5, arancelMensual: 1750000, habilitada: true, estado: 'amarillo', fechaConsulta: F, riasec: ['A', 'R'], patrocinado: false, ingreso: 'Curso probatorio · febrero 2027', descripcion: 'Diseño de espacios, vivienda y ciudad, con talleres de proyecto.' },
  { slug: 'kinesiologia-lago', nombre: 'Kinesiología', institucion: 'ypacarai', modalidad: 'Presencial', duracion: 5, arancelMensual: 1500000, habilitada: false, estado: 'gris', fechaConsulta: F, riasec: ['S', 'R'], patrocinado: false, ingreso: '—', descripcion: 'Ejemplo de carrera SIN habilitación del CONES: la plataforma no la publica ni la recomienda (RN-01).' },
  { slug: 'diseno-grafico-yvaga', nombre: 'Diseño Gráfico', institucion: 'yvaga', modalidad: 'Presencial', duracion: 4, arancelMensual: 980000, habilitada: true, estado: 'naranja', fechaConsulta: F, riasec: ['A', 'E'], patrocinado: false, ingreso: 'Inscripción directa · todo el año', descripcion: 'Identidad visual, comunicación digital, ilustración y diseño editorial.' },
  { slug: 'derecho-yvaga', nombre: 'Derecho', institucion: 'yvaga', modalidad: 'Presencial', duracion: 5, arancelMensual: 1100000, habilitada: true, estado: 'gris', fechaConsulta: F, riasec: ['E', 'S'], patrocinado: false, ingreso: 'Inscripción directa · febrero 2027', descripcion: 'Formación jurídica para el ejercicio de la abogacía y la función pública.' },
  { slug: 'comunicacion-yvaga', nombre: 'Ciencias de la Comunicación', institucion: 'yvaga', modalidad: 'Semipresencial', duracion: 4, arancelMensual: 950000, habilitada: true, estado: 'naranja', fechaConsulta: F, riasec: ['A', 'S', 'E'], patrocinado: false, ingreso: 'Inscripción directa · todo el año', descripcion: 'Periodismo, producción audiovisual y comunicación estratégica.' },
  { slug: 'analisis-sistemas-mborayhu', nombre: 'Análisis de Sistemas', institucion: 'mborayhu', modalidad: 'Virtual', duracion: 4, arancelMensual: 850000, habilitada: true, estado: 'amarillo', fechaConsulta: F, riasec: ['I', 'C'], patrocinado: false, ingreso: 'Inscripción en línea · todo el año', descripcion: 'Análisis, programación y mantenimiento de sistemas de información.' },
  { slug: 'contabilidad-mborayhu', nombre: 'Contaduría Pública', institucion: 'mborayhu', modalidad: 'Presencial', duracion: 5, arancelMensual: 900000, habilitada: true, estado: 'verde', fechaConsulta: F, riasec: ['C', 'E'], patrocinado: false, ingreso: 'Inscripción directa · febrero 2027', descripcion: 'Contabilidad, auditoría, impuestos y finanzas de empresas.' },
  { slug: 'marketing-mborayhu', nombre: 'Marketing Digital', institucion: 'mborayhu', modalidad: 'Virtual', duracion: 4, arancelMensual: 800000, habilitada: true, estado: 'amarillo', fechaConsulta: F, riasec: ['E', 'A'], patrocinado: true, ingreso: 'Inscripción en línea · todo el año', descripcion: 'Estrategia digital, contenidos, redes sociales y análisis de datos de clientes.' },
];

/** Estado regulatorio: lo que ve el estudiante. Textos en castellano claro (RN-07). */
export const ESTADOS: Record<Estado, { nombre: string; corto: string; mensaje: string; clase: string; vendeContactos: boolean }> = {
  verde: { nombre: 'Verde', corto: 'Habilitada y acreditada', mensaje: 'Habilitada por el CONES y acreditada por la ANEAES: tiene sello de calidad.', clase: 'bg-sema-verde', vendeContactos: true },
  amarillo: { nombre: 'Amarillo', corto: 'En proceso de acreditación', mensaje: 'Habilitada; su acreditación está en curso. Desde 2028 el registro del título exige acreditación.', clase: 'bg-sema-amarillo', vendeContactos: true },
  naranja: { nombre: 'Naranja', corto: 'Sin sello de calidad', mensaje: 'Habilitada, sin acreditación ni proceso informado. Consultá a la institución.', clase: 'bg-sema-naranja', vendeContactos: false },
  gris: { nombre: 'Gris', corto: 'Sin dato oficial', mensaje: 'No encontramos su registro oficial de acreditación. No se promociona.', clase: 'bg-sema-gris', vendeContactos: false },
};

export const LETRAS: Record<Letra, string> = { R: 'Realista', I: 'Investigador', A: 'Artístico', S: 'Social', E: 'Emprendedor', C: 'Convencional' };

/** Solo se publican carreras con habilitación del CONES (RN-01). */
export const publicadas = (): Carrera[] => CARRERAS.filter((c) => c.habilitada);
export const institucion = (id: string): Institucion => INSTITUCIONES.find((i) => i.id === id)!;
export const gs = (n: number): string => (n === 0 ? 'Sin arancel' : `Gs. ${n.toLocaleString('es-PY')} / mes`);
export const fecha = (s: string): string => { const [a, m, d] = s.split('-'); return `${d}-${m}-${a}`; };

/** Lo que necesita el navegador (buscador y test), ya unido con su institución. */
export const paraCliente = () => publicadas().map((c) => {
  const i = institucion(c.institucion);
  return { ...c, institucionNombre: i.nombre, sigla: i.sigla, tipo: i.tipo, ciudad: i.ciudad, departamento: i.departamento };
});
export type CarreraCliente = ReturnType<typeof paraCliente>[number];

/** Rutas iguales a las de Elige Tu Futuro (Chile). */
export const RUTAS = { inicio: '/', test: '/herramientas/test-vocacional/', buscador: '/herramientas/buscador/', carrera: (slug: string) => `/carrera/${slug}/` };
