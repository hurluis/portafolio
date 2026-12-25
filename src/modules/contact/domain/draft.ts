/** El texto que ve la persona y la última versión que se escribió sola. */
export interface Draft {
  readonly text: string;
  readonly generated: string;
}

export const EMPTY_DRAFT: Draft = { text: "", generated: "" };

/** La persona cambió el mensaje, así que ya es suyo y no se vuelve a tocar. */
export const isHandwritten = ({ text, generated }: Draft): boolean =>
  text.trim() !== "" && !text.includes(generated);

/** Actualiza la parte que se escribió sola y respeta lo que la persona agregó alrededor. */
export function refreshDraft(draft: Draft, next: string): Draft {
  if (isHandwritten(draft)) return draft;
  const text = draft.text.trim() ? draft.text.replace(draft.generated, () => next) : next;
  return { text, generated: next };
}
