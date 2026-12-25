import type { ProfileContent } from "@/modules/portfolio";
import { both } from "@/shared/kernel/language";

export const profile: ProfileContent = {
  title: both("Hago el trabajo completo", "I do the whole job"),
  lead: both(
    "Entiendo qué necesita el negocio, diseño, programo, pruebo y publico. También manejo una tienda en Shopify y su pauta, así que pienso en lo que pasa después de publicar.",
    "I find out what the business needs, then design, code, test and publish. I also run a Shopify store and its ads, so I think about what happens after launch.",
  ),
  facts: [
    {
      label: both("Qué hago", "What I do"),
      value: both(
        "Desarrollo full stack y automatización de pruebas (QA)",
        "Full-stack development and QA automation",
      ),
    },
    {
      label: both("Qué busco", "What I’m looking for"),
      value: both(
        "Un empleo remoto en un equipo de desarrollo, y proyectos web para negocios",
        "A remote job on a development team, and web projects for businesses",
      ),
    },
    {
      label: both("Dónde trabajo", "Where I work"),
      value: both(
        "En remoto, con empresas de cualquier país. Vivo en Medellín, Colombia (UTC-5), y solo aquí trabajo presencial o híbrido",
        "Remotely, with companies in any country. I live in Medellín, Colombia (UTC-5), the only place where I work on site or hybrid",
      ),
    },
    {
      label: both("Estudio", "Studies"),
      value: both(
        "Ingeniería de Sistemas, Universidad de Medellín, 2023 a 2027",
        "Systems Engineering, Universidad de Medellín, 2023 to 2027",
      ),
    },
    {
      label: both("Idiomas", "Languages"),
      value: both(
        "Español nativo. Inglés nivel B2, con la certificación en curso",
        "Native Spanish. English at B2 level, certification in progress",
      ),
    },
  ],
  latestWork: both("Último cambio en GitHub", "Latest change on GitHub"),
};
