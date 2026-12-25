import type { SceneName, ScenePointer, SceneSignal, CaptionRange } from "../domain/scene";
import type { SectionBounds } from "../domain/focus";

/** Textos que las escenas escriben en 3D, ya en el idioma de la página. */
export interface SceneLabels {
  readonly greetings: readonly string[];
  readonly thanks: string;
  readonly parts: Readonly<Record<"monolith" | "services", readonly string[]>>;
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
  readonly pixelRatio: number;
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
