export const LANGUAGES = ["en", "es"] as const;

export type Language = (typeof LANGUAGES)[number];

/** Con el que abre la página. */
export const DEFAULT_LANGUAGE: Language = "en";

/** El idioma que pide una dirección (`?lang=es`). Si no pide uno conocido, el de siempre. */
export const languageFrom = (query: string): Language => {
  const asked = new URLSearchParams(query).get("lang");
  return LANGUAGES.find((known) => known === asked) ?? DEFAULT_LANGUAGE;
};

/** Un valor con sus dos versiones. */
export interface Localized<T = string> {
  readonly es: T;
  readonly en: T;
}

/** Un texto que cambia con el idioma, o uno igual en los dos (por ejemplo, un nombre propio). */
export type Text = string | Localized;

export const both = <T>(es: T, en: T): Localized<T> => ({ es, en });

export const translate = (text: Text, language: Language): string =>
  typeof text === "string" ? text : text[language];

export const otherLanguage = (language: Language): Language => (language === "es" ? "en" : "es");

export type Translator = (text: Text) => string;

export const translatorFor =
  (language: Language): Translator =>
  (text) =>
    translate(text, language);
