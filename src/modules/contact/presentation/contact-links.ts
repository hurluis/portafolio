import type { Text, Translator } from "@/shared/kernel/language";
import { icon } from "@/shared/ui/elements";
import { html, type Markup } from "@/shared/ui/html";

import { emailLink } from "../domain/channels";

export interface ContactDetails {
  readonly email: string;
  readonly linkedin: string;
  readonly github: string;
}

export type ChannelId = "github" | "linkedin" | "email";

export interface Channel {
  readonly id: ChannelId;
  readonly label: Text;
  readonly url: string;
}

export const channels = (contact: ContactDetails, emailLabel: Text): readonly Channel[] => [
  { id: "github", label: "GitHub", url: contact.github },
  { id: "linkedin", label: "LinkedIn", url: contact.linkedin },
  { id: "email", label: emailLabel, url: emailLink(contact.email) },
];

/** Un canal de contacto. El correo abre el programa de la persona; los demás, otra pestaña. */
export const channelLink = (
  { id, label, url }: Channel,
  t: Translator,
  options: { className: string; iconOnly?: boolean; wall?: Text } = { className: "" },
): Markup =>
  html`<a
    class="${options.className}"
    href="${url}"
    data-channel="${id}"
    ${id !== "email" && html`target="_blank" rel="noopener"`}
    ${options.wall !== undefined && html`data-wall="${t(options.wall)}"`}
    >${icon(id)}<span class="${options.iconOnly && "visually-hidden"}">${t(label)}</span></a
  >`;
