import type { ProcessContent } from "@/modules/portfolio";
import { both } from "@/shared/kernel/language";

export const workProcess: ProcessContent = {
  title: both("Cómo trabajo", "How I work"),
  steps: [
    {
      title: both("Diseño", "Design"),
      text: both(
        "Primero entiendo el problema y dibujo la solución. En la tienda dejé 25 decisiones escritas.",
        "I understand the problem first and draw the solution. For the store I wrote down 25 decisions.",
      ),
    },
    {
      title: both("Código", "Code"),
      text: both(
        "Capas claras, para que el proyecto pueda crecer sin reescribirse.",
        "Clear layers, so the project can grow without a rewrite.",
      ),
    },
    {
      title: both("Pruebas", "Tests"),
      text: both(
        "Se escriben junto con cada función: unitarias, de integración y recorridos completos.",
        "Written alongside each feature: unit, integration and end-to-end.",
      ),
    },
    {
      title: both("Integración", "Integration"),
      text: both(
        "Cada cambio se revisa solo en GitHub Actions o Jenkins antes de unirse.",
        "Every change is checked automatically in GitHub Actions or Jenkins before it’s merged.",
      ),
    },
    {
      title: both("Producción", "Production"),
      text: both(
        "Lo publico y compruebo que le sirva a quien lo usa.",
        "I ship it and check that it works for the people who use it.",
      ),
    },
  ],
};
