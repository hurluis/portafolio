import type { SceneName, ScenePointer, SceneSignal, CaptionRange } from "../domain/scene";
import type { SectionBounds } from "../domain/focus";

/** Los productos de la tienda que la escena de ventas tiene en 3D. */
export type ProductId = "spray" | "collagen" | "gel" | "serum" | "vitamins" | "mask";

/** El anuncio, los productos, la app de quien vende y los pedidos que cuenta la escena de ventas. */
export interface SalesLabels {
  /** Frases del anuncio, una después de otra. */
  readonly ad: readonly string[];
  readonly sponsored: string;
  /** El primero es el del anuncio. */
  readonly products: readonly {
    readonly id: ProductId;
    readonly name: string;
    readonly price: string;
  }[];
  readonly catalog: {
    readonly title: string;
    readonly active: string;
    readonly filters: readonly string[];
  };
  readonly buy: string;
  readonly store: string;
  /** El ícono de Shopify que ya usa la página, como trazo de 24 × 24. */
  readonly shopifyIcon: string;
  readonly seller: {
    readonly orders: string;
    readonly newOrder: string;
    readonly wholeDay: string;
    readonly pickHour: string;
    readonly busiest: string;
    /** Marcas de la gráfica: las horas 0, 10 y 20. */
    readonly axis: readonly string[];
  };
  readonly ordersPerHour: readonly number[];
  /** El nombre de cada hora de `ordersPerHour`, la última del día al final. */
  readonly hours: readonly string[];
}

/** Las pruebas que cuenta la escena del dominó: una ficha por cada una. */
export interface TestsLabels {
  readonly count: number;
}

/** Las partes de los dos sistemas y el mensaje que recibe el dueño de la tienda. */
export interface SystemsLabels {
  readonly modules: readonly string[];
  readonly services: readonly string[];
  /** Lo que viaja por el anillo que une los servicios. */
  readonly messages: string;
  readonly chat: { readonly sender: string; readonly message: readonly string[] };
}

/** Textos que las escenas escriben en 3D, ya en el idioma de la página. */
export interface SceneLabels {
  readonly greetings: readonly string[];
  readonly thanks: string;
  readonly tests: TestsLabels;
  readonly sales: SalesLabels;
  readonly systems: SystemsLabels;
}

export interface OpenSceneOptions {
  /** Pantalla vertical: el objeto va arriba y el texto abajo. */
  readonly upright: boolean;
  /** Segunda aparición de la escena, al final de la página. */
  readonly closing: boolean;
  readonly labels: SceneLabels;
}

export interface SceneFrame {
  readonly progress: number;
  /** Reloj y duración del cuadro, en segundos. */
  readonly now: number;
  readonly elapsed: number;
  readonly pointer: ScenePointer;
  readonly fade: number;
  /** Alto libre encima del panel de texto, entre 0 y 1, cuando el panel no se mueve. */
  readonly panelTop: number | null;
}

export interface OpenScene {
  /** Se mueve sola, aunque la persona no haga nada. */
  readonly animated: boolean;
  enter(): void;
  render(frame: SceneFrame): void;
  receive(signal: SceneSignal): void;
  tap(pointer: ScenePointer): void;
  close(): void;
}

export interface StageSize {
  readonly width: number;
  readonly height: number;
  /** Nitidez del lienzo. No cambia mientras se usa la página, porque cada cambio es un tirón. */
  readonly pixelRatio: number;
  /** Nitidez con la que se dibuja, que baja si el equipo no alcanza. La imagen se amplía al lienzo. */
  readonly drawnRatio: number;
}

/** El motor que dibuja. Hoy es Three.js; las reglas del escenario no lo saben. */
export interface StageEngine {
  open(scene: SceneName, options: OpenSceneOptions): Promise<OpenScene>;
  resize(size: StageSize): void;
}

/** Una sección de la página que tiene una escena detrás. */
export interface StageSection {
  readonly scene: SceneName;
  readonly closing: boolean;
  readonly captions: readonly CaptionRange[];
  bounds(): SectionBounds;
  panelTop(): number | null;
  showCaptions(progress: number): void;
  setStatus(status: "waiting" | "ready" | "failed" | "closed"): void;
}
