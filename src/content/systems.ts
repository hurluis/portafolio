import type { BlueprintsContent, FailureDemoContent } from "@/modules/systems";
import { both } from "@/shared/kernel/language";

const SERVICES = [
  both("Productos", "Products"),
  both("Pólizas", "Policies"),
  both("Cotizaciones", "Quotes"),
  both("Clientes", "Customers"),
  both("Siniestros", "Claims"),
  both("Pagos", "Payments"),
  both("Avisos", "Alerts"),
  both("Fidelidad", "Loyalty"),
  both("Identidad", "Identity"),
];
const STORE_MODULES = [
  both("Catálogo", "Catalog"),
  both("Pedidos", "Orders"),
  both("Cotizaciones", "Quotes"),
  both("Usuarios", "Users"),
];

export const failureDemo: FailureDemoContent = {
  title: both("¿Qué pasa si una\u00a0parte falla?", "What happens if one\u00a0part\u00a0fails?"),
  lead: both(
    "Un programa está hecho de partes. Según cómo las conectes, una falla lo detiene todo o solo un pedazo. Daña una parte y compara dos casos míos.",
    "A program is made of parts. Depending on how you connect them, one failure stops everything or just one piece. Break a part and compare two of my cases.",
  ),
  chooseCase: both("Caso", "Case"),
  breakPart: both("Daña una parte", "Break a part"),
  working: both("Funcionan {working} de {total}", "{working} of {total} working"),
  repair: both("Reparar todo", "Repair all"),
  systems: {
    monolith: {
      name: both("Tienda, todo junto", "Store, all together"),
      parts: STORE_MODULES,
      outcomes: {
        healthy: both(
          "Es la tienda que está en línea. Vive en un solo programa porque el catálogo es pequeño y la cuida una sola persona.",
          "This is the store that’s live today. It lives in one program because the catalog is small and one person looks after it.",
        ),
        "all-stopped": both(
          "Falló {part} y se detuvo todo. Es el precio de vivir juntos. A cambio, hay una sola cosa que publicar y vigilar.",
          "{part} failed and everything stopped. That’s the price of living together. In return, there’s only one thing to deploy and watch.",
        ),
      },
    },
    services: {
      name: both("Aseguradora, por separado", "Insurer, split up"),
      parts: SERVICES,
      outcomes: {
        healthy: both(
          "Nueve servicios que se avisan por Kafka, para convivir con sistemas viejos que no se pueden reescribir. Es un diseño académico que hice en pareja y no se construyó.",
          "Nine services that notify each other through Kafka, to live alongside old systems that can’t be rewritten. It’s an academic design I made with a classmate, and it was never built.",
        ),
        "one-down": both(
          "Falló {part} y los demás siguen. Sus mensajes hacen fila en Kafka y entran cuando vuelve.",
          "{part} failed and the rest keep going. Its messages queue in Kafka and get in when it’s back.",
        ),
        "some-down": both(
          "Fallaron {count} servicios y los demás siguen. Los mensajes hacen fila en Kafka y entran cuando vuelven.",
          "{count} services failed and the rest keep going. Messages queue in Kafka and get in when they’re back.",
        ),
      },
    },
  },
};

export const blueprints: BlueprintsContent = {
  title: both("Los planos", "The blueprints"),
  lead: both(
    "Un plano muestra las partes de un sistema y quién depende de quién, antes de escribir código. Se leen de arriba hacia abajo.",
    "A blueprint shows the parts of a system and what depends on what, before any code is written. Read them from top to bottom.",
  ),
  items: [
    {
      name: both("Tienda", "Store"),
      summary: both(
        "Construido y en línea. Las dependencias solo apuntan hacia el dominio.",
        "Built and live. Dependencies only point towards the domain.",
      ),
      levels: [
        {
          name: both("Entrada", "Entry"),
          parts: [
            both("Tienda para clientes", "Customer store"),
            both("Panel del dueño", "Owner’s panel"),
          ],
        },
        { name: both("Módulos", "Modules"), parts: STORE_MODULES },
        {
          name: both("Dentro de cada uno", "Inside each one"),
          parts: [
            both("Presentación", "Presentation"),
            both("Casos de uso", "Use cases"),
            both("Dominio", "Domain"),
            both("Adaptadores", "Adapters"),
          ],
        },
        { name: both("Afuera", "Outside"), parts: ["PostgreSQL", "WhatsApp", "Vercel"] },
      ],
    },
    {
      name: both("Aseguradora: contexto", "Insurer: context"),
      summary: both(
        "Diseño académico con Santiago González. Primer nivel del modelo C4: quién la usa y con qué se conecta.",
        "Academic design with Santiago González. First level of the C4 model: who uses it and what it connects to.",
      ),
      levels: [
        {
          name: both("Personas", "People"),
          parts: [
            both("Cliente web", "Web customer"),
            both("Cliente móvil", "Mobile customer"),
            both("Asesor comercial", "Sales advisor"),
            both("Personal interno", "Back-office staff"),
          ],
        },
        {
          name: both("Sistema", "System"),
          parts: [both("Plataforma de seguros", "Insurance platform")],
        },
        {
          name: both("Sistemas de otros", "Third-party systems"),
          parts: [
            both("Pagos", "Payments"),
            both("Notificaciones", "Notifications"),
            both("Riesgo", "Risk"),
            both("Autenticación", "Authentication"),
            both("Datos", "Data"),
          ],
        },
        {
          name: both("Sistemas viejos", "Legacy systems"),
          parts: [
            both("Motor de precios y reglas", "Pricing and rules engine"),
            both("Programa de puntos", "Loyalty programme"),
          ],
        },
      ],
    },
    {
      name: both("Aseguradora: contenedores", "Insurer: containers"),
      summary: both(
        "El mismo diseño, un nivel más adentro: qué piezas se publican por separado.",
        "The same design, one level in: which pieces are deployed separately.",
      ),
      levels: [
        {
          name: both("Canales", "Channels"),
          parts: [
            both("Web en Next.js", "Next.js web app"),
            both("App en Flutter", "Flutter app"),
            both("Portal en Angular", "Angular portal"),
          ],
        },
        {
          name: both("Entrada", "Entry"),
          parts: [both("Puerta de enlace, Kong", "API gateway, Kong")],
        },
        { name: both("Servicios", "Services"), parts: SERVICES },
        { name: both("Mensajes", "Messages"), parts: ["Apache Kafka"] },
      ],
    },
    {
      name: both("Itinerario móvil", "Mobile trip planner"),
      summary: both(
        "Construido en trío. Guarda primero en el teléfono y sincroniza cuando hay señal.",
        "Built by a team of three. It saves on the phone first and syncs when there’s signal.",
      ),
      levels: [
        {
          name: both("Teléfono", "Phone"),
          parts: [both("Pantallas en Flutter", "Flutter screens")],
        },
        {
          name: both("Reglas", "Rules"),
          parts: [
            both("Actividades", "Activities"),
            both("Horarios", "Schedules"),
            both("Presupuesto", "Budget"),
            both("Tres roles", "Three roles"),
          ],
        },
        { name: both("Guardado local", "Local storage"), parts: ["Drift / SQLite"] },
        {
          name: both("Nube", "Cloud"),
          parts: [
            both("Firestore con transacciones", "Firestore with transactions"),
            both("Catálogo por HTTP", "HTTP catalog"),
          ],
        },
      ],
    },
  ],
};
