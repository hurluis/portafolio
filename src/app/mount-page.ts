import { contact, contactContent } from "@/content/contact";
import { landingforge } from "@/content/landingforge";
import { failureDemo } from "@/content/systems";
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
  mountTechnologies,
  sessionActivityCache,
  showLatestWork,
} from "@/modules/portfolio";
import { mountShowcase } from "@/modules/showcase";
import type { SceneSignal } from "@/modules/stage";
import {
  mountBlueprints,
  mountFailureDemo,
  type FailureDemo,
  type SystemState,
} from "@/modules/systems";
import type { Language } from "@/shared/kernel/language";
import { mountClips } from "@/shared/ui/clip";
import { findAll, revealOnce } from "@/shared/ui/dom";

const GITHUB_USER = "hurluis";

/** Lo que la persona ya hizo en la página y no debe perder al cambiar de idioma. */
export interface PageProgress {
  readonly contact: ContactProgress;
  readonly system: SystemState;
}

export interface MountedPage {
  readonly failureDemo: FailureDemo;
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
  const demo = mountFailureDemo(root, {
    content: failureDemo,
    language,
    initial: resume?.system ?? null,
    onChange: (state) => sendToStage({ type: "system", ...state }),
  });
  mountBlueprints(root);
  mountProjects(root, signal);
  mountTechnologies(root, signal);
  mountShowcase(root, {
    chapters: landingforge.chapters,
    duration: landingforge.duration,
    still,
    signal,
  });
  mountClips(root, still, signal);
  mountInquiryLinks(root, form);
  mountWallAnswers(root, sendToStage);
  revealOnce(findAll("[data-reveal]", root), signal);
  void announceLatestWork(root, language, signal);

  return {
    failureDemo: demo,
    progress: () => ({ contact: form.progress(), system: demo.state() }),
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
