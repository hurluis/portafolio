import { translate, type Language } from "@/shared/kernel/language";
import { find, findAll } from "@/shared/ui/dom";

import { emailLink } from "../domain/channels";
import { EMPTY_DRAFT, isHandwritten, refreshDraft, type Draft } from "../domain/draft";
import { composeInquiry, type InquiryOption, type InquiryPathId } from "../domain/inquiry";
import type { ContactDetails } from "./contact-links";
import type { ContactContent } from "./contact-section";

/** Lo que la persona lleva escrito y marcado. Sobrevive al cambio de idioma. */
export interface ContactProgress {
  readonly answers: readonly (readonly [name: string, value: string])[];
  readonly draft: Draft;
}

export interface ContactForm {
  choosePath(path: InquiryPathId): void;
  progress(): ContactProgress;
}

async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function mountContact(
  root: ParentNode,
  deps: {
    contact: ContactDetails;
    content: ContactContent;
    language: Language;
    resume: ContactProgress | null;
    onVisitorName(name: string): void;
  },
): ContactForm {
  const { contact, content, language, resume } = deps;
  const { composer, labels } = content;
  const section = find("#contacto", root);
  const form = find<HTMLFormElement>("form", section);
  const message = find<HTMLTextAreaElement>("textarea", form);
  const name = find<HTMLInputElement>("[name=name]", form);
  const send = find<HTMLAnchorElement>("[data-send]", form);
  const notice = find("[data-notice]", form);
  let draft = resume?.draft ?? EMPTY_DRAFT;

  const currentPath = () => {
    const chosen = new FormData(form).get("path");
    const path = composer.paths.find(({ id }) => id === chosen) ?? composer.paths[0];
    if (!path) throw new Error("El formulario necesita al menos un motivo de contacto");
    return path;
  };

  function pick(options: readonly InquiryOption[], field: string): readonly InquiryOption[] {
    const chosen = new FormData(form).getAll(field);
    return options.filter(({ id }) => chosen.includes(id));
  }

  function updateSendLink(): void {
    const subject = translate(currentPath().subject, language);
    send.href = emailLink(contact.email, { subject, body: message.value });
  }

  function compose(): void {
    const path = currentPath();
    findAll<HTMLFieldSetElement>("fieldset", form).forEach((fieldset) => {
      fieldset.hidden = fieldset.disabled = fieldset.dataset["path"] !== path.id;
    });
    find("[data-name-label]", form).textContent = translate(path.nameLabel, language);

    const [kind = null] = pick(path.kinds.options, `radio-${path.id}`);
    const needs = pick(path.needs.options, `checkbox-${path.id}`);
    const inquiry = { name: name.value, kind, needs };
    draft = refreshDraft(draft, composeInquiry(inquiry, path.message, language));
    message.value = draft.text;
    notice.textContent = isHandwritten(draft) ? translate(composer.handwritten, language) : "";
    updateSendLink();
  }

  form.addEventListener("submit", (event) => event.preventDefault());
  form.addEventListener("input", (event) => {
    if (event.target === message) {
      draft = { ...draft, text: message.value };
      updateSendLink();
      return;
    }
    compose();
    if (event.target === name) deps.onVisitorName(name.value);
  });

  find("[data-copy-message]", form).addEventListener("click", async () => {
    const copied = await copy(message.value);
    notice.textContent = translate(copied ? labels.copied : labels.notCopied, language);
    if (!copied) message.select();
  });
  const copyAddress = find("[data-copy-address]", section);
  copyAddress.addEventListener("click", async () => {
    const copied = await copy(contact.email);
    const status = find("[role=status]", copyAddress);
    status.textContent = translate(copied ? labels.copied : labels.notCopied, language);
  });

  for (const [field, value] of resume?.answers ?? []) {
    if (field === "name") name.value = value;
    for (const input of findAll<HTMLInputElement>("input:not([name=name])", form)) {
      if (input.name === field && input.value === value) input.checked = true;
    }
  }
  compose();

  return {
    choosePath(path) {
      find<HTMLInputElement>(`[name=path][value=${path}]`, form).checked = true;
      compose();
    },
    progress: () => ({
      draft,
      answers: findAll<HTMLInputElement>("input", form)
        .filter((input) => input === name || input.checked)
        .map((input) => [input.name, input.value] as const),
    }),
  };
}
