import { both } from "@/shared/kernel/language";

/**
 * Lo propio de la hoja de vida. Los proyectos y los certificados salen del mismo contenido de la
 * página. Cada logro dice qué se logró, con qué medida y cómo, y lo que va entre ** se imprime en
 * negrilla. Después de cambiar algo, `npm run cv` vuelve a armar los PDF.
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
    "Desarrollador Full Stack y Automatización de Pruebas (QA)",
    "Full-Stack Developer and QA Automation",
  ),
  place: both("Remoto desde Medellín, Colombia (UTC-5)", "Remote from Medellín, Colombia (UTC-5)"),
  lead: both(
    "Estudiante de Ingeniería de Sistemas con **dos sitios de clientes en línea**, uno con **más de 1.400 pruebas automáticas**, y una tienda propia que llegó a **171 pedidos en un día**. Trabajo con JavaScript, TypeScript, Python, React, Node.js, APIs REST, SQL, CI/CD y herramientas de IA.",
    "Systems Engineering student with **two client websites live**, one covered by **1,400+ automated tests**, and an online store that reached **171 orders in a day**. I work with JavaScript, TypeScript, Python, React, Node.js, REST APIs, SQL, CI/CD and AI coding tools.",
  ),
  /** Lo que se hizo para clientes o en un negocio propio va aparte de lo que se hizo en equipo. */
  sections: [
    {
      title: both("Experiencia independiente", "Freelance experience"),
      entries: [
        {
          projectId: "tienda",
          role: both("Desarrollador Full Stack", "Full-Stack Developer"),
          text: both(
            "Lancé la tienda en línea de un negocio de impresoras con **99 o más en Lighthouse** en rendimiento, accesibilidad y SEO, al construirla completa. Protegí cada versión con **más de 1.400 pruebas automáticas** en CI/CD.",
            "Launched a printer retailer’s online store with **Lighthouse scores of 99+** in performance, accessibility and SEO by building it end to end: catalog, WhatsApp orders, database and admin panel. Protected every release with **1,400+ automated tests** by running them in CI/CD.",
          ),
          stack: "TypeScript, React, Next.js, PostgreSQL, Playwright, Vitest, GitHub Actions",
        },
        {
          projectId: "huella-verde",
          role: both("Desarrollador Web", "Web Developer"),
          text: both(
            "Puse en línea a una empresa de servicios ambientales con **100 en SEO en Lighthouse**, al diseñar, programar y publicar todo el sitio.",
            "Took an environmental services company online with a **100 SEO score in Lighthouse** by designing, coding and deploying the whole website.",
          ),
          stack: "JavaScript, HTML, CSS, Vercel, SEO",
        },
        {
          projectId: "shopify",
          role: both("Comercio y pauta", "E-commerce and Paid Ads"),
          text: both(
            "Llegué a **171 pedidos en un solo día**, al armar las páginas, producir los videos y manejar la pauta en Meta, TikTok y Google.",
            "Reached **171 orders in a single day** by building the product pages, producing the video ads and running the Meta, TikTok and Google campaigns.",
          ),
        },
      ],
    },
    {
      title: both("Proyectos en equipo", "Team projects"),
      entries: [
        {
          projectId: "reservas",
          role: both("Desarrollador Back End", "Back-End Developer"),
          text: both(
            "Saqué adelante un servidor en Python con **13 rutas de API** para una app de reservas, al programar la mayor parte en FastAPI y empacarlo en Docker.",
            "Delivered a booking app’s Python back end, with **13 API endpoints**, by writing most of it in FastAPI and packaging it with Docker.",
          ),
          stack: "Python, FastAPI, PostgreSQL, Docker, Kubernetes, Prometheus, Grafana",
        },
        {
          projectId: "cocina-compartida",
          role: both("Pruebas (QA)", "QA Automation"),
          text: both(
            "Cubrí una plataforma web con **más de 550 pruebas automáticas**, al diseñar los casos y programar las unitarias, de API, seguridad y con IA.",
            "Covered 5 features of a web platform with **550+ automated tests** by designing the cases first, then coding unit, API, regression, security and AI-based tests.",
          ),
          stack: "Cypress, Jest, Jasmine, pytest, Gherkin, Postman, Stagehand, DeepEval",
        },
        {
          projectId: "xwiki",
          role: both("Pruebas (QA)", "QA Automation"),
          text: both(
            "Logré **100 % de cobertura** y **A en SonarQube** en mi componente de esta plataforma en Java, al escribir 30 pruebas unitarias, BDD y de extremo a extremo para su API REST.",
            "Reached **100% test coverage** and **A ratings in SonarQube** on my part of a Java platform by writing 30 unit, BDD and end-to-end tests for its REST API.",
          ),
          stack: "JUnit, Cucumber, Playwright, Cypress, SonarQube, Jenkins",
        },
      ],
    },
  ],
  orders: both(
    "Los pedidos de ese día, hora por hora, de 11 a. m. a 11 p. m.",
    "That day’s orders, hour by hour, from 11 am to 11 pm.",
  ),
  facts: [
    {
      label: both("Formación", "Education"),
      value: both(
        "Ingeniería de Sistemas, Universidad de Medellín, 2023 a 2027, en curso. Último semestre: 4,67 de 5",
        "Systems Engineering, Universidad de Medellín, 2023 to 2027, in progress. Last semester: 4.67 of 5",
      ),
    },
    {
      label: both("Idiomas", "Languages"),
      value: both(
        "Español nativo. Inglés B2, con la certificación en curso",
        "Native Spanish. English B2, certification in progress",
      ),
    },
    {
      label: both("Qué busco", "Open to"),
      value: both(
        "Cargo junior full stack o de pruebas (QA). Remoto, en cualquier país",
        "Junior full-stack or QA automation role. Remote, in any country",
      ),
    },
  ],
  certificates: both(
    "Certificados en ciberseguridad, Fortinet 2026",
    "Cybersecurity certificates, Fortinet 2026",
  ),
  skillsTitle: both("Conocimientos técnicos", "Technical skills"),
  /** Solo lo que se puede defender en una entrevista, con lo más pedido primero. */
  skills: [
    {
      label: both("Lenguajes", "Languages"),
      value: "JavaScript, TypeScript, Python, Java, SQL, HTML, CSS",
    },
    { label: "Front end", value: "React, Next.js, Angular, Flutter" },
    {
      label: "Back end",
      value: both(
        "Node.js, NestJS, FastAPI, Flask, APIs REST",
        "Node.js, NestJS, FastAPI, Flask, REST APIs",
      ),
    },
    {
      label: both("Pruebas (QA)", "Testing (QA)"),
      value: both(
        "Playwright, Cypress, Jest, JUnit, pytest, Cucumber (BDD), Postman, SonarQube, pruebas de API y con IA",
        "Playwright, Cypress, Jest, JUnit, pytest, Cucumber (BDD), Postman, SonarQube, API and AI-based testing",
      ),
    },
    {
      label: both("DevOps y nube", "DevOps and cloud"),
      value: "Git, CI/CD, GitHub Actions, Jenkins, Docker, Kubernetes, AWS, Vercel",
    },
    {
      label: both("Bases de datos", "Databases"),
      value: "PostgreSQL, Supabase, MySQL, Oracle, Firebase",
    },
    {
      label: both("Arquitectura", "Architecture"),
      value: both(
        "Clean Architecture, C4, microservicios",
        "Clean Architecture, C4, microservices",
      ),
    },
    {
      label: both("IA y ofimática", "AI and office tools"),
      value: both(
        "Claude Code, Gemini API, Excel, Office, Power BI (en aprendizaje)",
        "Claude Code, Gemini API, Excel, Office, Power BI (learning)",
      ),
    },
  ],
} as const;
