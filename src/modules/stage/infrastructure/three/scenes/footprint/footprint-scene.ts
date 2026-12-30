import * as THREE from "three";

import { clamp, easeBetween, lerp } from "@/shared/kernel/interpolation";
import { seededRandom } from "@/shared/kernel/random";

import { glidePath } from "../../camera-path";
import type { SceneBuilder } from "../../scene-view";
import type { Sun } from "../../optical-camera";
import { fieldUniforms } from "./field";
import { carveFjord } from "./fjord";
import { sculptGround, soil } from "./ground";
import { gulls } from "./gulls";
import { volumetricClouds } from "./clouds";
import { cirrus, sky } from "./horizon";
import { lake } from "./lake";
import { mountains } from "./mountains";
import { ripples } from "./ripples";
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
  /** Bajo y de lado: enciende de rojo las cumbres y deja sombra en las cárcavas. */
  evening: { turn: 1.55, height: 0.26 },
} as const;
const GOLD = new THREE.Color(1, 0.66, 0.38);
const EMBER = new THREE.Color(1, 0.5, 0.26);

/** Hasta aquí se camina sobre la tierra; de aquí en adelante la cámara vuela por el fiordo. */
const TAKEOFF = 0.42;

/** De la pradera al agua, por el canal, bajo el puente y hasta el pie de las dos cumbres. */
const TRAVEL = {
  landscape: glidePath([
    [0, [-0.3, 2.35, 2.95], [-0.46, 0, 0.92], 36],
    [0.084, [-0.7, 1.75, 1.9], [-0.35, 0, -0.7], 36],
    [0.176, [-0.5, 1.5, -0.9], [-0.7, 0, -4.4], 37],
    [0.252, [0.1, 1.3, -0.9], [-1.9, 1.35, -8], 37],
    [0.336, [0.6, 1.7, 0.9], [-1.9, 1.7, -8], 36],
    [TAKEOFF, [1.3, 3.1, 3.2], [-2.3, 2.95, -9], 35],
    [0.54, [0.4, 1.7, -4.5], [-2.8, 1.1, -16.5], 38],
    [0.62, [-2, 0.9, -15], [-5.1, 0.4, -27], 42],
    [0.7, [-5, -1.6, -26], [-8.6, -1.4, -38], 44],
    [0.78, [-9, -2.4, -38.5], [-13, -1.7, -50.5], 44],
    [0.87, [-12.9, -2.5, -53], [-17.2, -1.2, -65], 46],
    [0.93, [-14.7, -2.4, -62.5], [-21.2, -0.4, -74], 47],
    [1, [-18.5, -1.9, -73], [-26.1, 1.5, -84.7], 46],
  ]),
  upright: glidePath([
    [0, [0.3, 3, 2.7], [0.2, 0, 1.15], 40],
    [0.084, [0.05, 2.5, 1.7], [0, 0, -0.5], 42],
    [0.176, [-0.1, 1.9, -0.7], [-0.3, 0.1, -4.6], 44],
    [0.252, [0.1, 1.4, -0.7], [-2.6, 1.3, -8], 46],
    [0.336, [0.2, 1.4, 0.9], [-2.9, 1.5, -8], 46],
    [TAKEOFF, [0.6, 3.1, 3], [-3.3, 2.5, -9], 44],
    [0.54, [0.2, 1.7, -4.5], [-3.6, 1, -16.5], 47],
    [0.62, [-2, 0.9, -15], [-5.8, 0.2, -27], 50],
    [0.7, [-5, -1.6, -26], [-9.2, -1.4, -38], 52],
    [0.78, [-9, -2.4, -38.5], [-13.4, -1.5, -50.5], 54],
    [0.87, [-12.9, -2.5, -53], [-17.8, -1, -65], 56],
    [0.93, [-14.7, -2.4, -62.5], [-21.8, 0, -74], 56],
    [1, [-18.5, -1.9, -73], [-26.6, 1.5, -84.4], 55],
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
  const veil = cirrus(renderer, compact);
  const uniforms = fieldUniforms(sun.direction, finish.detail, {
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
  const swell = ripples(renderer, garden.random, compact);
  // La primera sombra y la primera ola se hacen aquí: si no, el paisaje entraría con un tirón.
  fjord.shine(sun.direction);
  swell.update(0);
  const slopes = mountains(uniforms, { compact });
  const mirrored = mountains(uniforms, { compact, mirrored: true });
  mirrored.visible = false;
  const landscape = [
    sky(uniforms, veil.texture),
    slopes,
    town,
    bushes,
    stones,
    lake(uniforms, swell.map, compact, {
      hidden: [...field, birds, bushes, stones, slopes],
      mirrored,
    }),
    birds,
  ];
  scene.add(...landscape, mirrored, ...field);
  const travel = TRAVEL[upright ? "upright" : "landscape"];

  return {
    animated: !still,
    steady: true,
    sway: 0.12,
    pose(progress, aspect) {
      const pose = travel(progress);
      // En una ventana angosta el texto tapa la pradera: la cámara mira más arriba y cabe la cumbre.
      const narrow = clamp((1.5 - aspect) / 0.6, 0, 1);
      const standing =
        easeBetween(progress, 0.25, TAKEOFF) * (1 - easeBetween(progress, 0.45, 0.6));
      if (!upright) pose.target.y += 0.4 * narrow * standing;
      return pose;
    },

    update({ progress: travelled, now }) {
      const progress = Math.min(travelled / TAKEOFF, 1);
      const day = easeBetween(progress, 0.2, 0.58);
      const dawn = easeBetween(progress, 0.28, 0.5);
      const late = easeBetween(progress, 0.64, 0.86);
      // Mientras la cámara mira al suelo, el paisaje no se dibuja.
      for (const piece of landscape) piece.visible = progress > 0.28;
      // Y cuando ya va sobre el agua, la pradera quedó atrás.
      for (const piece of field) piece.visible = travelled < 0.72;
      uniforms.time.value = still ? 2 : now;
      uniforms.progress.value = progress;
      uniforms.day.value = day;
      uniforms.haze.value = lerp(1.3, 0.8, day);
      const { trail, sunrise, evening } = SUN;
      const turn = lerp(lerp(trail.turn, sunrise.turn, dawn), evening.turn, late);
      const height = lerp(lerp(trail.height, sunrise.height, dawn), evening.height, late);
      const flat = Math.sqrt(1 - height * height);
      sun.direction.set(Math.sin(turn) * flat, height, -Math.cos(turn) * flat);
      uniforms.sunlight.value.lerpColors(GOLD, EMBER, late);
      // En el cielo el sol viene de más abajo: empieza bajo el horizonte y de ahí sale el dorado.
      air.update(lerp(lerp(-0.06, 0.12, day), 0.13, late), day);
      if (progress > 0.28) {
        fjord.shine(sun.direction);
        swell.update(uniforms.time.value);
        if (!still) clouds.update(now);
      }
      sun.strength = 0.8 * easeBetween(progress, 0.4, 0.58) * (1 - late);
      STEPS.forEach(({ at }, i) => {
        uniforms.pressed.value[i] = easeBetween(progress, at - 0.03, at + 0.015);
      });

      const trailFocus = lerp(upright ? 3.3 : 2.85, 4, easeBetween(progress, 0.1, 0.4));
      const fieldFocus = upright ? 3.6 : 3.4;
      finish.focus.value = lerp(trailFocus, fieldFocus, easeBetween(progress, 0.55, 0.8));
      finish.aperture.value = lerp(0.9, 0, easeBetween(progress, 0.35, 0.72));
      finish.vignette.value = lerp(0.6, 0.4, late);
      finish.bloom.value = 0.05;
      finish.occlusion.value = 0.4;
      finish.exposure.value = lerp(lerp(1, 0.66, day), 0.88, late);
      finish.filmic.value = 1;
      finish.warmth.value = 0.75 * day;
    },
    dispose() {
      ground.dispose();
      air.dispose();
      fjord.dispose();
      skins.dispose();
      swell.dispose();
      clouds.dispose();
      veil.dispose();
    },
  };
};
