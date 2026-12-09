// Acordeón accesible: un elemento abierto a la vez dentro de cada grupo.
// Cada elemento tiene un <button> con aria-controls; el estilo lo pone la clase `abierto`.

const CLASE_ABIERTO = 'abierto';

function marcarAbierto(item: HTMLElement, abierto: boolean): void {
  item.classList.toggle(CLASE_ABIERTO, abierto);
  item.querySelector('button')?.setAttribute('aria-expanded', String(abierto));
}

export function iniciarAcordeon(items: HTMLElement[]): void {
  items.forEach((item) => {
    item.querySelector('button')?.addEventListener('click', () => {
      const debeAbrirse = !item.classList.contains(CLASE_ABIERTO);
      items.forEach((otro) => marcarAbierto(otro, false));
      if (debeAbrirse) marcarAbierto(item, true);
    });
  });
}

/** Semáforo: cada estado muestra su título y al tocarlo despliega la descripción. */
export function iniciarSemaforo(raiz: ParentNode = document): void {
  iniciarAcordeon([...raiz.querySelectorAll<HTMLElement>('[data-sem]')]);
}

/** Preguntas frecuentes: mismo comportamiento, grupo independiente del semáforo. */
export function iniciarFaq(raiz: ParentNode = document): void {
  iniciarAcordeon([...raiz.querySelectorAll<HTMLElement>('[data-faq]')]);
}
