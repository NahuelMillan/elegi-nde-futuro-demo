// El registro oficial escribe muchas carreras sin tildes ("Enfermeria"). Para mostrarlas, se corrigen las palabras
// más comunes. Solo cambia lo que se ve; los datos y la búsqueda (que ya ignora tildes) quedan igual.
const TILDES: Record<string, string> = {
  Administracion: 'Administración', Agronomica: 'Agronómica', Biotecnologia: 'Biotecnología', Contaduria: 'Contaduría',
  Economia: 'Economía', Ecologia: 'Ecología', Educacion: 'Educación', Enfermeria: 'Enfermería', Fisica: 'Física',
  Informatica: 'Informática', Ingenieria: 'Ingeniería', Mencion: 'Mención', Odontologia: 'Odontología',
  Produccion: 'Producción', Publica: 'Pública', Tecnologia: 'Tecnología', Psicologia: 'Psicología', Quimica: 'Química',
  Matematica: 'Matemática', Comunicacion: 'Comunicación', Nutricion: 'Nutrición', Kinesiologia: 'Kinesiología',
  Gastronomia: 'Gastronomía', Electromecanica: 'Electromecánica', Mecatronica: 'Mecatrónica', Mecanica: 'Mecánica',
  Electronica: 'Electrónica', Electrica: 'Eléctrica', Electricas: 'Eléctricas', Energias: 'Energías', Basica: 'Básica',
  Basicas: 'Básicas', Pedagogica: 'Pedagógica', Didactica: 'Didáctica', Auditoria: 'Auditoría', Radiologia: 'Radiología',
  Tecnico: 'Técnico', Tecnica: 'Técnica', Tecnicas: 'Técnicas', Tecnicos: 'Técnicos', Tecnologico: 'Tecnológico',
  Clinico: 'Clínico', Clinica: 'Clínica', Metodologia: 'Metodología', Terapeutico: 'Terapéutico', Asesoria: 'Asesoría',
  Quirurgica: 'Quirúrgica', Tutoria: 'Tutoría', Publicas: 'Públicas', Publico: 'Público', Politica: 'Política',
  Politicas: 'Políticas', Agronomia: 'Agronomía', Bibliotecologia: 'Bibliotecología', Hoteleria: 'Hotelería',
  Cientifica: 'Científica', Criminalistica: 'Criminalística', Juridicas: 'Jurídicas', Grafico: 'Gráfico', Grafica: 'Gráfica',
  Estetica: 'Estética', Cirugia: 'Cirugía', Estrategica: 'Estratégica', Pediatrica: 'Pediátrica', Psicopedagogia: 'Psicopedagogía',
  Bancaria: 'Bancaria', Escribania: 'Escribanía', Fisico: 'Físico', Podologia: 'Podología', Cosmetologia: 'Cosmetología',
  Teologia: 'Teología', Bioquimica: 'Bioquímica', Informaticas: 'Informáticas', Academico: 'Académico', Academica: 'Académica',
  Diseno: 'Diseño', Gastronomica: 'Gastronómica', Pasteleria: 'Pastelería', Electronico: 'Electrónico', Electrico: 'Eléctrico', Automatizacion: 'Automatización', Energetica: 'Energética', Turistica: 'Turística', Gestion: 'Gestión', Mision: 'Misión', Vision: 'Visión', Logistica: 'Logística', Musica: 'Música', Aeronautica: 'Aeronáutica', Ingles: 'Inglés', Guarani: 'Guaraní',
};

export const conTildes = (texto: string): string =>
  texto.replace(/[A-Za-zÁÉÍÓÚáéíóúÑñ]+/g, (palabra) => {
    const correcta = TILDES[palabra[0].toUpperCase() + palabra.slice(1).toLowerCase()]
      // Toda palabra terminada en «cion» lleva tilde en español (Formacion → Formación, Evaluacion → Evaluación).
      ?? (/cion$/i.test(palabra) && palabra.length > 5 && palabra !== palabra.toUpperCase()
        ? `${palabra[0].toUpperCase()}${palabra.slice(1, -4).toLowerCase()}ción`
        : undefined);
    if (!correcta) return palabra;
    return palabra[0] === palabra[0].toLowerCase() ? correcta.toLowerCase() : correcta;
  });

// El registro oficial escribe las siglas como palabras ("Itc", "Snpp"). Se muestran en mayúsculas.
const SIGLAS = new Set([
  'Cdi', 'Cefi', 'Cep', 'Cfa', 'Cfp', 'Cte', 'Epo', 'Icm', 'Idt', 'Iga', 'Iles', 'Inac', 'Ipel', 'Ipes', 'Itc', 'Its',
  'Itsa', 'Pgi', 'Snpp', 'Trnp', 'Unae', 'Une', 'Satt', 'Tesa', 'Gpe', 'Sn', 'Sop', 'Pz', 'Cefocale', 'Cird',
]);
const conSiglas = (texto: string): string =>
  texto.replace(/[A-Za-z]+/g, (palabra) => (SIGLAS.has(palabra[0].toUpperCase() + palabra.slice(1).toLowerCase()) ? palabra.toUpperCase() : palabra));

/** Nombre de institución como se muestra: con tildes y siglas en mayúsculas ("Gastronomia Iga" → "Gastronomía IGA"). */
export const nombreVisible = (nombre: string): string => conSiglas(conTildes(nombre));
