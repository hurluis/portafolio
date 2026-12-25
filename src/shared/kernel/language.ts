export const LANGUAGES = ["es", "en"] as const;

export type Language = (typeof LANGUAGES)[number];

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
