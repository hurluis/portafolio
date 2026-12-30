import { find, findAll, observe } from "@/shared/ui/dom";

/**
 * Ilumina en el menú la sección que va por la mitad de la pantalla. Donde el menú está guardado, la
 * dice debajo del nombre.
 */
export function followSection(header: HTMLElement, main: HTMLElement, signal: AbortSignal): void {
  const links = findAll<HTMLAnchorElement>('nav a[href^="#"]', header);
  const here = find("[data-here]", header);
  const names = new Map(links.map(({ hash, textContent }) => [hash.slice(1), textContent]));

  // Una sección sin entrada en el menú hace parte de la última que sí la tiene, si no dice otra.
  const chapters = new Map<Element, string>();
  let chapter = "";
  for (const section of main.children) {
    const listed = [section, ...findAll("[id]", section)].find(({ id }) => names.has(id));
    chapter = section.getAttribute("data-chapter") ?? listed?.id ?? chapter;
    chapters.set(section, chapter);
  }

  observe(
    chapters.keys(),
    { signal, rootMargin: "-45% 0px -55% 0px" },
    ({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      const current = chapters.get(target) ?? "";
      here.textContent = names.get(current) ?? "";
      for (const link of links) {
        if (link.hash === `#${current}`) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      }
    },
  );
}
