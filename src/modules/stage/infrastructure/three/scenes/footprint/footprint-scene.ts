import * as THREE from "three";

import { clamp, easeBetween, lerp } from "@/shared/kernel/interpolation";
import { seededRandom } from "@/shared/kernel/random";

import { cameraPath } from "../../camera-path";
import type { SceneBuilder } from "../../scene-view";
import type { Sun } from "../../optical-camera";
import { fieldUniforms } from "./field";
import { carveFjord } from "./fjord";
import { sculptGround, soil } from "./ground";
import { gulls } from "./gulls";
import { volumetricClouds } from "./clouds";
import { sky } from "./horizon";
import { lake } from "./lake";
import { mountains } from "./mountains";
import { flowers, grass, pollen, spikes, type Garden } from "./plants";
import { scatter } from "./scatter";
import { skyLight } from "./sky-light";
import { weaveSkins } from "./surfaces";
import { footprints, STEPS } from "./trail";
import { village } from "./village";

/** Recorrido del sol: hacia dónde queda (radianes, 0 al frente) y el seno de su altura. */
const SUN = {
  /** Cae sobre el camino para que se lea la huella. */
  trail: { turn: -0.29, height: 0.19 },
  /** Asoma entre los cerros de la izquierda. */
  sunrise: { turn: -0.6, height: 0.125 },
  /** Ya alto y de lado: enciende las laderas y deja sombra en las cárcavas. */
  morning: { turn: 1.7, height: 0.47 },
} as const;
const GOLD = new THREE.Color(1, 0.66, 0.38);
const DAYLIGHT = new THREE.Color(1, 0.9, 0.74);

const TRAVEL = {
  landscape: cameraPath([
    [0, [-0.3, 2.35, 2.95], [-0.46, 0, 0.92], 36],
    [0.2, [-0.7, 1.75, 1.9], [-0.35, 0, -0.7], 36],
    [0.42, [-0.5, 1.5, -0.9], [-0.7, 0, -4.4], 37],
    [0.6, [0.1, 1.3, -0.9], [-1.9, 1.35, -8], 37],
    [0.8, [0.6, 1.7, 0.9], [-1.9, 1.7, -8], 36],
    [1, [1.3, 3.1, 3.2], [-2.3, 2.95, -9], 35],
  ]),
  upright: cameraPath([
    [0, [0.3, 3, 2.7], [0.2, 0, 1.15], 40],
    [0.2, [0.05, 2.5, 1.7], [0, 0, -0.5], 42],
    [0.42, [-0.1, 1.9, -0.7], [-0.3, 0.1, -4.6], 44],
    [0.6, [0.1, 1.4, -0.7], [-2.6, 1.3, -8], 46],
    [0.8, [0.2, 1.4, 0.9], [-2.9, 1.5, -8], 46],
    [1, [0.6, 3.1, 3], [-3.3, 2.5, -9], 44],
  ]),
};

/**
 * Huella Verde: cada paso sobre la tierra seca hace crecer pasto y flores, hasta que el campo se vuelve
 * una pradera frente a un fiordo de Lofoten.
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
  const air = skyLight(renderer, sun.direction);
  const fjord = carveFjord(renderer, compact);
  const skins = weaveSkins(renderer, compact);
  const clouds = volumetricClouds(renderer, sun.direction, { compact, upright });
  const uniforms = fieldUniforms(sun.direction, {
    ground: ground.texture,
    sky: air.map,
    clouds,
    fjord,
    skins,
  });
  const garden: Garden = { uniforms, prints, random: seededRandom(21), compact, upright };
  const field = [
    soil(uniforms, compact),
    grass(garden),
    spikes(garden),
    flowers(garden),
    pollen(garden),
  ];
  const birds = gulls(uniforms, garden.random, compact ? 9 : 16);
  const town = village(uniforms, garden.random, compact);
  const bushes = scatter(uniforms, garden.random, {
    kind: "bush",
    count: compact ? 6000 : 26_000,
    compact,
  });
  const stones = scatter(uniforms, garden.random, {
    kind: "stone",
    count: compact ? 1200 : 5000,
    compact,
  });
  fjord.stamp([town, bushes, stones]);
  const landscape = [
    sky(uniforms),
    mountains(uniforms, compact),
    town,
    bushes,
    stones,
    lake(uniforms, compact, [...field, birds, bushes, stones]),
    birds,
  ];
  scene.add(...landscape, ...field);
  const travel = TRAVEL[upright ? "upright" : "landscape"];

  return {
    animated: !still,
    sway: 0.12,
    pose(progress, aspect) {
      const pose = travel(progress);
      // En una ventana angosta el texto tapa la pradera: la cámara mira más arriba y cabe la cumbre.
      const narrow = clamp((1.5 - aspect) / 0.6, 0, 1) * easeBetween(progress, 0.6, 1);
      if (!upright) pose.target.y += 0.4 * narrow;
      return pose;
    },

    update({ progress, now }) {
      const day = easeBetween(progress, 0.2, 0.58);
      const dawn = easeBetween(progress, 0.28, 0.5);
      const morning = easeBetween(progress, 0.64, 0.86);
      // Mientras la cámara mira al suelo, el paisaje no se dibuja.
      for (const piece of landscape) piece.visible = progress > 0.28;
      uniforms.time.value = still ? 2 : now;
      uniforms.progress.value = progress;
      uniforms.day.value = day;
      uniforms.haze.value = lerp(1.3, 0.8, day);
      const { trail, sunrise, morning: high } = SUN;
      const turn = lerp(lerp(trail.turn, sunrise.turn, dawn), high.turn, morning);
      const height = lerp(lerp(trail.height, sunrise.height, dawn), high.height, morning);
      const flat = Math.sqrt(1 - height * height);
      sun.direction.set(Math.sin(turn) * flat, height, -Math.cos(turn) * flat);
      uniforms.sunlight.value.lerpColors(GOLD, DAYLIGHT, morning);
      // En el cielo el sol viene de más abajo: empieza bajo el horizonte y de ahí sale el dorado.
      air.update(lerp(lerp(-0.06, 0.12, day), high.height, morning));
      if (!still && progress > 0.28) clouds.update(now);
      sun.strength = 0.8 * easeBetween(progress, 0.4, 0.58) * (1 - morning);
      STEPS.forEach(({ at }, i) => {
        uniforms.pressed.value[i] = easeBetween(progress, at - 0.03, at + 0.015);
      });

      const trailFocus = lerp(upright ? 3.3 : 2.85, 4, easeBetween(progress, 0.1, 0.4));
      const fieldFocus = upright ? 3.6 : 3.4;
      finish.focus.value = lerp(trailFocus, fieldFocus, easeBetween(progress, 0.55, 0.8));
      finish.aperture.value = lerp(0.9, 0, easeBetween(progress, 0.35, 0.72));
      finish.vignette.value = lerp(0.6, 0.4, morning);
      finish.bloom.value = 0.05;
      finish.occlusion.value = 0.4;
      finish.exposure.value = lerp(lerp(1, 0.66, day), 0.6, morning);
      finish.filmic.value = 1;
    },
    dispose() {
      ground.dispose();
      air.dispose();
      fjord.dispose();
      skins.dispose();
      clouds.dispose();
    },
  };
};
