// Hoja de vida lista para imprimir. Solo existe en desarrollo: /resume.html?lang=en
import { LANGUAGES } from "@/shared/kernel/language";

import { drawPortrait } from "./disc-portrait";
import { renderResume } from "./resume-page";
import "./resume.css";

const asked = new URLSearchParams(location.search).get("lang");
const language = LANGUAGES.find((known) => known === asked) ?? "es";

document.documentElement.lang = language;
document.body.innerHTML = renderResume(language);
const portrait = document.querySelector("svg");
if (portrait)
  await drawPortrait(portrait, {
    photo: "images/portrait.jpg",
    relief: "images/portrait-relief.jpg",
  });
await document.fonts.ready;
document.body.dataset["ready"] = "";
