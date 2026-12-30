import { footprintCase, luckyFragance, storeCase } from "@/content/case-studies";
import { commerce, sales } from "@/content/commerce";
import { contact, contactContent } from "@/content/contact";
import { certificates, courses, education } from "@/content/education";
import { landingforge } from "@/content/landingforge";
import { medicalCenter } from "@/content/medical-center";
import { profile } from "@/content/profile";
import { projects, projectsContent } from "@/content/projects";
import { quality, tally, testRun } from "@/content/quality";
import { resume } from "@/content/resume";
import { doors, hero, posters, site, wall } from "@/content/site";
import { blueprints, orderJourney } from "@/content/systems";
import { skills, technologyAreas } from "@/content/technologies";
import { channelLink, channels, contactSection } from "@/modules/contact";
import {
  caseStudySection,
  commerceSection,
  doorsSection,
  educationSection,
  profileFacts,
  projectHref,
  projectsSection,
  skillsSection,
} from "@/modules/portfolio";
import { checksSection, tallySection } from "@/modules/quality";
import { showcaseSection } from "@/modules/showcase";
import { caption, captionList, fixedPanel, sceneSection } from "@/modules/stage";
import { blueprintDetails, drawingsSection } from "@/modules/systems";
import { translatorFor, type Language, type Translator } from "@/shared/kernel/language";
import { clipFigure } from "@/shared/ui/clip";
import { buttonLink, icon } from "@/shared/ui/elements";
import { html, type Markup } from "@/shared/ui/html";

const links = channels(contact, site.labels.email);

/** El muro contesta lo que la persona señala: cada `data-wall` es lo que escribe. */
function heroSection(t: Translator): Markup {
  const answers = { github: "GITHUB", linkedin: "LINKEDIN", email: wall.answers.email };
  return sceneSection(
    {
      scene: "wall",
      id: "inicio",
      screens: 2,
      poster: { src: t(posters.wall), alt: "" },
    },
    [
      caption(
        { from: 0, to: 0.42 },
        html`<div>
            <h1>${site.name}</h1>
            <p>${t(hero.lead)}</p>
            <div class="row">
              <a
                class="button button--primary"
                href="#contacto"
                data-inquiry="team"
                data-wall="${t(wall.answers.team)}"
                >${t(hero.team)}</a
              >
              <a
                class="button"
                href="${t(resume.file)}"
                target="_blank"
                rel="noopener"
                data-wall="${t(wall.answers.resume)}"
                >${icon("file")}${t(hero.resume)}</a
              >
              <a
                class="button"
                href="#contacto"
                data-inquiry="business"
                data-wall="${t(wall.answers.business)}"
                >${t(hero.business)}</a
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
        { from: 0.56, to: 2 },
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
      screens: 2.3,
      align: "middle",
      poster: { src: "images/portrait.jpg", alt: t(site.portraitAlt) },
    },
    [
      caption(
        { from: 0, to: 0.47 },
        html`<h2>${t(profile.title)}</h2>
          <p>${t(profile.lead)}</p>`,
      ),
      caption(
        { from: 0.49, to: 2 },
        html`${profileFacts(profile, t)}
          <div class="row">
            ${buttonLink({ label: resume.open, url: t(resume.file), icon: "file" }, t)}
          </div>`,
      ),
    ],
  );

const storeSection = (t: Translator): Markup =>
  html`${sceneSection(
    {
      scene: "store",
      id: "trabajo",
      screens: 4.6,
      align: "middle",
      poster: { src: t(posters.store), alt: "" },
    },
    captionList(storeCase.captions, t),
  )}${caseStudySection(storeCase.study, "beside", site.labels, t)}`;

const footprintSection = (t: Translator): Markup =>
  html`${sceneSection(
    { scene: "footprint", screens: 3.2, poster: { src: t(posters.footprint), alt: "" } },
    captionList(footprintCase.captions, t),
  )}${caseStudySection(footprintCase.study, "stacked", site.labels, t)}`;

const salesSection = (t: Translator): Markup =>
  html`${sceneSection(
    {
      scene: "sales",
      id: "ventas",
      screens: 5.6,
      align: "middle",
      poster: { src: t(posters.sales), alt: "" },
    },
    captionList(sales.captions, t),
  )}${commerceSection(commerce, t)}`;

const architectureSection = (t: Translator): Markup =>
  html`${sceneSection(
    {
      scene: "systems",
      id: "arquitectura",
      screens: 4.8,
      align: "middle",
      poster: { src: t(posters.systems), alt: "" },
    },
    captionList(orderJourney.captions, t),
  )}${drawingsSection(medicalCenter, t)}`;

const qualitySection = (t: Translator): Markup => {
  const projectLink = (projectId: string): Markup | null => {
    const project = projects.find(({ id }) => id === projectId);
    return project ? html`<a href="${projectHref(project)}">${t(project.name)}</a>` : null;
  };
  return html`${sceneSection(
    {
      scene: "tests",
      id: "pruebas",
      screens: 4.4,
      align: "middle",
      poster: { src: t(posters.tests), alt: "" },
    },
    captionList(testRun.captions, t),
  )}${tallySection(tally, t)}${checksSection(quality, { projectLink, labels: site.labels }, t)}`;
};

const workSection = (t: Translator): Markup =>
  projectsSection(
    {
      projects,
      areas: technologyAreas,
      content: projectsContent,
      labels: site.labels,
      extras: (projectId) => [
        ...(blueprints[projectId] ?? []).map((blueprint) => blueprintDetails(blueprint, t)),
        ...(projectId === medicalCenter.projectId
          ? [html`<p><a href="#planos">${t(medicalCenter.see)}</a></p>`]
          : []),
        ...(projectId === "lucky-fragance" ? [clipFigure(luckyFragance, site.labels, t)] : []),
      ],
    },
    t,
  );

const closingSection = (t: Translator): Markup =>
  sceneSection(
    {
      scene: "wall",
      screens: 1,
      closing: true,
      poster: { src: t(posters.wall), alt: "" },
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
  return html`${heroSection(t)} ${profileSection(t)} ${doorsSection(doors, t)} ${storeSection(t)}
  ${qualitySection(t)} ${salesSection(t)} ${showcaseSection(landingforge, labels, t)}
  ${footprintSection(t)}
  ${skillsSection({ areas: technologyAreas, projects, certificates, content: skills }, t)}
  ${architectureSection(t)} ${workSection(t)}
  ${educationSection({ courses, certificates, projects, content: education, resume }, t)}
  ${contactSection(contact, contactContent, t)} ${closingSection(t)}`;
}
