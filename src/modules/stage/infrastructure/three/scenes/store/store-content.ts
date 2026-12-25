/** Lo que se ve dentro de la tienda. El código y las tablas son ejemplos simplificados. */

/** La pantalla es 16:10, como la captura. Medidas en unidades de la escena. */
export const SCREEN = { width: 2.86, height: 1.7875 } as const;
export const SCREENSHOT = { width: 1920, height: 1200 } as const;

export interface Cutout {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  /** Cuánto se separa de la pantalla al abrirse. */
  readonly lift: number;
  readonly radius: number;
  /** Con qué imagen se cubre: la captura tal cual, o una sin las piezas que flotan encima. */
  readonly skin?: "bar" | "card";
}

const cut = (
  [x, y, width, height]: readonly [number, number, number, number],
  lift: number,
  radius: number,
  skin?: Cutout["skin"],
): Cutout => ({ x, y, width, height, lift, radius, ...(skin && { skin }) });

/** Pedazos reales de la portada de la tienda, en píxeles de la captura. */
export const BAR_PARTS = [
  cut([411, 16, 820, 69], 0.085, 14),
  cut([1527, 18, 148, 65], 0.085, 32),
] as const;
export const CARD_PARTS = [
  cut([69, 160, 940, 912], 0.12, 20),
  cut([1080, 290, 540, 176], 0.12, 6),
  cut([1080, 480, 690, 98], 0.1, 6),
  cut([1088, 596, 514, 35], 0.13, 17),
  cut([1088, 641, 322, 35], 0.13, 17),
  cut([1088, 686, 517, 35], 0.13, 17),
  cut([1080, 738, 250, 54], 0.14, 6),
  cut([1088, 812, 347, 74], 0.21, 36),
  cut([1448, 812, 349, 74], 0.17, 36),
] as const;
export const CUTOUTS: readonly Cutout[] = [
  cut([0, 0, 1920, 102], 0.03, 0, "bar"),
  cut([48, 139, 1824, 954], 0.05, 28, "card"),
  ...BAR_PARTS,
  ...CARD_PARTS,
  cut([1800, 1080, 84, 84], 0.2, 42),
];

export const CODE: readonly { readonly text: string; readonly indent: number }[] = [
  { text: "// El carrito arma el pedido", indent: 0 },
  { text: "export function mensajePedido(carrito: Linea[]) {", indent: 0 },
  { text: "const total = carrito.reduce(", indent: 1 },
  { text: "(suma, l) => suma + l.precio * l.cantidad, 0);", indent: 2 },
  { text: "const lineas = carrito.map(", indent: 1 },
  { text: "(l) => `${l.cantidad} x ${l.nombre}`);", indent: 2 },
  { text: "", indent: 0 },
  { text: "return `Hola, quiero pedir:\\n${lineas.join('\\n')}", indent: 1 },
  { text: "Total: $${total.toLocaleString('es-CO')}`;", indent: 1 },
  { text: "}", indent: 0 },
];

export const TABLES: readonly { readonly name: string; readonly fields: readonly string[] }[] = [
  { name: "productos", fields: ["nombre", "precio", "oferta hasta"] },
  { name: "categorías", fields: ["nombre", "orden"] },
  { name: "variantes", fields: ["producto", "presentación", "precio"] },
  { name: "fotos y videos", fields: ["producto", "archivo", "orden"] },
];
