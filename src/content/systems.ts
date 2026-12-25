import type { Blueprint } from "@/modules/systems";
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
  both("Usuarios", "Users"),
  both("Pedidos", "Orders"),
  both("Cotizaciones", "Quotes"),
];

const decision = (file: string) =>
  `https://github.com/hurluis/tienda-h-restrepo/blob/main/docs/adr/${file}.md`;
const readDecision = both("Leer la decisión", "Read the decision");

/** Los módulos van en el orden de su lugar en la caja: la escena sabe por cuáles pasa el pedido. */
export const orderJourney = {
  modules: STORE_MODULES,
  services: SERVICES,
  chat: {
    sender: both("Cliente nuevo", "New customer"),
    message: both(
      [
        "Hola, vengo de la página web",
        "y quiero hacer este pedido:",
        "",
        "1 x Multifuncional",
        "Kyocera ECOSYS MA5500ifx",
      ],
      [
        "Hi, I’m coming from the",
        "website and I’d like to order:",
        "",
        "1 x Kyocera ECOSYS",
        "MA5500ifx printer",
      ],
    ),
  },
  captions: [
    {
      from: 0,
      to: 0.12,
      title: both("El viaje de un pedido", "An order’s journey"),
      text: both(
        "Alguien toca «Pedir por WhatsApp» en la tienda de Jorge H. Restrepo. Sigue la caja para ver qué pasa por dentro.",
        "Someone taps “Order on WhatsApp” in the Jorge H. Restrepo store. Follow the box to see what happens inside.",
      ),
    },
    {
      from: 0.16,
      to: 0.31,
      title: both("Pedidos lo recibe", "Orders receives it"),
      text: both(
        "El celular solo manda qué producto es y cuántos. El precio no, para que nadie pueda cambiarlo.",
        "The phone only sends which product and how many. Never the price, so nobody can change it.",
      ),
      link: { label: readDecision, url: decision("0012-precio-en-servidor-y-pedido-registrado") },
    },
    {
      from: 0.34,
      to: 0.46,
      title: both("Catálogo pone el precio", "Catalog sets the price"),
      text: both(
        "Busca cuánto vale hoy ese producto y si la oferta sigue vigente.",
        "It looks up today’s price for that product and whether the deal is still on.",
      ),
    },
    {
      from: 0.49,
      to: 0.63,
      title: both("El dueño lo ve en su WhatsApp", "The owner sees it on WhatsApp"),
      text: both(
        "Pedidos escribe el mensaje completo y WhatsApp se abre listo para enviar. La tienda no guarda datos de más.",
        "Orders writes the full message and WhatsApp opens ready to send. The store keeps no extra data.",
      ),
      link: { label: readDecision, url: decision("0019-pedidos-solo-por-whatsapp") },
    },
    {
      from: 0.67,
      to: 0.79,
      title: both("¿Y si una parte falla?", "What if one part fails?"),
      text: both(
        "Aquí las cuatro partes viven en un solo programa: si una cae, se detiene todo. Para un catálogo pequeño vale la pena, porque hay una sola cosa que cuidar.",
        "Here the four parts live in one program: if one goes down, everything stops. For a small catalog it’s worth it, because there’s only one thing to look after.",
      ),
      link: { label: readDecision, url: decision("0003-clean-architecture-monolito-modular") },
    },
    {
      from: 0.88,
      to: 2,
      title: both("En un sistema grande, las separo", "In a large system, I split them"),
      text: both(
        "Así diseñé una aseguradora en la universidad: nueve partes que se avisan entre sí. Si una falla, sus mensajes hacen fila y las demás siguen.",
        "That’s how I designed an insurer at university: nine parts that notify each other. If one fails, its messages queue up and the rest keep going.",
      ),
      link: {
        label: both("Ver su plano", "See its blueprint"),
        url: "#plano-aseguradora-servicios",
      },
    },
  ],
} as const;

/** Los planos de cada proyecto, por su id. */
export const blueprints: Readonly<Record<string, readonly Blueprint[]>> = {
  tienda: [
    {
      id: "plano-tienda",
      name: both("Ver el plano", "See the blueprint"),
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
  ],
  aseguradora: [
    {
      id: "plano-aseguradora",
      name: both("Ver el plano general", "See the big-picture blueprint"),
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
      id: "plano-aseguradora-servicios",
      name: both("Ver el plano por dentro", "See the inside blueprint"),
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
  ],
  itinerario: [
    {
      id: "plano-itinerario",
      name: both("Ver el plano", "See the blueprint"),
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
