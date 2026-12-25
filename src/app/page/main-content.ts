import { footprintCase, storeCase } from "@/content/case-studies";
import { commerce } from "@/content/commerce";
import { contact, contactContent } from "@/content/contact";
import { courses, education } from "@/content/education";
import { landingforge } from "@/content/landingforge";
import { workProcess } from "@/content/process";
import { profile } from "@/content/profile";
import { projects, projectsContent } from "@/content/projects";
import { hero, site, wall } from "@/content/site";
import { blueprints, failureDemo } from "@/content/systems";
import { technologiesContent, technologyAreas } from "@/content/technologies";
import { channelLink, channels, contactSection } from "@/modules/contact";
import {
  caseStudySection,
  commerceSection,
  educationSection,
  processSection,
  profileFacts,
  projectsSection,
  technologiesSection,
} from "@/modules/portfolio";
import { showcaseSection } from "@/modules/showcase";
import { caption, captionList, fixedPanel, sceneSection } from "@/modules/stage";
import { blueprintsSection, failureDemoPanel } from "@/modules/systems";
import { translatorFor, type Language, type Translator } from "@/shared/kernel/language";
import { html, type Markup } from "@/shared/ui/html";

const links = channels(contact, site.labels.email);

/** El muro contesta lo que la persona señala: cada `data-wall` es lo que escribe. */
function heroSection(t: Translator): Markup {
  const answers = { github: "GITHUB", linkedin: "LINKEDIN", email: wall.answers.email };
  return sceneSection(
    {
      scene: "wall",
      id: "inicio",
      screens: 2.3,
      poster: { src: "images/scene-wall.jpg", alt: "" },
    },
    [
      caption(
        { from: 0, to: 0.3 },
        html`<div>
            <h1>${site.name}</h1>
            <p>${t(hero.lead)}</p>
            <div class="row">
              <a
                class="button button--primary"
                href="#contacto"
                data-inquiry="business"
                data-wall="${t(wall.answers.business)}"
                >${t(hero.business)}</a
              >
              <a
                class="button"
                href="#contacto"
                data-inquiry="team"
                data-wall="${t(wall.answers.team)}"
                >${t(hero.team)}</a
              >
            </div>
          </div>
          <div class="hero__links">
            ${links.map((link) =>
              channelLink(link, t, { className: "icon-link", wall: answers[link.id] }),
            )}
          </div>`,
        "hero",
      ),
      caption(
        { from: 0.62, to: 2 },
        html`<h2>${t(hero.discs.title)}</h2>
          <p>${t(hero.discs.text)}</p>`,
        "caption--shaded",
      ),
    ],
  );
}

const profileSection = (t: Translator): Markup =>
  sceneSection(
    {
      scene: "portrait",
      id: "perfil",
      screens: 4,
      align: "middle",
      poster: { src: "images/portrait.jpg", alt: t(site.portraitAlt) },
    },
    [
      caption(
        { from: 0, to: 0.44 },
        html`<h2>${t(profile.title)}</h2>
          <p>${t(profile.lead)}</p>`,
      ),
      caption({ from: 0.5, to: 2 }, profileFacts(profile, t)),
    ],
  );

const storeSection = (t: Translator): Markup =>
  html`${sceneSection(
    {
      scene: "store",
      id: "trabajo",
      screens: 6,
      align: "middle",
      poster: { src: "images/scene-store.jpg", alt: "" },
    },
    captionList(storeCase.captions, t),
  )}${caseStudySection(storeCase.study, "beside", site.labels, t)}`;

const footprintSection = (t: Translator): Markup =>
  html`${sceneSection(
    { scene: "footprint", screens: 4.6, poster: { src: "images/scene-footprint.jpg", alt: "" } },
    captionList(footprintCase.captions, t),
  )}${caseStudySection(footprintCase.study, "stacked", site.labels, t)}`;

const architectureSection = (t: Translator): Markup =>
  html`${sceneSection(
    {
      scene: "systems",
      id: "arquitectura",
      screens: 1,
      align: "middle",
      poster: { src: "images/scene-systems.jpg", alt: "" },
    },
    fixedPanel(failureDemoPanel(failureDemo, t)),
  )}${blueprintsSection(blueprints, t)}`;

const closingSection = (t: Translator): Markup =>
  sceneSection(
    {
      scene: "wall",
      screens: 1,
      closing: true,
      poster: { src: "images/scene-wall.jpg", alt: "" },
    },
    fixedPanel(
      html`<p>${site.name}</p>
        <div class="closing__links">
          ${links.map((link) => channelLink(link, t, { className: "icon-link" }))}
          <a class="icon-link" href="#inicio">${t(site.labels.backToTop)}</a>
        </div>`,
      "closing",
    ),
  );

export function renderMain(language: Language): Markup {
  const t = translatorFor(language);
  const { labels } = site;
  return html`${heroSection(t)} ${profileSection(t)} ${storeSection(t)} ${footprintSection(t)}
  ${showcaseSection(landingforge, labels, t)} ${architectureSection(t)}
  ${projectsSection({ projects, areas: technologyAreas, content: projectsContent, labels }, t)}
  ${technologiesSection({ projects, areas: technologyAreas, content: technologiesContent }, t)}
  ${processSection(workProcess, t)} ${commerceSection(commerce, t)}
  ${educationSection({ courses, projects, content: education }, t)}
  ${contactSection(contact, contactContent, t)} ${closingSection(t)}`;
}
