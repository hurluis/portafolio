/** De dónde sale cada dibujo. Los logos son de Simple Icons y Devicon; los demás, de Phosphor. */
const simple = (name: string) => `simple-icons/icons/${name}.svg`;
const devicon = (file: string) => `devicon/icons/${file}.svg`;
const phosphor = (name: string) => `@phosphor-icons/core/assets/regular/${name}.svg`;

export const ICONS: Readonly<Record<string, string>> = {
  // Contacto y controles
  github: simple("github"),
  linkedin: devicon("linkedin/linkedin-plain"),
  email: phosphor("envelope-simple"),
  copy: phosphor("copy"),
  menu: phosphor("list"),
  play: "@phosphor-icons/core/assets/fill/play-fill.svg",
  check: "@phosphor-icons/core/assets/bold/check-bold.svg",
  file: phosphor("file-text"),
  // Lenguajes
  typescript: simple("typescript"),
  javascript: simple("javascript"),
  python: simple("python"),
  java: devicon("java/java-plain"),
  html: simple("html5"),
  // Web y móvil
  react: simple("react"),
  nextjs: simple("nextdotjs"),
  angular: simple("angular"),
  nestjs: simple("nestjs"),
  fastapi: simple("fastapi"),
  flask: simple("flask"),
  flutter: simple("flutter"),
  // Pruebas y calidad
  playwright: devicon("playwright/playwright-plain"),
  cypress: simple("cypress"),
  vitest: simple("vitest"),
  junit: simple("junit5"),
  cucumber: simple("cucumber"),
  jest: simple("jest"),
  jasmine: simple("jasmine"),
  pytest: simple("pytest"),
  postman: simple("postman"),
  scales: phosphor("scales"),
  robot: phosphor("robot"),
  sparkle: phosphor("sparkle"),
  sonarqube: simple("sonarqubeserver"),
  // Infraestructura
  docker: simple("docker"),
  kubernetes: simple("kubernetes"),
  jenkins: simple("jenkins"),
  "github-actions": simple("githubactions"),
  prometheus: simple("prometheus"),
  grafana: simple("grafana"),
  vercel: simple("vercel"),
  aws: devicon("amazonwebservices/amazonwebservices-plain"),
  // Bases de datos
  postgresql: simple("postgresql"),
  supabase: simple("supabase"),
  mysql: devicon("mysql/mysql-original"),
  oracle: phosphor("database"),
  firebase: simple("firebase"),
  // Seguridad
  shield: phosphor("shield-check"),
  firewall: phosphor("wall"),
  fortinet: simple("fortinet"),
  // Arquitectura, IA y datos
  layers: phosphor("stack"),
  diagram: phosphor("tree-structure"),
  blueprint: phosphor("blueprint"),
  checklist: phosphor("list-checks"),
  kafka: simple("apachekafka"),
  gemini: simple("googlegemini"),
  "scikit-learn": simple("scikitlearn"),
  excel: phosphor("microsoft-excel-logo"),
  chart: phosphor("chart-bar"),
  word: phosphor("microsoft-word-logo"),
  powerpoint: phosphor("microsoft-powerpoint-logo"),
  // Comercio
  shopify: simple("shopify"),
  meta: simple("meta"),
  tiktok: simple("tiktok"),
  "google-ads": simple("googleads"),
  film: phosphor("film-slate"),
  search: phosphor("magnifying-glass"),
};
