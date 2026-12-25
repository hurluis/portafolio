import { DEFAULT_LANGUAGE, type Language } from "@/shared/kernel/language";

import { renderHead } from "./document-head";
import { renderHeader } from "./header";
import { renderMain } from "./main-content";

export interface PageParts {
  readonly head: string;
  readonly header: string;
  readonly main: string;
}

/** La página completa en un idioma. Corre al construir y, en el navegador, al cambiar de idioma. */
export const renderPage = (language: Language = DEFAULT_LANGUAGE): PageParts => ({
  head: renderHead().toString(),
  header: renderHeader(language).toString(),
  main: renderMain(language).toString(),
});
