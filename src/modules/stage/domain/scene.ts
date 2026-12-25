export type SceneName = "wall" | "portrait" | "store" | "footprint" | "systems";

/** Tramo del recorrido en que un texto acompaña a la escena, entre 0 y 1. */
export interface CaptionRange {
  readonly from: number;
  readonly to: number;
}

/** Lo que la página le cuenta a una escena mientras está abierta. */
export type SceneSignal =
  /** El muro de la portada escribe esto; vacío, vuelve a lo suyo. */
  | { readonly type: "write"; readonly text: string }
  /** El muro del cierre saluda a quien escribió su nombre en el contacto. */
  | { readonly type: "visitor"; readonly name: string }
  | {
      readonly type: "system";
      readonly kind: "monolith" | "services";
      readonly broken: readonly number[];
    };

/** Posición sobre la escena: de -1 a 1, con el cero en el centro. */
export interface ScenePointer {
  readonly x: number;
  readonly y: number;
  readonly inside: boolean;
}
