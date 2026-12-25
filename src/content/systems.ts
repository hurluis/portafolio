import type { Blueprint, BlueprintPart } from "@/modules/systems";
import { both, type Text } from "@/shared/kernel/language";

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

const part = (does: Text, term: Text): BlueprintPart => ({ does, term });

const decision = (file: string) =>
  `https://github.com/hurluis/tienda-h-restrepo/blob/main/docs/adr/${file}.md`;
const readDecision = both("Por qué lo hice así", "Why I did it this way");

/** Los módulos van en el orden de su lugar en la caja: la escena sabe por cuáles pasa el pedido. */
export const orderJourney = {
  modules: STORE_MODULES,
  services: SERVICES,
  messages: both("Mensajes", "Messages"),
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
        "Alguien toca «Pedir por WhatsApp» en la tienda que hice para Jorge H. Restrepo. Sigue la caja para ver quién la atiende por dentro.",
        "Someone taps “Order on WhatsApp” in the store I built for Jorge H. Restrepo. Follow the box to see who handles it inside.",
      ),
    },
    {
      from: 0.16,
      to: 0.31,
      title: both("Pedidos lo recibe", "Orders receives it"),
      text: both(
        "Por dentro, la tienda se reparte como una empresa: cada área hace una sola cosa. Esta recibe qué producto es y cuántos. El precio no, para que nadie pueda cambiarlo.",
        "Inside, the store is split like a company: each area does one thing. This one takes which product and how many. Never the price, so nobody can change it.",
      ),
      link: { label: readDecision, url: decision("0012-precio-en-servidor-y-pedido-registrado") },
    },
    {
      from: 0.34,
      to: 0.46,
      title: both("Catálogo pone el precio", "Catalog sets the price"),
      text: both(
        "Es el área que sabe cuánto vale hoy cada producto y si la oferta sigue vigente.",
        "It’s the area that knows what each product costs today and whether the deal is still on.",
      ),
    },
    {
      from: 0.53,
      to: 0.645,
      title: both("El dueño lo ve en su WhatsApp", "The owner sees it on WhatsApp"),
      text: both(
        "El mensaje ya va escrito, con el producto y el total. El cliente solo toca enviar, y la tienda no guarda datos de más.",
        "The message is already written, with the product and the total. The customer just taps send, and the store keeps no extra data.",
      ),
      link: { label: readDecision, url: decision("0019-pedidos-solo-por-whatsapp") },
    },
    {
      from: 0.67,
      to: 0.79,
      title: both("¿Y si una parte falla?", "What if one part fails?"),
      text: both(
        "Aquí las cuatro áreas comparten un solo programa: si una cae, se detiene todo. Para una tienda pequeña vale la pena, porque hay una sola cosa que cuidar.",
        "Here the four areas share one program: if one goes down, everything stops. For a small store it’s worth it, because there’s only one thing to look after.",
      ),
      link: { label: readDecision, url: decision("0003-clean-architecture-monolito-modular") },
    },
    {
      from: 0.88,
      to: 2,
      title: both("En un sistema grande, las separo", "In a large system, I split them"),
      text: both(
        "Así diseñé una aseguradora en la universidad: nueve áreas independientes que se mandan mensajes. Si una falla, los suyos esperan en fila y las demás siguen atendiendo.",
        "That’s how I designed an insurer at university: nine independent areas that send each other messages. If one fails, its messages wait in line and the rest keep working.",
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
        "De arriba hacia abajo: quién entra, qué área lo atiende y qué servicios de afuera usa. Está construida y en línea.",
        "Top to bottom: who comes in, which area handles it and which outside services it uses. It’s built and live.",
      ),
      technicalNote: both(
        "Para técnicos: Clean Architecture en un monolito modular. Las dependencias solo apuntan hacia el dominio.",
        "For engineers: Clean Architecture in a modular monolith. Dependencies only point towards the domain.",
      ),
      levels: [
        {
          name: both("Por dónde entran", "Ways in"),
          parts: [
            both("Tienda para clientes", "Customer store"),
            both("Panel del dueño", "Owner’s panel"),
          ],
        },
        {
          name: both("Quién atiende", "Who handles it"),
          parts: [
            part(both("Productos y precios", "Products and prices"), both("Catálogo", "Catalog")),
            part(both("Ingreso al panel", "Panel sign-in"), both("Usuarios", "Users")),
            part(both("Carrito y mensaje", "Cart and message"), both("Pedidos", "Orders")),
            part(both("Propuestas de precio", "Price proposals"), both("Cotizaciones", "Quotes")),
          ],
        },
        {
          name: both("Cómo se ordena cada área", "How each area is organized"),
          parts: [
            part(both("Lo que se ve", "What you see"), both("Presentación", "Presentation")),
            part(
              both("Lo que se puede hacer", "What you can do"),
              both("Casos de uso", "Use cases"),
            ),
            part(both("Las reglas del negocio", "The business rules"), both("Dominio", "Domain")),
            part(both("Las conexiones", "The connections"), both("Adaptadores", "Adapters")),
          ],
        },
        {
          name: both("Lo que usa de afuera", "What it uses from outside"),
          parts: [
            part(both("Guarda los datos", "Stores the data"), "PostgreSQL"),
            part(both("Lleva los pedidos", "Carries the orders"), "WhatsApp"),
            part(both("La tiene en línea", "Keeps it online"), "Vercel"),
          ],
        },
      ],
    },
  ],
  aseguradora: [
    {
      id: "plano-aseguradora",
      name: both("Ver el plano general", "See the big-picture blueprint"),
      summary: both(
        "Quién la usaría y con qué se conecta. Es un diseño académico con Santiago González.",
        "Who would use it and what it connects to. It’s an academic design with Santiago González.",
      ),
      technicalNote: both(
        "Para técnicos: es el primer nivel del modelo C4, el de contexto.",
        "For engineers: this is the first level of the C4 model, system context.",
      ),
      levels: [
        {
          name: both("Quién la usa", "Who uses it"),
          parts: [
            both("Cliente web", "Web customer"),
            both("Cliente móvil", "Mobile customer"),
            both("Asesor comercial", "Sales advisor"),
            both("Personal interno", "Back-office staff"),
          ],
        },
        {
          name: both("El sistema", "The system"),
          parts: [both("Plataforma de seguros", "Insurance platform")],
        },
        {
          name: both("Servicios de otros", "Services from others"),
          parts: [
            both("Pagos", "Payments"),
            both("Notificaciones", "Notifications"),
            both("Riesgo", "Risk"),
            part(
              both("Comprobar quién entra", "Checking who signs in"),
              both("Autenticación", "Authentication"),
            ),
            both("Datos", "Data"),
          ],
        },
        {
          name: both("Lo que ya existía", "What was already there"),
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
        "El mismo diseño, más de cerca. Cada área funciona por su cuenta: si una falla, las demás siguen.",
        "The same design, closer up. Each area runs on its own: if one fails, the rest keep going.",
      ),
      technicalNote: both(
        "Para técnicos: es el segundo nivel del modelo C4, el de contenedores. Son microservicios que se comunican por eventos.",
        "For engineers: this is the second level of the C4 model, containers. They are microservices that communicate through events.",
      ),
      levels: [
        {
          name: both("Por dónde entran", "Ways in"),
          parts: [
            part(both("Página web", "Website"), "Next.js"),
            part(both("App del celular", "Phone app"), "Flutter"),
            part(both("Portal del personal", "Staff portal"), "Angular"),
          ],
        },
        {
          name: both("La recepción", "The front desk"),
          parts: [
            part(
              both(
                "Recibe todo y lo lleva a su área",
                "Takes everything in and sends it to its area",
              ),
              both("Puerta de enlace, Kong", "API gateway, Kong"),
            ),
          ],
        },
        { name: both("Quién atiende", "Who handles it"), parts: SERVICES },
        {
          name: both("Los mensajes", "The messages"),
          parts: [
            part(
              both(
                "Lleva los avisos y los guarda en fila",
                "Carries the notices and keeps them in line",
              ),
              "Apache Kafka",
            ),
          ],
        },
      ],
    },
  ],
  itinerario: [
    {
      id: "plano-itinerario",
      name: both("Ver el plano", "See the blueprint"),
      summary: both(
        "Funciona sin señal: guarda primero en el teléfono y sube los cambios cuando vuelve la conexión. La construimos entre tres.",
        "It works without signal: it saves on the phone first and uploads the changes once it’s back. Built by a team of three.",
      ),
      technicalNote: both(
        "Para técnicos: las pantallas solo hablan con repositorios, y ellos coordinan Drift, Firestore y HTTP.",
        "For engineers: screens only talk to repositories, which coordinate Drift, Firestore and HTTP.",
      ),
      levels: [
        {
          name: both("Lo que se ve", "What you see"),
          parts: [part(both("Las pantallas de la app", "The app’s screens"), "Flutter")],
        },
        {
          name: both("Lo que controla", "What it controls"),
          parts: [
            both("Actividades", "Activities"),
            both("Horarios", "Schedules"),
            both("Presupuesto", "Budget"),
            part(
              both("Quién puede hacer qué", "Who can do what"),
              both("Tres roles", "Three roles"),
            ),
          ],
        },
        {
          name: both("Sin señal", "Without signal"),
          parts: [part(both("Guarda en el teléfono", "Saves on the phone"), "Drift / SQLite")],
        },
        {
          name: both("Con señal", "With signal"),
          parts: [
            part(
              both("Junta los cambios del grupo", "Brings the group’s changes together"),
              both("Firestore con transacciones", "Firestore with transactions"),
            ),
            part(
              both("Trae ideas de actividades", "Brings in activity ideas"),
              both("Catálogo por HTTP", "HTTP catalog"),
            ),
          ],
        },
      ],
    },
  ],
};
