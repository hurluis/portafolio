import type { CaseStudy } from "@/modules/portfolio";
import { both } from "@/shared/kernel/language";

const STORE_REPOSITORY = "https://github.com/hurluis/tienda-h-restrepo";
const decision = (file: string) => `${STORE_REPOSITORY}/blob/main/docs/adr/${file}.md`;

export const storeCase = {
  captions: [
    {
      from: 0,
      to: 0.13,
      title: both("Tienda Jorge H. Restrepo", "Jorge H. Restrepo store"),
      text: both(
        "Equipos de impresión, fotocopiado y papelería en Medellín. Baja despacio: se abre, se desarma y se vuelve a armar.",
        "Printing equipment and stationery in Medellín. Scroll slowly: it opens, comes apart and goes back together.",
      ),
    },
    {
      from: 0.17,
      to: 0.29,
      title: both("Lo que ve el cliente", "What the customer sees"),
      text: both(
        "Busca un producto, mira el precio y pide por WhatsApp.",
        "They search for a product, check the price and order on WhatsApp.",
      ),
    },
    {
      from: 0.36,
      to: 0.48,
      title: both("La interfaz", "The interface"),
      text: both(
        "Cada pieza está pensada por separado: buscador, foto, precio y botón.",
        "Every piece is designed on its own: search, photo, price and button.",
      ),
    },
    {
      from: 0.5,
      to: 0.61,
      title: both("El código", "The code"),
      text: both(
        "El carrito arma el mensaje con los productos y el total. Este es un ejemplo simplificado.",
        "The cart writes the message with the products and the total. This is a simplified example.",
      ),
    },
    {
      from: 0.63,
      to: 0.74,
      title: both("Los datos", "The data"),
      text: both(
        "El dueño cambia productos, ofertas y fotos desde su panel, sin llamarme.",
        "The owner updates products, deals and photos from an admin panel, without calling me.",
      ),
    },
    {
      from: 0.76,
      to: 0.87,
      title: both("Las pruebas", "The tests"),
      text: both(
        "Más de 1.400 revisiones automáticas antes de publicar un cambio.",
        "More than 1,400 automated checks before a change goes live.",
      ),
    },
    {
      from: 0.93,
      to: 2,
      title: both("En el computador y en el celular", "On desktop and on mobile"),
      text: both("Publicada con su propio dominio.", "Live on its own domain."),
      link: {
        label: both("Abrir jorgehrestrepo.com", "Open jorgehrestrepo.com"),
        url: "https://jorgehrestrepo.com",
      },
    },
  ],
  study: {
    clip: {
      video: "video/store.mp4",
      poster: "images/store-poster.jpg",
      width: 1120,
      height: 700,
      description: both("Recorrido por la tienda en línea", "A walk through the live store"),
    },
    points: [
      {
        title: both("Lo que necesitaba", "What they needed"),
        text: both(
          "Mostrar sus equipos con precios y ofertas al día, y recibir pedidos completos por WhatsApp.",
          "To show their equipment with up-to-date prices and deals, and to get complete orders on WhatsApp.",
        ),
      },
      {
        title: both("Lo que hice", "What I did"),
        text: both(
          "Diseñé, programé y publiqué la tienda y el panel del dueño. Proyecto individual, de octubre a diciembre de 2026.",
          "I designed, coded and published the store and the owner’s admin panel. Solo project, October to December 2026.",
        ),
      },
      {
        title: both("Cómo quedó", "How it turned out"),
        text: both(
          "Catálogo con variantes, ofertas con fecha, videos de producto y SEO local, en línea con dominio propio.",
          "A catalog with variants, dated deals, product videos and local SEO, live on its own domain.",
        ),
      },
    ],
    site: "https://jorgehrestrepo.com",
    code: STORE_REPOSITORY,
    decisions: {
      title: both(
        "Cuatro de las 25 decisiones que dejé escritas",
        "Four of the 25 decisions I wrote down",
      ),
      items: [
        {
          title: both("El precio lo calcula el servidor", "The server works out the price"),
          text: both(
            "Así nadie puede cambiar el valor de un pedido desde el navegador.",
            "So nobody can change an order’s value from the browser.",
          ),
          url: decision("0012-precio-en-servidor-y-pedido-registrado"),
        },
        {
          title: both("Un solo programa con cuatro módulos", "One program with four modules"),
          text: both(
            "Catálogo, pedidos, cotizaciones y usuarios viven juntos. Separarlos costaría más de lo que ayuda.",
            "Catalog, orders, quotes and users live together. Splitting them would cost more than it helps.",
          ),
          url: decision("0003-clean-architecture-monolito-modular"),
        },
        {
          title: both("Las capas no se pueden mezclar", "Layers can’t be mixed"),
          text: both(
            "Una regla automática revisa en cada cambio que las reglas del negocio no dependan de la pantalla ni de la base de datos.",
            "An automatic rule checks on every change that business rules don’t depend on the screen or the database.",
          ),
          url: decision("0004-reglas-de-dependencia-automaticas"),
        },
        {
          title: both(
            "El pedido sale completo por WhatsApp",
            "The full order goes out on WhatsApp",
          ),
          text: both(
            "El mensaje va escrito con productos y total, y la tienda no guarda los pedidos.",
            "The message is already written with products and total, and the store doesn’t keep the orders.",
          ),
          url: decision("0019-pedidos-solo-por-whatsapp"),
        },
      ],
    },
  } satisfies CaseStudy,
} as const;

export const footprintCase = {
  captions: [
    {
      from: 0,
      to: 0.15,
      title: both("No toda huella hace daño", "Not every footprint does harm"),
      text: both(
        "Baja y camina. Donde pisas, crece.",
        "Scroll to walk. Where you step, things grow.",
      ),
    },
    {
      from: 0.24,
      to: 0.46,
      title: "Huella Verde SAS",
      text: both(
        "Una empresa de servicios sociales y ambientales que necesitaba explicar lo que hace.",
        "A social and environmental services company that needed to explain what it does.",
      ),
    },
    {
      from: 0.56,
      to: 0.76,
      title: both("Le hice su página", "I built their website"),
      text: both(
        "Con dominio propio y preparada para que Google la entienda.",
        "With its own domain, and set up so Google understands it.",
      ),
    },
    {
      from: 0.86,
      to: 2,
      title: both("Está en línea hoy", "It’s live today"),
      text: both(
        "Proyecto individual, de febrero a junio de 2026.",
        "Solo project, February to June 2026.",
      ),
      link: {
        label: both("Abrir huellaverde.co", "Open huellaverde.co"),
        url: "https://huellaverde.co",
      },
    },
  ],
  study: {
    clip: {
      video: "video/footprint.mp4",
      poster: "images/footprint-poster.jpg",
      width: 1120,
      height: 700,
      description: both("Recorrido por el sitio en línea", "A walk through the live website"),
    },
    points: [
      {
        title: both("Animación propia", "My own animation engine"),
        text: both(
          "La programé en JavaScript, sin librerías de animación. Todo se mueve desde un solo ciclo y se detiene si la persona pide menos movimiento.",
          "I wrote it in JavaScript, with no animation library. Everything runs on a single frame loop and stops if the visitor asks for less motion.",
        ),
      },
      {
        title: both("Formulario protegido", "A protected form"),
        text: both(
          "Se envía sin recargar la página, con una trampa para robots y un límite de envíos.",
          "It sends without reloading the page, with a bot trap and a sending limit.",
        ),
      },
      {
        title: both("Lista para buscadores", "Ready for search engines"),
        text: both(
          "Datos estructurados, mapa del sitio y vista previa al compartir el enlace.",
          "Structured data, a sitemap and a preview when the link is shared.",
        ),
      },
      {
        title: both("Publicada con su dominio", "Published on its domain"),
        text: both(
          "Configuré el dominio, las redirecciones y el despliegue en Vercel.",
          "I set up the domain, the redirects and the deployment on Vercel.",
        ),
      },
    ],
    site: "https://huellaverde.co",
    code: "https://github.com/hurluis/Proyecto_HuellaVerde",
  } satisfies CaseStudy,
} as const;
