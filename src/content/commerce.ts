import type { CommerceContent } from "@/modules/portfolio";
import { both } from "@/shared/kernel/language";

/** De 11 de la mañana a 11 de la noche. */
const hoursOfSale = (am: string, pm: string): readonly string[] => [
  `11 ${am}`,
  `12 ${pm}`,
  ...Array.from({ length: 11 }, (_, i) => `${i + 1} ${pm}`),
];

/** La tienda es real. El producto que muestra la escena es un ejemplo. */
export const sales = {
  captions: [
    {
      from: 0,
      to: 0.19,
      title: both("También vendo", "I also sell"),
      text: both(
        "Desde enero de 2026 tengo mi propia tienda en Shopify. Así se consigue una venta, con un producto de ejemplo.",
        "Since January 2026 I’ve run my own Shopify store. This is how a sale happens, with a sample product.",
      ),
    },
    {
      from: 0.2,
      to: 0.37,
      title: both("Un anuncio que detiene el dedo", "An ad that stops the scroll"),
      text: both(
        "Escribo el guion, grabo y edito el video. Luego lo pongo en Meta, TikTok o Google y mido cuál funciona.",
        "I write the script, shoot and edit the video. Then I run it on Meta, TikTok or Google and measure which one works.",
      ),
    },
    {
      from: 0.38,
      to: 0.62,
      title: both("Una página que convence", "A page that convinces"),
      text: both(
        "El anuncio lleva a una página hecha para ese producto: qué resuelve, cuánto cuesta y un botón claro.",
        "The ad leads to a page made for that product: what it solves, what it costs and a clear button.",
      ),
    },
    {
      from: 0.64,
      to: 2,
      title: both("171 pedidos en un solo día", "171 orders in a single day"),
      text: both(
        "Cada caja es un pedido real de mi tienda, puesto en la hora en que entró.",
        "Each box is a real order from my store, placed at the hour it came in.",
      ),
    },
  ],
  screen: {
    ad: both(
      ["¿Lees de noche?", "Esta luz no despierta a nadie", "Se carga y va contigo"],
      ["Reading at night?", "This light wakes no one up", "Charge it and take it along"],
    ),
    sponsored: both("Publicidad", "Sponsored"),
    product: {
      name: both("Lámpara Luna", "Luna lamp"),
      price: "$ 129.900",
      reasons: both(
        ["Tres tonos de luz", "Batería recargable", "Pagas al recibir"],
        ["Three light tones", "Rechargeable battery", "Pay on delivery"],
      ),
      option: {
        name: both("Tono de luz", "Light tone"),
        values: both(["Cálido", "Neutro", "Frío"], ["Warm", "Neutral", "Cool"]),
      },
      addToCart: both("Agregar al carrito", "Add to cart"),
      buyNow: both("Comprar ahora", "Buy it now"),
    },
    buy: both("Comprar", "Buy"),
    store: both("Mi tienda", "My store"),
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
