import { contact } from "@/content/contact";
import { site } from "@/content/site";
import { channelLink, channels } from "@/modules/contact";
import { otherLanguage, translatorFor, type Language } from "@/shared/kernel/language";
import { icon } from "@/shared/ui/elements";
import { html, type Markup } from "@/shared/ui/html";

export function renderHeader(language: Language): Markup {
  const t = translatorFor(language);
  const other = otherLanguage(language);
  const { labels } = site;
  const sections = site.menu.map(({ anchor, label }) => html`<a href="#${anchor}">${t(label)}</a>`);
  const links = channels(contact, labels.email);

  return html`<a class="skip" href="#perfil">${t(labels.skip)}</a>
    <a class="brand" href="#inicio">
      <img src="images/portrait-small.jpg" width="36" height="36" alt="" />
      <span>${site.shortName}<small data-here aria-hidden="true"></small></span>
    </a>
    <nav class="header__sections" aria-label="${t(labels.sections)}">${sections}</nav>
    <nav class="header__contact" aria-label="${t(labels.contactLinks)}">
      ${links.map((link) => channelLink(link, t, { className: "icon-button", iconOnly: true }))}
    </nav>
    <button
      type="button"
      class="header__language"
      data-language="${other}"
      lang="${other}"
      aria-label="${labels.switchHint[other]}"
    >
      ${labels.switchTo[other]}
    </button>
    <button
      type="button"
      class="icon-button header__menu"
      popovertarget="menu"
      aria-label="${t(labels.menu)}"
    >
      ${icon("menu")}
    </button>
    <div popover id="menu" class="drawer">
      <nav aria-label="${t(labels.menu)}">${sections}</nav>
      <div class="row">${links.map((link) => channelLink(link, t, { className: "button" }))}</div>
    </div>`;
}
