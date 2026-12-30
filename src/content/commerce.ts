import type { CommerceContent } from "@/modules/portfolio";
import { both } from "@/shared/kernel/language";

/** De 11 de la mañana a 11 de la noche. */
const hoursOfSale = (am: string, pm: string): readonly string[] => [
  `11 ${am}`,
  `12 ${pm}`,
  ...Array.from({ length: 11 }, (_, i) => `${i + 1} ${pm}`),
];

const STORE = "Mercado Fijo";

/** La tienda, los productos, sus precios y sus páginas son los de verdad. */
export const sales = {
  captions: [
    {
      from: 0,
      to: 0.13,
      title: STORE,
      text: both(
        "Mi tienda en Shopify, desde enero de 2026. Así llega una venta, de principio a fin.",
        "My Shopify store, since January 2026. This is how a sale comes in, from start to finish.",
      ),
    },
    {
      from: 0.14,
      to: 0.27,
      title: both("Un anuncio que detiene el dedo", "An ad that stops the scroll"),
      text: both(
        "Escribo el guion, grabo y edito el video. Luego lo pongo en Meta, TikTok o Google y mido cuál funciona.",
        "I write the script, shoot and edit the video. Then I run it on Meta, TikTok or Google and measure which one works.",
      ),
    },
    {
      from: 0.28,
      to: 0.415,
      title: both("Una página que convence", "A page that convinces"),
      text: both(
        "El anuncio lleva a una página hecha para ese producto: qué resuelve, cuánto cuesta, cómo se usa y un botón claro.",
        "The ad leads to a page made for that product: what it solves, what it costs, how to use it and a clear button.",
      ),
    },
    {
      from: 0.43,
      to: 0.765,
      title: both("Cada producto, su propia página", "Every product, its own page"),
      text: both(
        "Spray, colágeno, gel, sérum, vitaminas y mascarilla: los publico en Shopify y cada uno lleva su diseño, sus textos y sus colores. Toca uno para abrir su página.",
        "Spray, collagen, gel, serum, vitamins and face mask: I list them on Shopify and give each one its own design, copy and colors. Tap one to open its page.",
      ),
    },
    {
      from: 0.785,
      to: 2,
      title: both("171 pedidos en un solo día", "171 orders in a single day"),
      text: both(
        "Cada caja es un pedido real de mi tienda, puesto en la hora en que entró.",
        "Each box is a real order from my store, placed at the hour it came in.",
      ),
    },
  ],
  /** Precios del catálogo exportado de Shopify. El primero es el del anuncio. */
  products: [
    { id: "spray", name: both("Spray depilador", "Hair removal spray"), price: "$ 89.900" },
    { id: "collagen", name: both("Colágeno en polvo", "Collagen powder"), price: "$ 89.900" },
    { id: "gel", name: both("Gel para músculos", "Muscle gel"), price: "$ 79.900" },
    { id: "serum", name: both("Sérum facial", "Face serum"), price: "$ 79.900" },
    { id: "vitamins", name: both("Vitaminas en gotas", "Vitamin drops"), price: "$ 89.900" },
    { id: "mask", name: both("Mascarilla de noche", "Night face mask"), price: "$ 69.900" },
  ],
  screen: {
    ad: both(
      ["Piel suave sin cuchilla", "Sin dolor, sin cortes", "Pagas al recibir"],
      ["Smooth skin, no razor", "No pain, no cuts", "Pay on delivery"],
    ),
    sponsored: both("Publicidad", "Sponsored"),
    buy: both("Comprar", "Buy"),
    catalog: {
      title: both("Productos", "Products"),
      active: both("Activo", "Active"),
      filters: both(["Todos", "Activos", "Borradores"], ["All", "Active", "Drafts"]),
    },
    store: STORE,
    /** Lo que ve quien vende en la app de Shopify. */
    seller: {
      orders: both("Pedidos", "Orders"),
      newOrder: both("Pedido nuevo", "New order"),
      wholeDay: both("Todo el día", "All day"),
      pickHour: both("Elige una hora", "Pick an hour"),
      busiest: both("Horas con más pedidos", "Busiest hours"),
      /** Las mismas tres marcas de la gráfica real: la hora 0, la 10 y la 20. */
      axis: both(["12 a. m.", "10 a. m.", "8 p. m."], ["12 am", "10 am", "8 pm"]),
    },
  },
  /** Leídos de la gráfica del panel de Shopify, de 11 a. m. a 11 p. m. Antes no entró ninguno. */
  ordersPerHour: [10, 27, 19, 16, 18, 15, 13, 7, 11, 8, 12, 8, 7],
  hours: both(hoursOfSale("a. m.", "p. m."), hoursOfSale("am", "pm")),
} as const;

export const commerce: CommerceContent = {
  title: both("Lo que manejo para vender", "What I handle to sell"),
  facts: [
    {
      label: both("Tienda", "Store"),
      value: both(
        "Shopify, dropshipping y páginas de producto",
        "Shopify, dropshipping and product pages",
      ),
    },
    { label: both("Pauta", "Ads"), value: "Meta Ads, TikTok Ads, Google Ads" },
    {
      label: both("Contenido", "Content"),
      value: both("Guion, grabación y edición de video", "Scripting, shooting and video editing"),
    },
    {
      label: both("Buscadores", "Search"),
      value: both(
        "SEO y datos estructurados para que Google entienda la página",
        "SEO and structured data, so Google understands the page",
      ),
    },
  ],
  figure: {
    image: "images/shopify-orders.jpg",
    width: 739,
    height: 330,
    caption: both(
      "Los mismos 171 pedidos en el panel de Shopify.",
      "The same 171 orders on the Shopify dashboard.",
    ),
  },
};
