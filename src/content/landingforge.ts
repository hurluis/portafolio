import type { ShowcaseContent } from "@/modules/showcase";
import { both } from "@/shared/kernel/language";

export const landingforge: ShowcaseContent = {
  title: both(
    "LandingForge: de una foto a una página de venta",
    "LandingForge: from a photo to a sales page",
  ),
  lead: both(
    "Subes la foto de tu producto y la inteligencia artificial arma la página completa: textos, colores y las reglas del país donde vendes. Este es su video de presentación.",
    "Upload a photo of your product and AI builds the whole page: copy, colours and the rules of the country you sell in. This is its presentation video, narrated in Spanish.",
  ),
  video: "video/landingforge.mp4",
  teaser: "video/landingforge-teaser.mp4",
  poster: "images/landingforge-poster.jpg",
  width: 1280,
  height: 720,
  duration: 104,
  description: both("Video de presentación de LandingForge", "LandingForge presentation video"),
  play: both("Ver con sonido, 1:44", "Watch with sound, 1:44"),
  chaptersLabel: both("Ir a una parte del video", "Jump to a part of the video"),
  chapters: [
    { at: 0, title: both("El problema", "The problem") },
    { at: 8, title: both("Subes una foto", "Upload a photo") },
    { at: 22, title: both("Colores con intención", "Colours with intent") },
    { at: 29, title: both("Las reglas de cada país", "Each country’s rules") },
    { at: 42, title: both("Un asistente que edita", "An assistant that edits") },
    { at: 58, title: both("Para cualquier persona", "For everyone") },
    { at: 67, title: both("La página lista", "The finished page") },
    { at: 84, title: both("La administración", "The admin side") },
  ],
  points: [
    {
      title: both("Mi parte", "My part"),
      text: both(
        "La plataforma inicial, con el asistente, las campañas y las capas de datos, IA y sesión, y la página actual en dos idiomas.",
        "The initial platform, with the assistant, the campaigns and the data, AI and session layers, and the current site in two languages.",
      ),
    },
    {
      title: both("La parte de Santiago González", "Santiago González’s part"),
      text: both(
        "El panel de administración, PostgreSQL y la accesibilidad.",
        "The admin panel, PostgreSQL and accessibility.",
      ),
    },
    {
      title: both("En qué está", "Where it stands"),
      text: both(
        "Lo hicimos entre agosto y septiembre de 2026. El código es público y los pagos están simulados.",
        "We built it between August and September 2026. The code is public and payments are simulated.",
      ),
    },
  ],
  code: "https://github.com/hurluis/landingforge",
  credits: both(
    "Música: «Lifelike» de Alexi Action, CC BY 3.0. Efecto: «Deal» de egomassive, CC BY 3.0. Voz: Gemini TTS.",
    "Music: “Lifelike” by Alexi Action, CC BY 3.0. Sound effect: “Deal” by egomassive, CC BY 3.0. Voice: Gemini TTS.",
  ),
};
