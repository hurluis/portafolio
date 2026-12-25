import type { Text, Translator } from "@/shared/kernel/language";
import { html, type Markup } from "@/shared/ui/html";

export interface Door {
  readonly title: Text;
  readonly text: Text;
  readonly image: Text;
  /** Sección a la que lleva. */
  readonly anchor: string;
}

export interface DoorsContent {
  readonly title: Text;
  readonly doors: readonly Door[];
}

/** Lo que hace la persona, en tres entradas del alto de la pantalla. */
export const doorsSection = ({ title, doors }: DoorsContent, t: Translator): Markup =>
  html`<section class="solid doors">
    <h2 class="visually-hidden">${t(title)}</h2>
    ${doors.map(
      (door) =>
        html`<a class="door" href="#${door.anchor}">
          <img src="${t(door.image)}" width="800" height="1500" loading="lazy" alt="" />
          <h3>${t(door.title)}</h3>
          <p>${t(door.text)}</p>
        </a>`,
    )}
  </section>`;
