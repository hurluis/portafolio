import type { Text, Translator } from "@/shared/kernel/language";
import type { Point } from "@/shared/ui/elements";
import { html, type Markup } from "@/shared/ui/html";

export interface ProcessContent {
  readonly title: Text;
  readonly steps: readonly Point[];
}

export const processSection = ({ title, steps }: ProcessContent, t: Translator): Markup =>
  html`<section class="solid">
    <div class="wide">
      <h2>${t(title)}</h2>
      <ol class="steps" data-reveal>
        ${steps.map(
          (step, index) =>
            html`<li style="--i: ${index}">
              <h3>${t(step.title)}</h3>
              <p>${t(step.text)}</p>
            </li>`,
        )}
      </ol>
    </div>
  </section>`;
