import type { Text, Translator } from "@/shared/kernel/language";
import { factList, type Fact } from "@/shared/ui/elements";
import { html, type Markup } from "@/shared/ui/html";

export interface CommerceContent {
  readonly title: Text;
  readonly facts: readonly Fact[];
  readonly figure: {
    readonly image: string;
    readonly width: number;
    readonly height: number;
    readonly caption: Text;
  };
}

export const commerceSection = ({ title, facts, figure }: CommerceContent, t: Translator): Markup =>
  html`<section class="solid">
    <div class="wide commerce">
      <div>
        <h2>${t(title)}</h2>
        <dl class="facts facts--ruled">${factList(facts, t)}</dl>
      </div>
      <figure data-reveal>
        <img
          src="${figure.image}"
          width="${figure.width}"
          height="${figure.height}"
          loading="lazy"
          alt="${t(figure.caption)}"
        />
        <figcaption>${t(figure.caption)}</figcaption>
      </figure>
    </div>
  </section>`;
