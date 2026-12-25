import type { PerspectiveCamera, Scene, Texture, Vector3, WebGLRenderer } from "three";

import type { OpenSceneOptions, SceneFrame } from "../../application/ports";
import type { ScenePointer, SceneSignal } from "../../domain/scene";
import type { FinishUniforms } from "./optical-camera";

export interface CameraPose {
  readonly position: Vector3;
  readonly target: Vector3;
  readonly fov: number;
}

/** Lo que cada escena recibe para armarse. */
export interface SceneContext extends OpenSceneOptions {
  readonly scene: Scene;
  readonly camera: PerspectiveCamera;
  readonly renderer: WebGLRenderer;
  readonly finish: FinishUniforms;
  /** Celular o equipo táctil: menos piezas y texturas más pequeñas. */
  readonly compact: boolean;
  /** La persona pidió menos movimiento. */
  readonly still: boolean;
  loadTexture(url: string): Promise<Texture>;
  /** La persona tocó una pieza de los sistemas. */
  onPartTapped(part: number): void;
  setCursor(cursor: string): void;
}

/** Lo que cada escena devuelve: su cámara y cómo cambia en cada cuadro. */
export interface SceneView {
  readonly animated: boolean;
  /** Cuánto se mueve la cámara con el puntero, en unidades de la escena. */
  readonly sway?: number;
  pose(progress: number, aspect: number): CameraPose;
  /** Corrimiento del encuadre para dejarle espacio al texto, en fracciones de la ventana. */
  offset?(aspect: number): readonly [x: number, y: number];
  /** La sección acaba de quedar a la vista. */
  enter?(): void;
  update(frame: SceneFrame): void;
  receive?(signal: SceneSignal): void;
  tap?(pointer: ScenePointer): void;
  dispose?(): void;
}

export type SceneBuilder = (context: SceneContext) => SceneView | Promise<SceneView>;
