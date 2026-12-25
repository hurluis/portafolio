import { contact, contactContent } from "@/content/contact";
import { landingforge } from "@/content/landingforge";
import {
  mountContact,
  type ContactForm,
  type ContactProgress,
  type InquiryPathId,
} from "@/modules/contact";
import {
  getLatestWork,
  githubRepositoryGateway,
  mountProjects,
  mountSkills,
  sessionActivityCache,
  showLatestWork,
} from "@/modules/portfolio";
import { mountChecks, mountTally } from "@/modules/quality";
import { mountShowcase } from "@/modules/showcase";
import type { SceneSignal } from "@/modules/stage";
import type { Language } from "@/shared/kernel/language";
import { mountClips } from "@/shared/ui/clip";
import { findAll, holdTappedSummary, revealOnce } from "@/shared/ui/dom";

const GITHUB_USER = "hurluis";

/** Lo que la persona ya hizo en la página y no debe perder al cambiar de idioma. */
export interface PageProgress {
  readonly contact: ContactProgress;
}

export interface MountedPage {
  progress(): PageProgress;
}

/** Conecta el comportamiento de cada sección con la página ya escrita. */
export function mountPage(
  root: HTMLElement,
  deps: {
    language: Language;
    still: boolean;
    resume: PageProgress | null;
    signal: AbortSignal;
    sendToStage(signal: SceneSignal): void;
  },
): MountedPage {
  const { language, still, resume, signal, sendToStage } = deps;

  const form = mountContact(root, {
    contact,
    content: contactContent,
    language,
    resume: resume?.contact ?? null,
    onVisitorName: (name) => sendToStage({ type: "visitor", name }),
  });
  mountSkills(root, signal);
  mountProjects(root, signal);
  mountTally(root);
  mountChecks(root, still, signal);
  mountShowcase(root, {
    chapters: landingforge.chapters,
    duration: landingforge.duration,
    still,
    signal,
  });
  mountClips(root, still, signal);
  mountInquiryLinks(root, form);
  mountWallAnswers(root, sendToStage);
  holdTappedSummary(root, signal);
  revealOnce(findAll("[data-reveal]", root), signal);
  void announceLatestWork(root, language, signal);

  return {
    progress: () => ({ contact: form.progress() }),
  };
}

/** Los botones de la portada llegan al contacto con el motivo ya escogido. */
function mountInquiryLinks(root: HTMLElement, form: ContactForm): void {
  for (const link of findAll("[data-inquiry]", root)) {
    link.addEventListener("click", () => form.choosePath(link.dataset["inquiry"] as InquiryPathId));
  }
}

/** El muro escribe lo que la persona está señalando y, al soltarlo, vuelve a lo suyo. */
function mountWallAnswers(root: HTMLElement, sendToStage: (signal: SceneSignal) => void): void {
  for (const element of findAll("[data-wall]", root)) {
    const write = (text: string) => () => sendToStage({ type: "write", text });
    const answer = write(element.dataset["wall"] ?? "");
    const rest = write("");
    element.addEventListener("pointerenter", answer);
    element.addEventListener("focus", answer);
    element.addEventListener("pointerleave", rest);
    element.addEventListener("blur", rest);
  }
}

async function announceLatestWork(
  root: HTMLElement,
  language: Language,
  signal: AbortSignal,
): Promise<void> {
  const latest = await getLatestWork({
    repositories: githubRepositoryGateway(GITHUB_USER),
    cache: sessionActivityCache(() => window.sessionStorage),
    profileRepository: GITHUB_USER,
  });
  if (latest && !signal.aborted) showLatestWork(root, latest, language, Date.now());
}
