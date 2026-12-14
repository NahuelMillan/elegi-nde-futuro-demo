// El registro oficial escribe muchas carreras sin tildes ("Enfermeria"). Para mostrarlas, se corrigen las palabras
// más comunes. Solo cambia lo que se ve; los datos y la búsqueda (que ya ignora tildes) quedan igual.
const TILDES: Record<string, string> = {
  Administracion: 'Administración', Agronomica: 'Agronómica', Biotecnologia: 'Biotecnología', Contaduria: 'Contaduría',
  Economia: 'Economía', Ecologia: 'Ecología', Educacion: 'Educación', Enfermeria: 'Enfermería', Fisica: 'Física',
  Informatica: 'Informática', Ingenieria: 'Ingeniería', Mencion: 'Mención', Odontologia: 'Odontología',
  Produccion: 'Producción', Publica: 'Pública', Tecnologia: 'Tecnología', Psicologia: 'Psicología', Quimica: 'Química',
  Matematica: 'Matemática', Comunicacion: 'Comunicación', Nutricion: 'Nutrición', Kinesiologia: 'Kinesiología',
};

export const conTildes = (texto: string): string =>
  texto.replace(/[A-Za-zÁÉÍÓÚáéíóúÑñ]+/g, (palabra) => {
    const correcta = TILDES[palabra[0].toUpperCase() + palabra.slice(1).toLowerCase()];
    if (!correcta) return palabra;
    return palabra[0] === palabra[0].toLowerCase() ? correcta.toLowerCase() : correcta;
  });
