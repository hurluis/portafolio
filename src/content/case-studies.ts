import type { CaseStudy } from "@/modules/portfolio";
import { both } from "@/shared/kernel/language";

const STORE_REPOSITORY = "https://github.com/hurluis/tienda-h-restrepo";

export const storeCase = {
  captions: [
    {
      from: 0,
      to: 0.17,
      title: both("Tienda Jorge H. Restrepo", "Jorge H. Restrepo store"),
      text: both(
        "Equipos de impresión, fotocopiado y papelería en Medellín. Baja despacio: se abre, se desarma y se vuelve a armar.",
        "Printing equipment and stationery in Medellín. Scroll slowly: it opens, comes apart and goes back together.",
      ),
    },
    {
      from: 0.18,
      to: 0.49,
      title: both("Lo que ve el cliente", "What the customer sees"),
      text: both(
        "Busca, mira el precio y pide por WhatsApp. Cada pieza está pensada por separado.",
        "They search, check the price and order on WhatsApp. Every piece is designed on its own.",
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
      to: 0.9,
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
  } satisfies CaseStudy,
} as const;

export const footprintCase = {
  captions: [
    {
      from: 0,
      to: 0.085,
      title: both("No toda huella hace daño", "Not every footprint does harm"),
      text: both(
        "Baja y camina. Donde pisas, crece.",
        "Scroll to walk. Where you step, things grow.",
      ),
    },
    {
      from: 0.095,
      to: 0.21,
      title: "Huella Verde SAS",
      text: both(
        "Una empresa de servicios sociales y ambientales que necesitaba explicar lo que hace.",
        "A social and environmental services company that needed to explain what it does.",
      ),
    },
    {
      from: 0.225,
      to: 0.52,
      title: both("Le hice su página", "I built their website"),
      text: both(
        "Con dominio propio y preparada para que Google la entienda.",
        "With its own domain, and set up so Google understands it.",
      ),
    },
    {
      from: 0.88,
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

export const luckyFragance: CaseStudy = {
  heading: {
    title: "Lucky Fragance",
    lead: both(
      "Prototipo de una tienda de perfumes. La interfaz está completa. Falta la parte de atrás, así que no recibe pedidos.",
      "Prototype of a perfume store. The interface is complete. The back end isn’t built, so it takes no orders.",
    ),
  },
  clip: {
    video: "video/lucky-fragance.mp4",
    poster: "images/lucky-fragance-poster.jpg",
    width: 1120,
    height: 700,
    description: both("Recorrido por el prototipo", "A walk through the prototype"),
  },
  points: [
    {
      title: both("Una entrada que se recorre", "An entrance you scroll through"),
      text: both(
        "Los frascos aparecen uno a uno mientras bajas, y cada perfume cambia la luz de la página.",
        "Bottles appear one by one as you scroll, and each perfume changes the light on the page.",
      ),
    },
    {
      title: both("El catálogo entero", "The full catalog"),
      text: both(
        "Ofertas, categorías, buscador y carrito, en computador y en celular.",
        "Deals, categories, search and cart, on desktop and on mobile.",
      ),
    },
    {
      title: both("Una propuesta", "A proposal"),
      text: both(
        "Es un diseño para mostrar, no la tienda oficial de la marca.",
        "It’s a design to show, not the brand’s official store.",
      ),
    },
  ],
};
