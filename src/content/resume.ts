import { both } from "@/shared/kernel/language";

/**
 * Lo propio de la hoja de vida. Proyectos, tecnologías y estudios salen del mismo contenido de la
 * página. Después de cambiar algo, `npm run cv` vuelve a armar los PDF.
 */
export const resume = {
  file: both("cv/luis-miguel-giraldo-hoja-de-vida.pdf", "cv/luis-miguel-giraldo-resume.pdf"),
  preview: both("images/resume-es.jpg", "images/resume-en.jpg"),
  title: both("Hoja de vida", "Résumé"),
  open: both("Ver mi hoja de vida", "See my résumé"),
  pageAlt: both(
    "Primera página de mi hoja de vida, con mi retrato hecho de discos",
    "First page of my résumé, with my portrait made of discs",
  ),
  headline: both(
    "Desarrollo full stack y automatización de pruebas",
    "Full-stack development and test automation",
  ),
  work: both("Proyectos y experiencia", "Projects and experience"),
  /** Primero lo que está en uso. */
  entries: [
    {
      projectId: "tienda",
      text: both(
        "Diseñé, programé y publiqué la tienda en línea de un negocio de impresoras y papelería, con pedidos por WhatsApp y panel para el dueño. Más de 1.400 pruebas automáticas revisan cada cambio.",
        "I designed, built and launched the online store of a printer and stationery business, with WhatsApp orders and an admin panel for the owner. More than 1,400 automated tests check every change.",
      ),
    },
    {
      projectId: "shopify",
      text: both(
        "Escojo los productos, armo las páginas, grabo y edito los videos, y manejo la pauta en Meta, TikTok y Google.",
        "I choose the products, build the pages, shoot and edit the videos, and run the ads on Meta, TikTok and Google.",
      ),
    },
    {
      projectId: "huella-verde",
      text: both(
        "Hice el sitio completo de una empresa de servicios sociales y ambientales: páginas, animaciones, formulario, datos para buscadores, dominio y publicación.",
        "I built the whole website for a social and environmental services company: pages, animations, form, search data, domain and launch.",
      ),
    },
    {
      projectId: "xwiki",
      text: both(
        "En un equipo de tres, probé la gestión de objetos de esta plataforma libre en Java: pruebas unitarias, escenarios BDD, API, extremo a extremo, SonarQube y Jenkins.",
        "In a team of three, I tested object management in this open-source Java platform: unit tests, BDD scenarios, API, end-to-end, SonarQube and Jenkins.",
      ),
    },
    {
      projectId: "cocina-compartida",
      text: both(
        "En un equipo de tres, hice las pruebas unitarias de ambos lados, los escenarios en Gherkin, las de API, regresión y rendimiento, y recorridos guiados por IA.",
        "In a team of three, I wrote the unit tests on both sides, the Gherkin scenarios, the API, regression and performance tests, and AI-guided journeys.",
      ),
    },
    {
      projectId: "landingforge",
      text: both(
        "En pareja. Convierte la foto de un producto en su página de venta con IA. Hice la plataforma inicial y la página actual en dos idiomas. Los pagos están simulados.",
        "As a pair. It turns a product photo into its sales page with AI. I built the initial platform and the current site in two languages. Payments are simulated.",
      ),
    },
  ],
  orders: both(
    "171 pedidos en un solo día, de 11 a. m. a 11 p. m.",
    "171 orders in a single day, from 11 am to 11 pm.",
  ),
  certificates: both(
    "Certificados en ciberseguridad, Fortinet 2026",
    "Cybersecurity certificates, Fortinet 2026",
  ),
  technologies: both("Tecnologías", "Technologies"),
} as const;
