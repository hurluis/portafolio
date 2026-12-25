import type { Text, Translator } from "@/shared/kernel/language";
import { icon } from "@/shared/ui/elements";
import { html, type Markup } from "@/shared/ui/html";

import { emailLink } from "../domain/channels";
import type { InquiryMessage, InquiryOption, InquiryPathId } from "../domain/inquiry";
import type { ContactDetails } from "./contact-links";

export interface InquiryQuestion {
  readonly question: Text;
  readonly options: readonly InquiryOption[];
}

export interface InquiryPath {
  readonly id: InquiryPathId;
  readonly label: Text;
  readonly subject: Text;
  readonly nameLabel: Text;
  readonly kinds: InquiryQuestion;
  readonly needs: InquiryQuestion;
  readonly message: InquiryMessage;
}

export interface ContactContent {
  readonly title: Text;
  readonly lead: Text;
  readonly labels: {
    readonly email: Text;
    readonly emailAction: Text;
    readonly linkedin: Text;
    readonly github: Text;
    readonly copyAddress: Text;
    readonly copied: Text;
    readonly notCopied: Text;
  };
  readonly composer: {
    readonly title: Text;
    readonly lead: Text;
    readonly purpose: Text;
    readonly optional: Text;
    readonly message: Text;
    readonly send: Text;
    readonly copy: Text;
    readonly handwritten: Text;
    readonly paths: readonly InquiryPath[];
  };
}

const choice = (
  type: "radio" | "checkbox",
  name: string,
  { id, label }: { id: string; label: Text },
  t: Translator,
  checked = false,
): Markup =>
  html`<label
    ><input type="${type}" name="${name}" value="${id}" ${checked && html`checked`} /><span
      >${t(label)}</span
    ></label
  >`;

const question = (
  type: "radio" | "checkbox",
  path: InquiryPath,
  { question: legend, options }: InquiryQuestion,
  hidden: boolean,
  t: Translator,
): Markup =>
  html`<fieldset data-path="${path.id}" ${hidden && html`hidden disabled`}>
    <legend>${t(legend)}</legend>
    <div class="choices choices--small">
      ${options.map((option) => choice(type, `${type}-${path.id}`, option, t))}
    </div>
  </fieldset>`;

function directChannels(contact: ContactDetails, content: ContactContent, t: Translator): Markup {
  const { labels } = content;
  const channel = (id: string, url: string, name: string, detail: Text) =>
    html`<li class="channel">
      <a href="${url}" target="_blank" rel="noopener">
        ${icon(id)}<b>${name}</b><span>${t(detail)}</span>
      </a>
    </li>`;

  return html`<ul class="channels">
    <li class="channel channel--main">
      <a href="${emailLink(contact.email)}">
        ${icon("email")}<b>${t(labels.emailAction)}</b><span data-address>${contact.email}</span>
      </a>
      <button type="button" class="text-button" data-copy-address>
        ${icon("copy")}<span role="status">${t(labels.copyAddress)}</span>
      </button>
    </li>
    ${channel("linkedin", contact.linkedin, "LinkedIn", labels.linkedin)}
    ${channel("github", contact.github, "GitHub", labels.github)}
  </ul>`;
}

export function contactSection(
  contact: ContactDetails,
  content: ContactContent,
  t: Translator,
): Markup {
  const { composer } = content;
  const [first] = composer.paths;

  return html`<section class="solid" id="contacto">
    <div class="wide">
      <h2>${t(content.title)}</h2>
      <p class="lead">${t(content.lead)}</p>
      ${directChannels(contact, content, t)}
      <form class="composer">
        <div>
          <h3 class="subtitle">${t(composer.title)}</h3>
          <p class="lead">${t(composer.lead)}</p>
          <div class="choices" role="radiogroup" aria-label="${t(composer.purpose)}">
            ${composer.paths.map((path) => choice("radio", "path", path, t, path === first))}
          </div>
          ${composer.paths.flatMap((path) => [
            question("radio", path, path.kinds, path !== first, t),
            question("checkbox", path, path.needs, path !== first, t),
          ])}
          <label class="field">
            <span
              ><span data-name-label>${first && t(first.nameLabel)}</span>
              (${t(composer.optional)})</span
            >
            <input name="name" maxlength="60" autocomplete="organization" />
          </label>
        </div>
        <div class="letter">
          <label class="field">
            <span>${t(composer.message)}</span>
            <textarea name="message" rows="8"></textarea>
          </label>
          <div class="row">
            <a class="button button--primary" href="${emailLink(contact.email)}" data-send>
              ${icon("email")}${t(composer.send)}
            </a>
            <button type="button" class="button" data-copy-message>
              ${icon("copy")}${t(composer.copy)}
            </button>
          </div>
          <p class="note" role="status" data-notice></p>
        </div>
      </form>
    </div>
  </section>`;
}
