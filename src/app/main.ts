import { site } from "@/content/site";
import {
  DEFAULT_LANGUAGE,
  languageFrom,
  otherLanguage,
  translate,
  type Language,
} from "@/shared/kernel/language";
import { find, observe } from "@/shared/ui/dom";

import { readDevice } from "./device";
import { followSection } from "./follow-section";
import { mountPage, type MountedPage, type PageProgress } from "./mount-page";
import { mountStage } from "./mount-stage";
import { renderPage } from "./page";

const device = readDevice();
const header = find("header", document);
const main = find("main", document);
const stage = mountStage(find<HTMLCanvasElement>("#stage", document), device);
let visit = new AbortController();
let page: MountedPage;

/** La barra es transparente mientras tenga una escena detrás. */
function mountHeader(language: Language, signal: AbortSignal): void {
  const behind = new Set<Element>();
  observe(
    main.querySelectorAll(".scene"),
    { signal, rootMargin: "0px 0px -95% 0px" },
    ({ target, isIntersecting }) => {
      if (isIntersecting) behind.add(target);
      else behind.delete(target);
      header.classList.toggle("header--solid", behind.size === 0);
    },
  );
  find("[data-language]", header).addEventListener("click", () =>
    switchLanguage(otherLanguage(language)),
  );
}

function mount(language: Language, resume: PageProgress | null): void {
  visit.abort();
  visit = new AbortController();
  const { signal } = visit;
  stage.open(main, language);
  mountHeader(language, signal);
  followSection(header, main, signal);
  page = mountPage(main, {
    language,
    still: device.still,
    resume,
    signal,
    sendToStage: (message) => stage.send(message),
  });
}

function write(language: Language, resume: PageProgress | null): void {
  const parts = renderPage(language);
  document.documentElement.lang = language;
  document.title = translate(site.title, language);
  header.innerHTML = parts.header;
  main.innerHTML = parts.main;
  mount(language, resume);
}

function rememberLanguage(language: Language): void {
  const url = new URL(location.href);
  if (language === DEFAULT_LANGUAGE) url.searchParams.delete("lang");
  else url.searchParams.set("lang", language);
  try {
    history.replaceState(null, "", url);
  } catch {
    // Dentro de un marco ajeno la dirección no se puede cambiar. La página funciona igual.
  }
}

/** Cambia el idioma sin recargar: la persona sigue en el mismo punto y con lo que ya escribió. */
function switchLanguage(language: Language): void {
  const update = () => {
    const place = window.scrollY / document.documentElement.scrollHeight;
    write(language, page.progress());
    const top = place * document.documentElement.scrollHeight;
    window.scrollTo({ top, behavior: "instant" });
    rememberLanguage(language);
  };
  if (device.still) update();
  else document.startViewTransition(update);
}

document.addEventListener("click", (event) => {
  const link = (event.target as Element).closest("[popover] a");
  link?.closest<HTMLElement>("[popover]")?.hidePopover();
});

const language = languageFrom(location.search);
// El idioma de siempre ya viene escrito en el HTML.
if (language === DEFAULT_LANGUAGE) mount(language, null);
else write(language, null);
