/** HTML ya escapado: lo único que `html` deja pasar tal cual. */
export class Markup {
  constructor(private readonly value: string) {}

  toString(): string {
    return this.value;
  }
}

export type Fragment = Markup | string | number | false | null | undefined | readonly Fragment[];

const ENTITIES: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
};

function render(fragment: Fragment): string {
  if (fragment instanceof Markup) return fragment.toString();
  if (typeof fragment === "object" && fragment !== null) return fragment.map(render).join("");
  if (fragment === false || fragment === null || fragment === undefined) return "";
  return String(fragment).replace(/[&<>"]/g, (character) => ENTITIES[character] ?? character);
}

/** Plantilla de HTML que escapa todo lo que recibe. Sirve igual al construir y en el navegador. */
export function html(strings: TemplateStringsArray, ...values: readonly Fragment[]): Markup {
  return new Markup(
    strings.reduce((page, string, i) => page + render(values[i - 1] ?? "") + string),
  );
}
