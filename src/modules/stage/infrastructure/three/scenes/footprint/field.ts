import * as THREE from "three";

import type { Fjord } from "./fjord";
import { STEP_COUNT } from "./trail";

/** Valores que comparten todos los sombreadores del campo. */
export interface FieldUniforms {
  readonly time: THREE.IUniform<number>;
  readonly progress: THREE.IUniform<number>;
  readonly sun: THREE.IUniform<THREE.Vector3>;
  /** Color del sol: dorado al salir, casi blanco cuando sube. */
  readonly sunlight: THREE.IUniform<THREE.Color>;
  /** 0 es de noche, 1 es el amanecer completo. */
  readonly day: THREE.IUniform<number>;
  readonly haze: THREE.IUniform<number>;
  /** Cuánto se ha hundido cada huella. */
  readonly pressed: THREE.IUniform<Float32Array>;
  readonly ground: THREE.IUniform<THREE.Texture>;
  /** Color del cielo para cada dirección. */
  readonly skyMap: THREE.IUniform<THREE.Texture>;
  readonly cloudMap: THREE.IUniform<THREE.Texture>;
  readonly cloudSpan: THREE.IUniform<number>;
  readonly fjord: THREE.IUniform<THREE.Texture>;
  /** Lo que hace sombra y cuánto cielo ve cada punto del fiordo. */
  readonly tops: THREE.IUniform<THREE.Texture>;
  readonly openSky: THREE.IUniform<THREE.Texture>;
  /** Dónde pega el sol. */
  readonly sunMap: THREE.IUniform<THREE.Texture>;
  /** Cuánto más fino se leen las texturas. */
  readonly detail: THREE.IUniform<number>;
  readonly rockSkin: THREE.IUniform<THREE.Texture>;
  readonly turfSkin: THREE.IUniform<THREE.Texture>;
}

export const fieldUniforms = (
  sun: THREE.Vector3,
  detail: THREE.IUniform<number>,
  maps: {
    ground: THREE.Texture;
    sky: THREE.Texture;
    clouds: { map: THREE.Texture; span: number };
    fjord: Pick<Fjord, "relief" | "tops" | "openSky" | "sunMap">;
    skins: { rock: THREE.Texture; turf: THREE.Texture };
  },
): FieldUniforms => ({
  time: { value: 0 },
  progress: { value: 0 },
  sun: { value: sun },
  sunlight: { value: new THREE.Color() },
  day: { value: 0 },
  haze: { value: 1 },
  pressed: { value: new Float32Array(STEP_COUNT) },
  ground: { value: maps.ground },
  skyMap: { value: maps.sky },
  cloudMap: { value: maps.clouds.map },
  cloudSpan: { value: maps.clouds.span },
  fjord: { value: maps.fjord.relief },
  tops: { value: maps.fjord.tops },
  openSky: { value: maps.fjord.openSky },
  sunMap: maps.fjord.sunMap,
  detail,
  rockSkin: { value: maps.skins.rock },
  turfSkin: { value: maps.skins.turf },
});

export const fieldMaterial = (
  uniforms: FieldUniforms,
  shaders: { vertexShader: string; fragmentShader: string },
  options: Omit<THREE.ShaderMaterialParameters, "uniforms"> = {},
): THREE.ShaderMaterial =>
  new THREE.ShaderMaterial({ uniforms: { ...uniforms }, ...shaders, ...options });
