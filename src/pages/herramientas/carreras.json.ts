// Archivo estático /herramientas/carreras.json con todas las carreras activas del catálogo, para el buscador.
import { datosParaBuscador } from '../../data/catalogo';

export const GET = () => new Response(JSON.stringify(datosParaBuscador()), { headers: { 'Content-Type': 'application/json' } });
