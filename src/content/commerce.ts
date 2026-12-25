import type { CommerceContent } from "@/modules/portfolio";
import { both } from "@/shared/kernel/language";

export const commerce: CommerceContent = {
  title: both("También vendo en línea", "I also sell online"),
  lead: both(
    "Desde enero de 2026 tengo mi propia tienda en Shopify. Escojo los productos, armo las páginas, grabo y edito los videos, y manejo la pauta en Meta, TikTok y Google.",
    "Since January 2026 I’ve run my own Shopify store. I pick the products, build the pages, shoot and edit the videos, and manage the ads on Meta, TikTok and Google.",
  ),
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
  ],
  figure: {
    title: both("171 pedidos en un solo día", "171 orders in a single day"),
    image: "images/shopify-orders.jpg",
    width: 739,
    height: 330,
    caption: both(
      "Pedidos por hora ese día, tomado del panel de Shopify.",
      "Orders per hour that day, from the Shopify dashboard.",
    ),
  },
};
