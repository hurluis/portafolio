import { translate, type Language, type Text } from "@/shared/kernel/language";

export type InquiryPathId = "business" | "team";

export interface InquiryOption {
  readonly id: string;
  readonly label: Text;
  /** Cómo se lee dentro de una frase, cuando no basta con pasar la primera letra a minúscula. */
  readonly phrase?: Text;
}

/** Frases del mensaje. `{name}`, `{kind}` y `{needs}` se reemplazan por lo que marcó la persona. */
export interface InquiryMessage {
  readonly opening: Text;
  readonly openingWithName: Text;
  readonly kind: Text;
  readonly needs: Text;
  readonly closing: Text;
}

export interface Inquiry {
  readonly name: string;
  readonly kind: InquiryOption | null;
  readonly needs: readonly InquiryOption[];
}

const inSentence = ({ label, phrase }: InquiryOption, language: Language): string => {
  if (phrase !== undefined) return translate(phrase, language);
  const text = translate(label, language);
  return text.charAt(0).toLowerCase() + text.slice(1);
};

/** Escribe el mensaje a partir de lo que se marcó. Lo que no se marcó, no se menciona. */
export function composeInquiry(
  { name, kind, needs }: Inquiry,
  message: InquiryMessage,
  language: Language,
): string {
  const say = (text: Text, values: Readonly<Record<string, string>> = {}) =>
    translate(text, language).replace(/\{(\w+)\}/g, (whole, key: string) => values[key] ?? whole);
  const list = new Intl.ListFormat(language, { type: "conjunction" });

  return [
    name.trim() ? say(message.openingWithName, { name: name.trim() }) : say(message.opening),
    kind && say(message.kind, { kind: inSentence(kind, language) }),
    needs.length > 0 &&
      say(message.needs, { needs: list.format(needs.map((need) => inSentence(need, language))) }),
    say(message.closing),
  ]
    .filter(Boolean)
    .join(" ");
}
