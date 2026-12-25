import type { Language, Text, Translator } from "@/shared/kernel/language";
import { find } from "@/shared/ui/dom";
import { factList, type Fact } from "@/shared/ui/elements";
import { html, type Markup } from "@/shared/ui/html";

import { describeElapsed, type Repository } from "../domain/activity";

export interface ProfileContent {
  readonly title: Text;
  readonly lead: Text;
  readonly facts: readonly Fact[];
  readonly latestWork: Text;
}

export const profileFacts = ({ facts, latestWork }: ProfileContent, t: Translator): Markup =>
  html`<dl class="facts facts--ruled">
    ${factList(facts, t)}
    <div data-latest-work hidden>
      <dt>${t(latestWork)}</dt>
      <dd></dd>
    </div>
  </dl>`;

export function showLatestWork(
  root: ParentNode,
  repository: Repository,
  language: Language,
  now: number,
): void {
  const row = find("[data-latest-work]", root);
  find("dd", row).innerHTML = html`<a href="${repository.url}" target="_blank" rel="noopener"
      >${repository.name}</a
    >, ${describeElapsed(repository.pushedAt, now, language)}`.toString();
  row.hidden = false;
}
