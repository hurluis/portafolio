import * as THREE from "three";

import { easeBetween, lerp } from "@/shared/kernel/interpolation";
import { seededRandom } from "@/shared/kernel/random";

import { cameraPath } from "../../camera-path";
import type { SceneBuilder } from "../../scene-view";
import type { Sun } from "../../optical-camera";
import { fieldUniforms } from "./field";
import { sculptGround, soil } from "./ground";
import { mountains, sky } from "./horizon";
import { flowers, grass, pollen, spikes, type Garden } from "./plants";
import { footprints, STEPS } from "./trail";

const TRAVEL = {
  landscape: cameraPath([
    [0, [-0.3, 2.35, 2.95], [-0.46, 0, 0.92], 36],
    [0.2, [-0.7, 1.75, 1.9], [-0.35, 0, -0.7], 36],
    [0.42, [-0.5, 1.5, -0.9], [-0.7, 0, -4.4], 37],
    [0.6, [0.1, 1, -0.9], [-1.2, 0.75, -8], 37],
    [0.8, [0.6, 0.62, 0.9], [-1.7, 1.15, -8], 36],
    [1, [1.2, 0.95, 2.6], [-2.1, 1.55, -8], 34],
  ]),
  upright: cameraPath([
    [0, [0.3, 3, 2.7], [0.2, 0, 1.15], 40],
    [0.2, [0.05, 2.5, 1.7], [0, 0, -0.5], 42],
    [0.42, [-0.1, 1.9, -0.7], [-0.3, 0.1, -4.6], 44],
    [0.6, [0.1, 1.2, -0.7], [-1, 0.7, -8], 46],
    [0.8, [0.2, 0.7, 0.9], [-1.6, 1.2, -8], 46],
    [1, [0.6, 1.05, 2.8], [-1.9, 1.7, -8], 44],
  ]),
};

/**
 * Huella Verde: cada paso sobre la tierra seca hace crecer pasto y flores, hasta cubrir el campo al
 * amanecer.
 */
export const buildFootprint: SceneBuilder = ({
  scene,
  renderer,
  finish,
  compact,
  upright,
  still,
}) => {
  const sun: Sun = { direction: new THREE.Vector3(-0.3, 0.2, -1).normalize(), strength: 0 };
  scene.userData["sun"] = sun;

  const prints = footprints();
  const ground = sculptGround(renderer, prints.depth, compact);
  prints.depth.dispose();
  const uniforms = fieldUniforms(sun.direction, ground.texture);
  const garden: Garden = { uniforms, prints, random: seededRandom(21), compact, upright };
  scene.add(
    sky(uniforms),
    mountains(uniforms, compact),
    soil(uniforms, compact),
    grass(garden),
    spikes(garden),
    flowers(garden),
    pollen(garden),
  );

  return {
    animated: !still,
    sway: 0.12,
    pose: TRAVEL[upright ? "upright" : "landscape"],

    update({ progress, now }) {
      const day = easeBetween(progress, 0.18, 0.74);
      uniforms.time.value = still ? 2 : now;
      uniforms.progress.value = progress;
      uniforms.day.value = day;
      uniforms.haze.value = lerp(1.3, 0.8, day);
      sun.strength = 0.4 * easeBetween(progress, 0.42, 0.72);
      STEPS.forEach(({ at }, i) => {
        uniforms.pressed.value[i] = easeBetween(progress, at - 0.03, at + 0.015);
      });

      const trailFocus = lerp(upright ? 3.3 : 2.85, 4, easeBetween(progress, 0.1, 0.4));
      const fieldFocus = upright ? 3.6 : 3.4;
      finish.focus.value = lerp(trailFocus, fieldFocus, easeBetween(progress, 0.55, 0.8));
      finish.aperture.value = lerp(0.9, 0.2, easeBetween(progress, 0.35, 0.8));
      finish.vignette.value = 0.6;
      finish.bloom.value = 0.05;
      finish.exposure.value = lerp(1, 0.86, day);
      finish.filmic.value = 1;
    },
    dispose: () => ground.dispose(),
  };
};
