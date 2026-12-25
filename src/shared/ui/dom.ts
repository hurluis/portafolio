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
