import type { DoorsContent } from "@/modules/portfolio";
import { both } from "@/shared/kernel/language";

export const site = {
  name: "Luis Miguel Giraldo Hurtado",
  shortName: "Luis Miguel Giraldo",
  /** Dirección final. Con ella se activan la vista previa al compartir y los datos para buscadores. */
  url: "https://luismiguelgiraldo.vercel.app" as string,
  title: both(
    "Luis Miguel Giraldo Hurtado · Desarrollo web y automatización de pruebas",
    "Luis Miguel Giraldo Hurtado · Web development and test automation",
  ),
  portraitAlt: both(
    "Retrato de Luis Miguel Giraldo en blanco y negro",
    "Black and white portrait of Luis Miguel Giraldo",
  ),
  menu: [
    { anchor: "perfil", label: both("Perfil", "Profile") },
    { anchor: "trabajo", label: both("Trabajo", "Work") },
    { anchor: "pruebas", label: both("Pruebas", "Testing") },
    { anchor: "ventas", label: both("Ventas", "Commerce") },
    { anchor: "tecnologias", label: both("Habilidades", "Skills") },
    { anchor: "arquitectura", label: both("Arquitectura", "Architecture") },
    { anchor: "proyectos", label: both("Proyectos", "Projects") },
    { anchor: "hoja-de-vida", label: both("Hoja de vida", "Résumé") },
    { anchor: "contacto", label: both("Contacto", "Contact") },
  ],
  labels: {
    menu: both("Menú", "Menu"),
    sections: both("Secciones", "Sections"),
    contactLinks: both("Contacto directo", "Direct contact"),
    skip: both("Ir al contenido", "Skip to content"),
    visitSite: both("Ver sitio", "Visit site"),
    viewCode: both("Ver código", "View code"),
    viewDiagram: both("Ver diagrama", "View diagram"),
    play: both("Reproducir", "Play"),
    pause: both("Pausar", "Pause"),
    email: both("Correo", "Email"),
    backToTop: both("Volver al inicio", "Back to top"),
    /** Cada nombre va en el idioma al que lleva. */
    switchTo: { es: "Español", en: "English" },
    switchHint: { es: "Leer esta página en español", en: "Read this page in English" },
  },
} as const;

/** Lo que el muro de discos escribe por su cuenta y lo que contesta al señalar cada botón. */
export const wall = {
  greetings: both(["HOLA", "SOY LUIS", "1.400"], ["HELLO", "I AM LUIS", "1,400"]),
  thanks: both("GRACIAS", "THANKS"),
  answers: {
    business: both("TU PÁGINA", "YOUR SITE"),
    team: both("HABLEMOS", "LET'S TALK"),
    resume: both("MI CV", "MY CV"),
    email: both("ESCRÍBEME", "WRITE ME"),
  },
} as const;

/** Las escenas mientras cargan, o sin 3D. Las que tienen texto van en cada idioma. */
export const posters = {
  wall: both("images/scene-wall-es.jpg", "images/scene-wall-en.jpg"),
  store: "images/scene-store.jpg",
  footprint: "images/scene-footprint.jpg",
  tests: "images/scene-tests.jpg",
  sales: "images/scene-sales.jpg",
  systems: both("images/scene-systems-es.jpg", "images/scene-systems-en.jpg"),
} as const;

export const hero = {
  lead: both(
    "Desarrollo full stack y automatización de pruebas (QA). Estudio Ingeniería de Sistemas y busco un equipo para trabajar en remoto.",
    "Full-stack development and QA automation. I study Systems Engineering and I’m looking for a team to work with remotely.",
  ),
  business: both("Quiero una página", "I need a website"),
  team: both("Quiero contratarte", "I want to hire you"),
  resume: both("Hoja de vida", "Résumé"),
  discs: {
    title: both("1.400 discos", "1,400 discs"),
    text: both(
      "Representan las más de 1.400 pruebas automáticas que revisan la tienda de un cliente antes de publicar cada cambio.",
      "They stand for the more than 1,400 automated tests that check a client’s store before every change goes live.",
    ),
  },
} as const;

export const doors: DoorsContent = {
  title: both("Lo construyo, lo pruebo y lo vendo", "I build it, I test it and I sell it"),
  doors: [
    {
      title: both("Lo construyo", "I build it"),
      text: both(
        "Páginas y aplicaciones completas, en línea.",
        "Complete websites and apps, live.",
      ),
      image: "images/door-build.jpg",
      anchor: "trabajo",
    },
    {
      title: both("Lo pruebo", "I test it"),
      text: both(
        "Once tipos de revisión, casi todas automáticas.",
        "Eleven kinds of checks, nearly all automated.",
      ),
      image: "images/door-test.jpg",
      anchor: "pruebas",
    },
    {
      title: both("Lo vendo", "I sell it"),
      text: both("Shopify, pauta en redes y videos.", "Shopify, social media ads and videos."),
      image: "images/door-sell.jpg",
      anchor: "ventas",
    },
  ],
};
