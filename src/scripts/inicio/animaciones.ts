// Muestra con animación los elementos `.aparece` cuando entran en pantalla.

const CLASE_VISIBLE = 'visible';
const UMBRAL_VISIBILIDAD = 0.2;

export function iniciarAnimaciones(raiz: ParentNode = document): void {
  const elementos = [...raiz.querySelectorAll<HTMLElement>('.aparece')];

  if (!('IntersectionObserver' in window)) {
    elementos.forEach((elemento) => elemento.classList.add(CLASE_VISIBLE));
    return;
  }

  const observador = new IntersectionObserver((entradas) => {
    entradas
      .filter((entrada) => entrada.isIntersecting)
      .forEach((entrada) => {
        entrada.target.classList.add(CLASE_VISIBLE);
        observador.unobserve(entrada.target);
      });
  }, { threshold: UMBRAL_VISIBILIDAD });

  elementos.forEach((elemento) => observador.observe(elemento));
}
