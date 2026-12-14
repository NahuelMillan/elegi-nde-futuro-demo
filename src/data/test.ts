// Test vocacional: mismas 12 preguntas que el test de eligetufuturo.cl (modelo RIASEC de Holland),
// adaptadas al voseo paraguayo. Cada opción suma un punto a una dimensión. Las recomendaciones las calcula
// Supabase con public.recomendar_carreras() sobre las ofertas reales (etl/supabase/07_test_vocacional.sql).
import { DEPARTAMENTOS_BD } from './contenido';

export type Letra = 'R' | 'I' | 'A' | 'S' | 'E' | 'C';

export const DIMENSIONES: Record<Letra, { nombre: string; descripcion: string }> = {
  R: { nombre: 'Realista', descripcion: 'Te gusta lo concreto: construir, reparar y resolver cosas con las manos y con herramientas.' },
  I: { nombre: 'Investigador', descripcion: 'Te mueve entender cómo funcionan las cosas: analizar, preguntar y descubrir.' },
  A: { nombre: 'Artístico', descripcion: 'Te gusta crear, expresarte y proponer ideas originales.' },
  S: { nombre: 'Social', descripcion: 'Te motiva ayudar, enseñar y trabajar con personas.' },
  E: { nombre: 'Emprendedor', descripcion: 'Te gusta liderar, convencer y poner proyectos en marcha.' },
  C: { nombre: 'Convencional', descripcion: 'Te sentís cómodo con el orden, los datos y los procesos claros.' },
};

/** Íconos (trazos de 24×24, estilo Lucide) para las opciones. */
export const ICONOS: Record<string, string> = {
  microscopio: 'M6 18h8M3 22h18M14 22a7 7 0 1 0 0-14h-1M9 14h2M9 12a2 2 0 0 1-2-2V6h6v4a2 2 0 0 1-2 2ZM12 6V3a1 1 0 0 0-1-1H9a1 1 0 0 0-1 1v3',
  corazon: 'M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5',
  tendencia: 'M22 7 13.5 15.5 8.5 10.5 2 17M16 7h6v6',
  documento: 'M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7ZM14 2v4a2 2 0 0 0 2 2h4M10 9H8M16 13H8M16 17H8',
  calculadora: 'M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM8 6h8M16 14v4M16 10h.01M12 10h.01M8 10h.01M12 14h.01M8 14h.01M12 18h.01M8 18h.01',
  paleta: 'M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8zM13.5 6.5h.01M17.5 10.5h.01M6.5 12.5h.01M8.5 7.5h.01',
  personas: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  maletin: 'M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16M4 6h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z',
  llave: 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z',
  martillo: 'm15 12-9.373 9.373a1 1 0 0 1-3.001-3L12 9M18 15l4-4M21.5 11.5l-1.914-1.914A2 2 0 0 1 19 8.172v-.344a2 2 0 0 0-.586-1.414l-1.657-1.657A6 6 0 0 0 12.516 3H9l1.243 1.243A6 6 0 0 1 12 8.485V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5',
  codigo: 'm16 18 6-6-6-6M8 6l-6 6 6 6',
  idea: 'M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5M9 18h6M10 22h4',
  ubicacion: 'M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
  pantalla: 'M20 3H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2ZM8 21h8M12 17v4',
  edificio: 'M10 18v-7M11.12 2.198a2 2 0 0 1 1.76.006l7.866 3.847c.476.233.31.949-.22.949H3.474c-.53 0-.695-.716-.22-.949zM14 18v-7M18 18v-7M3 22h18M6 18v-7',
  birrete: 'M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0zM22 10v6M6 12.5V16a6 3 0 0 0 12 0v-3.5',
  igual: 'M5 9h14M5 15h14',
};

export interface Opcion { texto: string; letra: Letra; icono: keyof typeof ICONOS }
export interface Pregunta { pregunta: string; opciones: Opcion[] }

export const PREGUNTAS: Pregunta[] = [
  { pregunta: 'En tu día a día, ¿qué actividad te da más satisfacción?', opciones: [
    { texto: 'Investigar el porqué de las cosas y entender cómo funcionan', letra: 'I', icono: 'microscopio' },
    { texto: 'Escuchar a un amigo con un problema y ayudarlo a resolverlo', letra: 'S', icono: 'corazon' },
    { texto: 'Convencer a otros de una idea y ponerla en marcha', letra: 'E', icono: 'tendencia' },
    { texto: 'Dejar todo ordenado, clasificado y bajo control', letra: 'C', icono: 'documento' },
  ] },
  { pregunta: 'Si organizaras un evento grande, ¿cuál sería tu rol natural?', opciones: [
    { texto: 'Llevar el presupuesto y la logística en una planilla', letra: 'C', icono: 'calculadora' },
    { texto: 'Diseñar la identidad visual y la decoración', letra: 'A', icono: 'paleta' },
    { texto: 'Liderar al equipo, conseguir auspiciantes y decidir', letra: 'E', icono: 'tendencia' },
    { texto: 'Medir la asistencia y analizar qué funcionó y qué no', letra: 'I', icono: 'microscopio' },
  ] },
  { pregunta: '¿Cómo preferís enfrentar un problema difícil?', opciones: [
    { texto: 'Con lógica, fórmulas o código hasta dar con la solución', letra: 'I', icono: 'codigo' },
    { texto: 'Ordenando los datos paso a paso, de forma sistemática', letra: 'C', icono: 'documento' },
    { texto: 'Buscando un enfoque original que nadie haya probado', letra: 'A', icono: 'idea' },
    { texto: 'Hablando con quienes lo viven para entender qué necesitan', letra: 'S', icono: 'personas' },
  ] },
  { pregunta: '¿Qué tipo de proyecto del colegio te entusiasma más?', opciones: [
    { texto: 'Un experimento con hipótesis y resultados para analizar', letra: 'I', icono: 'microscopio' },
    { texto: 'Una campaña visual o audiovisual', letra: 'A', icono: 'paleta' },
    { texto: 'Un plan de ayuda para la comunidad', letra: 'S', icono: 'personas' },
    { texto: 'Un emprendimiento que pueda generar ingresos de verdad', letra: 'E', icono: 'maletin' },
  ] },
  { pregunta: 'Cuando trabajás en equipo, ¿en qué rol destacás?', opciones: [
    { texto: 'Coordinando al grupo y tomando las decisiones clave', letra: 'E', icono: 'maletin' },
    { texto: 'Resolviendo la parte técnica y práctica del trabajo', letra: 'R', icono: 'llave' },
    { texto: 'Cuidando que nadie quede afuera y que el grupo funcione', letra: 'S', icono: 'corazon' },
    { texto: 'Ordenando el cronograma, los documentos y las entregas', letra: 'C', icono: 'documento' },
  ] },
  { pregunta: '¿Cuál de estas materias te sale más natural?', opciones: [
    { texto: 'Talleres, tecnología y trabajo con las manos', letra: 'R', icono: 'martillo' },
    { texto: 'Lengua, arte y expresión', letra: 'A', icono: 'paleta' },
    { texto: 'Economía, debate y actualidad', letra: 'E', icono: 'tendencia' },
    { texto: 'Contabilidad, planillas y todo lo que tiene que cuadrar', letra: 'C', icono: 'calculadora' },
  ] },
  { pregunta: '¿Qué logro te haría sentir más orgulloso u orgullosa dentro de cinco años?', opciones: [
    { texto: 'Haber construido algo que funciona y se usa todos los días', letra: 'R', icono: 'martillo' },
    { texto: 'Haber creado una obra o un proyecto que la gente reconozca', letra: 'A', icono: 'paleta' },
    { texto: 'Haber cambiado para mejor la vida de otras personas', letra: 'S', icono: 'corazon' },
    { texto: 'Ser la persona en quien todos confían para que nada falle', letra: 'C', icono: 'documento' },
  ] },
  { pregunta: 'En un trabajo ideal, ¿cómo sería tu rutina?', opciones: [
    { texto: 'En obra, en un taller o en una planta, con trabajo concreto', letra: 'R', icono: 'llave' },
    { texto: 'Con libertad para crear y proponer cosas nuevas', letra: 'A', icono: 'idea' },
    { texto: 'Rodeado de gente, colaborando todo el tiempo', letra: 'S', icono: 'personas' },
    { texto: 'Con metas exigentes y decisiones que dependen de mí', letra: 'E', icono: 'maletin' },
  ] },
  { pregunta: 'Si eligieras una actividad extracurricular, sería:', opciones: [
    { texto: 'Club de robótica o programación', letra: 'I', icono: 'codigo' },
    { texto: 'Taller de mecánica, electricidad o construcción', letra: 'R', icono: 'martillo' },
    { texto: 'Voluntariado o tutorías para otros estudiantes', letra: 'S', icono: 'corazon' },
    { texto: 'Tesorería o administración del centro de estudiantes', letra: 'C', icono: 'calculadora' },
  ] },
  { pregunta: '¿Cómo tomás las decisiones importantes?', opciones: [
    { texto: 'Analizando datos, pros y contras en detalle', letra: 'I', icono: 'microscopio' },
    { texto: 'Probando en la práctica hasta ver qué funciona', letra: 'R', icono: 'llave' },
    { texto: 'Escuchando a personas con experiencia en el tema', letra: 'S', icono: 'personas' },
    { texto: 'Evaluando la oportunidad y lanzándome si vale la pena', letra: 'E', icono: 'tendencia' },
  ] },
  { pregunta: '¿Qué lugar de trabajo te motiva más?', opciones: [
    { texto: 'Laboratorios, análisis técnico o investigación', letra: 'I', icono: 'microscopio' },
    { texto: 'Obras, talleres o plantas de producción', letra: 'R', icono: 'martillo' },
    { texto: 'Estudios de diseño, medios o productoras', letra: 'A', icono: 'paleta' },
    { texto: 'Oficinas donde todo esté ordenado y al día', letra: 'C', icono: 'documento' },
  ] },
  { pregunta: 'Frente a una tarea nueva, ¿qué te describe mejor?', opciones: [
    { texto: 'Busco cómo se hace bien y lo repito con precisión', letra: 'I', icono: 'codigo' },
    { texto: 'Me enfoco en un resultado concreto y que sirva', letra: 'R', icono: 'llave' },
    { texto: 'Experimento hasta encontrar una solución propia', letra: 'A', icono: 'paleta' },
    { texto: 'Pienso cómo llevarla más lejos de lo que me pidieron', letra: 'E', icono: 'maletin' },
  ] },
];

/** Preguntas de contexto: ordenan las recomendaciones (solo el tipo de carrera filtra). `valor` null = me da lo mismo. */
export interface OpcionContexto { texto: string; valor: string | null; icono?: keyof typeof ICONOS }
export const CONTEXTO: { clave: 'departamento' | 'modalidad' | 'gestion' | 'nivel'; pregunta: string; ayuda: string; columnas: 2 | 3; opciones: OpcionContexto[] }[] = [
  {
    clave: 'departamento', pregunta: '¿En qué departamento te gustaría estudiar?', columnas: 3,
    ayuda: 'Para mostrarte carreras que puedas cursar de verdad, sin mudarte si no querés.',
    opciones: [...DEPARTAMENTOS_BD.map((d) => ({ texto: d.nombre === 'Capital' ? 'Asunción (Capital)' : d.nombre, valor: d.nombre })), { texto: 'Me da lo mismo', valor: null }],
  },
  {
    clave: 'modalidad', pregunta: '¿Cómo te gustaría cursar?', columnas: 2,
    ayuda: 'Si trabajás o vivís lejos, una carrera semipresencial o a distancia puede ser más fácil de sostener.',
    opciones: [
      { texto: 'Presencial, yendo a clases', valor: 'Presencial', icono: 'edificio' },
      { texto: 'Semipresencial', valor: 'Semipresencial', icono: 'igual' },
      { texto: 'A distancia o virtual', valor: 'A distancia', icono: 'pantalla' },
      { texto: 'Me da lo mismo', valor: null },
    ],
  },
  {
    clave: 'gestion', pregunta: '¿Qué tipo de institución preferís?', columnas: 2,
    ayuda: 'En las universidades públicas podrías estudiar sin pagar arancel con Arancel Cero, si cumplís las condiciones.',
    opciones: [
      { texto: 'Pública (puede aplicar Arancel Cero)', valor: 'Oficial', icono: 'edificio' },
      { texto: 'Privada', valor: 'Privado', icono: 'maletin' },
      { texto: 'Me da lo mismo', valor: null },
    ],
  },
  {
    clave: 'nivel', pregunta: '¿Qué tipo de carrera estás buscando?', columnas: 2,
    ayuda: 'Una tecnicatura es más corta y práctica; un profesorado te prepara para enseñar.',
    opciones: [
      { texto: 'Carrera universitaria', valor: 'Grado', icono: 'birrete' },
      { texto: 'Tecnicatura superior', valor: 'Tecnico superior', icono: 'llave' },
      { texto: 'Profesorado', valor: 'Formacion docente', icono: 'personas' },
      { texto: 'Todavía no sé', valor: null },
    ],
  },
];

export const FRASES_ANALISIS = [
  'Calculando tu perfil de intereses…',
  'Cruzando con las carreras habilitadas en Paraguay…',
  'Revisando departamentos, modalidades e instituciones…',
  'Ordenando tus mejores opciones…',
];
