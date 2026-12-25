import type { TechnologiesContent, TechnologyArea } from "@/modules/portfolio";
import { both } from "@/shared/kernel/language";

/** `icon` es un dibujo de build/icons.ts. */
export const technologyAreas: readonly TechnologyArea[] = [
  {
    id: "web",
    name: both("Web y móvil", "Web and mobile"),
    technologies: [
      { id: "typescript", name: "TypeScript", icon: "typescript" },
      { id: "react", name: "React", icon: "react" },
      { id: "nextjs", name: "Next.js", icon: "nextjs" },
      { id: "angular", name: "Angular", icon: "angular" },
      { id: "nestjs", name: "NestJS", icon: "nestjs" },
      { id: "javascript", name: "JavaScript", icon: "javascript" },
      { id: "html-css", name: both("HTML y CSS", "HTML and CSS"), icon: "html" },
      { id: "flutter", name: "Flutter", icon: "flutter" },
      { id: "python", name: "Python", icon: "python" },
      { id: "fastapi", name: "FastAPI", icon: "fastapi" },
    ],
  },
  {
    id: "testing",
    name: both("Pruebas y calidad", "Testing and quality"),
    technologies: [
      { id: "playwright", name: "Playwright", icon: "playwright" },
      { id: "cypress", name: "Cypress", icon: "cypress" },
      { id: "vitest", name: "Vitest", icon: "vitest" },
      { id: "junit", name: "JUnit", icon: "junit" },
      { id: "cucumber", name: "Cucumber", icon: "cucumber" },
      { id: "stagehand", name: "Stagehand", icon: "robot" },
      { id: "ai-testing", name: both("Pruebas con IA", "AI-assisted testing"), icon: "sparkle" },
      { id: "sonarqube", name: "SonarQube", icon: "sonarqube" },
    ],
  },
  {
    id: "infrastructure",
    name: both("Infraestructura", "Infrastructure"),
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
    technologies: [
      { id: "postgresql", name: "PostgreSQL", icon: "postgresql" },
      { id: "supabase", name: "Supabase", icon: "supabase" },
      { id: "mysql", name: "MySQL", icon: "mysql" },
      { id: "oracle", name: "Oracle", icon: "oracle" },
      { id: "firebase", name: "Firebase", icon: "firebase" },
    ],
  },
  {
    id: "architecture",
    name: both("Arquitectura", "Architecture"),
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
    technologies: [
      { id: "gemini", name: "Gemini", icon: "gemini" },
      { id: "scikit-learn", name: "scikit-learn", icon: "scikit-learn" },
    ],
  },
  {
    id: "commerce",
    name: both("Comercio y pauta", "Commerce and ads"),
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

export const technologiesContent: TechnologiesContent = {
  title: both("Las tecnologías que manejo", "The technologies I work with"),
  lead: both(
    "Toca una para ver en qué proyectos la usé, o escoge un proyecto y mira cuáles se encienden.",
    "Tap one to see which projects I used it in, or pick a project and see which ones light up.",
  ),
  lightUp: both("Enciende las que usé en", "Light up the ones I used in"),
  none: both("Ninguna", "None"),
  usedIn: both("La usé en", "Used in"),
  withoutProject: both(
    "La manejo, pero todavía no tengo un proyecto público que la muestre.",
    "I work with it, but I don’t have a public project that shows it yet.",
  ),
};
