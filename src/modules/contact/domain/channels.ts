export interface Letter {
  readonly subject: string;
  readonly body: string;
}

/** Abre el programa de correo con la carta ya escrita. */
export function emailLink(address: string, letter?: Letter): string {
  if (!letter) return `mailto:${address}`;
  const body = letter.body.replace(/\r?\n/g, "\r\n");
  return `mailto:${address}?subject=${encodeURIComponent(letter.subject)}&body=${encodeURIComponent(body)}`;
}
