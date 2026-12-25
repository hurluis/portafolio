/** Busca un elemento que la plantilla garantiza. Si falta, es un error de programación. */
export function find<T extends Element = HTMLElement>(selector: string, root: ParentNode): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`No existe "${selector}"`);
  return element;
}

export const findAll = <T extends Element = HTMLElement>(
  selector: string,
  root: ParentNode,
): readonly T[] => [...root.querySelectorAll<T>(selector)];

/** Observa elementos hasta que la página cambia. */
export function observe(
  elements: Iterable<Element>,
  options: IntersectionObserverInit & { signal: AbortSignal },
  onChange: (entry: IntersectionObserverEntry, observer: IntersectionObserver) => void,
): void {
  const observer = new IntersectionObserver(
    (entries) => entries.forEach((entry) => onChange(entry, observer)),
    options,
  );
  for (const element of elements) observer.observe(element);
  options.signal.addEventListener("abort", () => observer.disconnect());
}

/** Marca con `data-seen` lo que ya apareció una vez. La animación vive en los estilos. */
export function revealOnce(elements: Iterable<HTMLElement>, signal: AbortSignal): void {
  observe(elements, { signal, threshold: 0.2 }, ({ target, isIntersecting }, observer) => {
    if (!isIntersecting) return;
    (target as HTMLElement).dataset["seen"] = "";
    observer.unobserve(target);
  });
}

/** Lo que tarda en cerrarse una sección plegable, con un margen. */
const FOLD_MS = 400;

/**
 * En las listas que se abren de a una, abrir una cierra la otra. Si la otra estaba arriba, la página
 * se corre y lo recién abierto se pierde: aquí el título tocado se queda quieto bajo el dedo.
 */
export function holdTappedSummary(root: HTMLElement, signal: AbortSignal): void {
  root.addEventListener(
    "click",
    ({ target }) => {
      const summary = (target as Element).closest("details[name] > summary");
      if (!summary) return;
      const { top } = summary.getBoundingClientRect();
      let end = 0;
      const hold = (now: number): void => {
        // Se cuenta desde el primer cuadro, que es cuando empieza a cerrarse: puede tardar en llegar.
        end ||= now + FOLD_MS;
        window.scrollBy({ top: summary.getBoundingClientRect().top - top, behavior: "instant" });
        if (now < end) requestAnimationFrame(hold);
      };
      requestAnimationFrame(hold);
    },
    { signal },
  );
}
