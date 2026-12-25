import type { SkillsContent, TechnologyArea } from "@/modules/portfolio";
import { both } from "@/shared/kernel/language";

/** `icon` es un dibujo de build/icons.ts. */
export const technologyAreas: readonly TechnologyArea[] = [
  {
    id: "languages",
    name: both("Lenguajes", "Languages"),
    text: both(
      "TypeScript en casi todo lo que hago y Python para datos, API y pruebas. De Java tengo las bases.",
      "TypeScript in almost everything I do, and Python for data, APIs and tests. In Java, I know the basics.",
    ),
    technologies: [
      { id: "typescript", name: "TypeScript", icon: "typescript" },
      { id: "javascript", name: "JavaScript", icon: "javascript" },
      { id: "python", name: "Python", icon: "python" },
      { id: "java", name: "Java", icon: "java" },
      { id: "html-css", name: both("HTML y CSS", "HTML and CSS"), icon: "html" },
    ],
  },
  {
    id: "web",
    name: both("Web y móvil", "Web and mobile"),
    text: both(
      "Páginas, aplicaciones y los servidores que las atienden.",
      "Websites, apps and the servers behind them.",
    ),
    technologies: [
      { id: "react", name: "React", icon: "react" },
      { id: "nextjs", name: "Next.js", icon: "nextjs" },
      { id: "angular", name: "Angular", icon: "angular" },
      { id: "nestjs", name: "NestJS", icon: "nestjs" },
      { id: "fastapi", name: "FastAPI", icon: "fastapi" },
      { id: "flask", name: "Flask", icon: "flask" },
      { id: "flutter", name: "Flutter", icon: "flutter" },
    ],
  },
  {
    id: "testing",
    name: both("Pruebas y calidad", "Testing and quality"),
    text: both(
      "Reviso cada pieza, el recorrido completo y hasta lo que contesta una IA.",
      "I check every piece, the whole journey and even what an AI answers.",
    ),
    technologies: [
      { id: "playwright", name: "Playwright", icon: "playwright" },
      { id: "cypress", name: "Cypress", icon: "cypress" },
      { id: "jest", name: "Jest", icon: "jest" },
      { id: "jasmine", name: "Jasmine", icon: "jasmine" },
      { id: "vitest", name: "Vitest", icon: "vitest" },
      { id: "junit", name: "JUnit", icon: "junit" },
      { id: "pytest", name: "pytest", icon: "pytest" },
      { id: "cucumber", name: "Cucumber", icon: "cucumber" },
      { id: "postman", name: "Postman", icon: "postman" },
      { id: "stagehand", name: "Stagehand", icon: "robot" },
      { id: "deepeval", name: "DeepEval", icon: "scales" },
      { id: "ai-testing", name: both("Pruebas con IA", "AI-assisted testing"), icon: "sparkle" },
      { id: "sonarqube", name: "SonarQube", icon: "sonarqube" },
    ],
  },
  {
    id: "infrastructure",
    name: both("Infraestructura", "Infrastructure"),
    text: both(
      "Para que publicar un cambio sea automático y se sepa cuando algo falla.",
      "So shipping a change is automatic, and you know when something fails.",
    ),
    technologies: [
      { id: "docker", name: "Docker", icon: "docker" },
      { id: "kubernetes", name: "Kubernetes", icon: "kubernetes" },
      { id: "jenkins", name: "Jenkins", icon: "jenkins" },
      { id: "github-actions", name: "GitHub Actions", icon: "github-actions" },
      { id: "prometheus", name: "Prometheus", icon: "prometheus" },
      { id: "grafana", name: "Grafana", icon: "grafana" },
      { id: "vercel", name: "Vercel", icon: "vercel" },
      { id: "aws", name: "AWS", icon: "aws" },
    ],
  },
  {
    id: "databases",
    name: both("Bases de datos", "Databases"),
    text: both(
      "Guardar los datos en orden, y que cada quien vea solo los suyos.",
      "Keeping data in order, with everyone seeing only what’s theirs.",
    ),
    technologies: [
      { id: "postgresql", name: "PostgreSQL", icon: "postgresql" },
      { id: "supabase", name: "Supabase", icon: "supabase" },
      { id: "mysql", name: "MySQL", icon: "mysql" },
      { id: "oracle", name: "Oracle", icon: "oracle" },
      { id: "firebase", name: "Firebase", icon: "firebase" },
    ],
  },
  {
    id: "security",
    name: both("Seguridad", "Security"),
    text: both(
      "Tres cursos de Fortinet terminados en 2026.",
      "Three Fortinet courses finished in 2026.",
    ),
    technologies: [
      { id: "cybersecurity", name: both("Ciberseguridad", "Cybersecurity"), icon: "shield" },
      { id: "firewalls", name: "Firewalls (NGFW)", icon: "firewall" },
      { id: "fortigate", name: "FortiGate", icon: "fortinet" },
    ],
  },
  {
    id: "architecture",
    name: both("Arquitectura", "Architecture"),
    text: both(
      "Decidir cómo se divide un sistema antes de escribirlo, y dibujarlo para que todos lo entiendan.",
      "Deciding how a system splits before writing it, and drawing it so everyone gets it.",
    ),
    technologies: [
      { id: "clean-architecture", name: "Clean Architecture", icon: "layers" },
      { id: "c4", name: both("Modelo C4", "C4 model"), icon: "diagram" },
      { id: "archimate", name: "ArchiMate", icon: "blueprint" },
      { id: "kafka", name: "Kafka", icon: "kafka" },
      { id: "requirements", name: both("Requisitos", "Requirements"), icon: "checklist" },
    ],
  },
  {
    id: "ai",
    name: both("IA y datos", "AI and data"),
    text: both(
      "Modelos que responden o predicen, y hojas de cálculo para poner los números en orden.",
      "Models that answer or predict, and spreadsheets to put the numbers in order.",
    ),
    technologies: [
      { id: "gemini", name: "Gemini", icon: "gemini" },
      { id: "scikit-learn", name: "scikit-learn", icon: "scikit-learn" },
      { id: "excel", name: "Excel", icon: "excel" },
      { id: "word", name: "Word", icon: "word" },
      { id: "powerpoint", name: "PowerPoint", icon: "powerpoint" },
      { id: "power-bi", name: "Power BI", icon: "chart", learning: true },
    ],
  },
  {
    id: "commerce",
    name: both("Comercio y pauta", "Commerce and ads"),
    text: both(
      "Vender en línea completo: la tienda, los anuncios y los videos.",
      "Selling online, start to finish: the store, the ads and the videos.",
    ),
    technologies: [
      { id: "shopify", name: "Shopify", icon: "shopify" },
      { id: "meta-ads", name: "Meta Ads", icon: "meta" },
      { id: "tiktok-ads", name: "TikTok Ads", icon: "tiktok" },
      { id: "google-ads", name: "Google Ads", icon: "google-ads" },
      { id: "video-editing", name: both("Edición de video", "Video editing"), icon: "film" },
      { id: "seo", name: "SEO", icon: "search" },
    ],
  },
];

export const skills: SkillsContent = {
  title: both("Con qué trabajo", "What I work with"),
  lead: both(
    "Toca cualquiera y te muestro en qué proyecto la usé.",
    "Tap any of them and I’ll show you the project I used it in.",
  ),
  usedIn: both("La usé en", "I used it in"),
  studiedIn: both("La estudié en", "I studied it in"),
  withoutProject: both(
    "La manejo, pero todavía no tengo un proyecto público que la muestre.",
    "I work with it, but I don’t have a public project that shows it yet.",
  ),
  learning: both("En aprendizaje", "Learning"),
  learningNote: both(
    "La estoy aprendiendo. Todavía no la he usado en un proyecto.",
    "I’m learning it. I haven’t used it in a project yet.",
  ),
};
