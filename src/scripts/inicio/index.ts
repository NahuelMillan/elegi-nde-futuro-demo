// Punto de entrada de los scripts de la página de inicio.
import { iniciarCarrusel } from './carrusel';
import { iniciarAnimaciones } from './animaciones';
import { iniciarSemaforo, iniciarFaq } from './acordeon';

export { iniciarCarrusel, iniciarAnimaciones, iniciarSemaforo, iniciarFaq };

export function iniciarPaginaInicio(raiz: ParentNode = document): void {
  raiz.querySelectorAll<HTMLElement>('[data-carrusel]').forEach(iniciarCarrusel);
  iniciarAnimaciones(raiz);
  iniciarSemaforo(raiz);
  iniciarFaq(raiz);
}
