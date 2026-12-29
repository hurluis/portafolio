import * as THREE from "three";

import type { Random } from "@/shared/kernel/random";

import { NOISE_GLSL } from "../../noise.glsl";
import { ATMOSPHERE_GLSL, WIND_GLSL } from "./atmosphere.glsl";
import { fieldMaterial, type FieldUniforms } from "./field";
import { GROUND_GLSL } from "./ground";
import { valueNoise } from "./horizon";
import { shoreAt } from "./lake";
import { stepAt, type Footprints, type Step } from "./trail";

type Vec4 = readonly [number, number, number, number];
type Point = readonly [x: number, y: number, z: number];

/** Dónde crece una planta (x, z, giro, tamaño) y cómo (nacimiento y tres datos al azar). */
interface Sprout {
  readonly site: Vec4;
  readonly traits: Vec4;
}

export interface Garden {
  readonly uniforms: FieldUniforms;
  readonly prints: Footprints;
  readonly random: Random;
  readonly compact: boolean;
  readonly upright: boolean;
}

/** Avance en que nace la primera mata por fuera de las huellas. */
const FIELD_BIRTH = 0.47;
/** El campo se cubre desde las huellas hacia afuera. */
const bloomTime = (x: number, z: number, chance: number): number =>
  FIELD_BIRTH + Math.hypot(x, (z + 2.5) * 0.7) * 0.0085 + chance * 0.07;

/** Un punto al azar dentro de una pisada. */
function insideStep(
  step: Step,
  { prints, random }: Garden,
  [width, length]: readonly [number, number],
): readonly [number, number] {
  let point: readonly [number, number] = [step.x, step.z];
  for (let attempt = 0; attempt < 60; attempt++) {
    point = [step.x + (random() - 0.5) * width, step.z - 0.05 + (random() - 0.5) * length];
    if (prints.contains(...point)) break;
  }
  return point;
}

function plantMesh(
  geometry: THREE.InstancedBufferGeometry,
  count: number,
  sprout: (index: number) => Sprout,
  material: THREE.Material,
): THREE.Mesh {
  const sites = new Float32Array(count * 4);
  const traits = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const plant = sprout(i);
    sites.set(plant.site, i * 4);
    traits.set(plant.traits, i * 4);
  }
  geometry.setAttribute("site", new THREE.InstancedBufferAttribute(sites, 4));
  geometry.setAttribute("traits", new THREE.InstancedBufferAttribute(traits, 4));
  geometry.instanceCount = count;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  return mesh;
}

const GRASS_VERTEX = /* glsl */ `
  attribute vec4 site, traits;
  uniform float time;
  varying float vHeight, vInFoot, vSeed, vGrown;
  varying vec3 vWorld, vNormal_;
  ${GROUND_GLSL}
  ${NOISE_GLSL}
  ${WIND_GLSL}
  void main() {
    float grown = smoothstep(traits.x, traits.x + .09, progress);
    vGrown = grown;
    grown *= 1. + .16 * sin(grown * 3.1416);
    vHeight = position.y;
    vInFoot = traits.z;
    vSeed = traits.y;
    vec2 root = site.xy;
    float distance_ = distance(cameraPosition.xz, root), size = site.w * grown;
    float width = (.005 + site.w * .0135 + vInFoot * .0018) * (1. - pow(vHeight, 2.2) * .96);
    width *= step(.001, grown) * (1. + distance_ * .075);

    vec2 side = vec2(cos(site.z), sin(site.z)), facing = vec2(-side.y, side.x);
    float curl = (.16 + traits.w * .62) * (1. - vInFoot * .4);
    vec2 bend = facing * curl + wind(root, traits.y) * (1.1 - vInFoot * .75);
    bend *= vHeight * vHeight;

    float soilHeight = groundHeight(root, textureLod(ground, groundUv(root), 2.));
    vWorld = vec3(root.x, soilHeight - .012, root.y);
    vWorld.xz += side * position.x * width + bend * size;
    vWorld.y += size * vHeight * (1. - .42 * min(dot(bend, bend), 1.4));
    vec3 along = normalize(vec3(bend.x * 2., 1., bend.y * 2.)), across = vec3(side.x, 0., side.y);
    vNormal_ = normalize(cross(across, along) + across * position.x * 1.1);
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
  }`;

const GRASS_FRAGMENT = /* glsl */ `
  varying float vHeight, vInFoot, vSeed, vGrown;
  varying vec3 vWorld, vNormal_;
  uniform float time;
  ${NOISE_GLSL}
  ${ATMOSPHERE_GLSL}
  void main() {
    float up = clamp(vHeight, 0., 1.), clump = fbm(vWorld.xz * .75);
    float dry = step(.955, vSeed) * (1. - vInFoot);
    vec3 view = normalize(cameraPosition - vWorld), n = normalize(vNormal_);
    if (dot(n, view) < 0.) n = -n;

    vec3 color = mix(vec3(.040, .098, .010), vec3(.112, .205, .020),
      smoothstep(.25, .75, clump + (vSeed - .5) * .5));
    color = mix(color, vec3(.080, .155, .020), vInFoot * .8);
    color = mix(color * .5, color * 1.25 + vec3(.018, .016, 0.), pow(up, .7));
    color = mix(color, vec3(.27, .205, .095) * (.5 + .6 * up), dry);

    float open = mix(mix(.6, .10, vGrown), 1., pow(up, mix(1.15, .6, vInFoot)));
    float sunny = smoothstep(.18 * vGrown, .95, up + (vSeed - .5) * .45 + vInFoot * .15);
    float cloud = .55 + .6 * smoothstep(.28, .66, noise(vWorld.xz * .14 + time * .045));
    float facing = max(dot(n, sun) * .7 + .3, 0.);
    float behind = pow(max(dot(-view, sun), 0.), 3.);
    vec3 light = sunlight * mix(mix(2.6, 5., day), 10.5, smoothstep(.2, .45, sun.y)) * cloud * sunny;
    vec3 ambient = mix(vec3(.34, .40, .46), vec3(.32, .38, .44), day) * open * (.6 + .4 * n.y);
    vec3 lit = color * (light * facing * .8 + ambient);
    // Luz que atraviesa la hoja.
    lit += color * vec3(1.35, 1.2, .38) * light * (.16 + 1.15 * behind * (1. - vInFoot * .55)) * up;
    float spark = pow(max(dot(n, normalize(view + sun)), 0.), 34.);
    lit += sunlight * spark * .35 * sunny * day * open;
    gl_FragColor = vec4(throughAir(lit, vWorld), 1.);
  }`;

/** Lo que caería en el agua crece en la orilla. */
const onLand = (x: number, z: number, chance: number): number =>
  z > shoreAt(x) ? z : shoreAt(x) + chance * 2.5;

const BLADES_PER_CLUMP = 14;

/** Pasto por matas: cada hoja sabe cuándo nace, a qué mata pertenece y si ya se secó. */
export function grass(garden: Garden): THREE.Mesh {
  const { uniforms, prints, random, compact, upright } = garden;
  const inFoot = compact ? 26_000 : 34_000;
  const outside = compact ? 70_000 : 210_000;
  const blade = new THREE.PlaneGeometry(1, 1, 1, compact ? 3 : 5).translate(0, 0.5, 0);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = blade.index;
  geometry.setAttribute("position", blade.getAttribute("position"));

  const traits = (birth: number, foot: 0 | 1): Vec4 => [
    birth,
    random(),
    foot,
    0.5 + random() * 0.9,
  ];
  function footBlade(index: number): Sprout {
    const step = stepAt(index);
    const [x, z] = insideStep(step, garden, [0.9, 1.6]);
    const birth = step.at + 0.02 + random() * 0.07;
    // Corto, para que se distingan los dedos.
    const size = 0.035 + random() * random() * 0.075;
    return { site: [x, z, random() * 6.283, size], traits: traits(birth, 1) };
  }

  let clump = { x: 0, z: 0, size: 0 };
  function newClump() {
    const depth = random() ** 1.7;
    const reach = 4.4 - depth * 21;
    const x = (random() - 0.5) * (upright ? 5 + depth * 16 : 13 + depth * 34);
    const z = onLand(x, reach, random());
    const patch = 0.55 + valueNoise(x * 0.55 + 9, z * 0.55) * 0.95;
    return { x, z, size: patch * (0.85 + random() * 0.3) + depth * 0.25 };
  }
  function fieldBlade(index: number): Sprout {
    if (index % BLADES_PER_CLUMP === 0) clump = newClump();
    const angle = random() * 6.283;
    const distance = Math.sqrt(random()) * (0.1 + clump.size * 0.12);
    const x = clump.x + Math.cos(angle) * distance;
    const z = clump.z + Math.sin(angle) * distance;
    const birth = bloomTime(x, z, random());
    const size = (0.16 + random() * random() * 0.32) * clump.size;
    const trampled = prints.contains(x, z) ? 0.3 : 1;
    return { site: [x, z, random() * 6.283, size * trampled], traits: traits(birth, 0) };
  }

  const mesh = plantMesh(
    geometry,
    inFoot + outside,
    (i) => (i < inFoot ? footBlade(i) : fieldBlade(i)),
    fieldMaterial(
      uniforms,
      { vertexShader: GRASS_VERTEX, fragmentShader: GRASS_FRAGMENT },
      { side: THREE.DoubleSide },
    ),
  );
  // Antes de que nazca el campo solo hay pasto en las huellas: lo demás ni se calcula.
  mesh.onBeforeRender = () => {
    geometry.instanceCount = uniforms.progress.value < FIELD_BIRTH ? inFoot : inFoot + outside;
  };
  return mesh;
}

/** Malla de una planta. `extra` guarda qué parte es (tallo, pétalo, centro) y qué tan afuera está. */
class PlantShape {
  private readonly positions: number[] = [];
  private readonly extras: number[] = [];
  private readonly indices: number[] = [];

  add(points: readonly (readonly [at: Point, part: number, along: number])[], faces: number[]) {
    const first = this.positions.length / 3;
    for (const [at, part, along] of points) {
      this.positions.push(...at);
      this.extras.push(part, along);
    }
    this.indices.push(...faces.map((index) => first + index));
  }

  stem(height: number, segments: number, width: number): void {
    const points: [Point, number, number][] = [];
    const faces: number[] = [];
    for (let i = 0; i <= segments; i++) {
      const half = width * (1 - 0.6 * (i / (segments + 1)));
      const along = i / segments;
      points.push([[-half, along * height, 0], 0, along], [[half, along * height, 0], 0, along]);
      const k = i * 2;
      if (i) faces.push(k - 2, k - 1, k, k - 1, k + 1, k);
    }
    this.add(points, faces);
  }

  build(): THREE.InstancedBufferGeometry {
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute("extra", new THREE.Float32BufferAttribute(this.extras, 2));
    geometry.setIndex(this.indices);
    return geometry;
  }
}

function spikeShape(): THREE.InstancedBufferGeometry {
  const shape = new PlantShape();
  shape.stem(0.86, 5, 0.0042);
  const grains = 30;
  for (let k = 0; k < grains; k++) {
    const y = 0.7 + (k / grains) * 0.3;
    const [dx, dz] = [Math.cos(k * 2.4), Math.sin(k * 2.4)];
    const size = 0.026 * Math.sin(Math.PI * (0.12 + (k / grains) * 0.86)) + 0.012;
    const middle = size * 0.4;
    const half = 0.0032;
    shape.add(
      [
        [[0, y, 0], 1, 0],
        [[dx * middle - dz * half, y + size * 0.8, dz * middle + dx * half], 1, 0.5],
        [[dx * middle + dz * half, y + size * 0.8, dz * middle - dx * half], 1, 0.5],
        [[dx * size, y + size * 1.9, dz * size], 1, 1],
      ],
      [0, 1, 2, 1, 3, 2],
    );
  }
  return shape.build();
}

function flowerShape(): THREE.InstancedBufferGeometry {
  const shape = new PlantShape();
  shape.stem(0.97, 4, 0.006);
  const around = (angle: number, radius: number, y: number): Point => [
    Math.cos(angle) * radius,
    y,
    Math.sin(angle) * radius,
  ];
  const petals = 13;
  for (let k = 0; k < petals; k++) {
    const angle = (k / petals) * 6.283;
    const spread = 0.2;
    shape.add(
      [
        [around(angle, 0.022, 0.975), 1, 0.022 / 0.115],
        [around(angle - spread, 0.085, 0.995), 1, 0.085 / 0.115],
        [around(angle, 0.115, 0.982), 1, 1],
        [around(angle + spread, 0.085, 0.995), 1, 0.085 / 0.115],
      ],
      [0, 2, 1, 0, 3, 2],
    );
  }
  const rim = Array.from({ length: 10 }, (_, k) => k);
  shape.add(
    [
      [[0, 1.012, 0], 2, 0],
      ...rim.map((k) => [around((k / 10) * 6.283, 0.034, 0.985), 2, 1] as const),
    ],
    rim.flatMap((k) => [0, 1 + ((k + 1) % 10), 1 + k]),
  );
  return shape.build();
}

const TURN_GLSL = /* glsl */ `
  mat2 turn(float angle) {
    return mat2(cos(angle), -sin(angle), sin(angle), cos(angle));
  }
  vec3 rooted(vec3 at, vec2 root) {
    float soilHeight = groundHeight(root, textureLod(ground, groundUv(root), 2.));
    return at + vec3(root.x, soilHeight, root.y);
  }`;

/** Espigas de pasto y adelfillas rosadas, la flor silvestre del verano nórdico. */
export function spikes({ uniforms, random, compact }: Garden): THREE.Mesh {
  const material = fieldMaterial(
    uniforms,
    {
      vertexShader: /* glsl */ `
        attribute vec4 site, traits;
        attribute vec2 extra;
        uniform float time;
        varying float vGrain, vHeight, vSeed;
        varying vec3 vWorld;
        ${GROUND_GLSL}
        ${NOISE_GLSL}
        ${WIND_GLSL}
        ${TURN_GLSL}
        void main() {
          float size = site.w * smoothstep(traits.x, traits.x + .12, progress);
          vGrain = extra.x;
          vHeight = position.y;
          vSeed = traits.y;
          vec3 at = position;
          at.xz *= 1. + extra.x * step(.45, vSeed) * 1.7;
          at.xz = turn(site.z) * at.xz;
          at *= size;
          vec2 lean = vec2(cos(site.z * 3.), sin(site.z * 3.)) * .16;
          vec2 bend = (wind(site.xy, traits.y) * 1.25 + lean) * vHeight * vHeight;
          at.xz += bend * size;
          at.y -= dot(bend, bend) * .4 * site.w;
          vWorld = rooted(at, site.xy);
          gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
        }`,
      fragmentShader: /* glsl */ `
        varying float vGrain, vHeight, vSeed;
        varying vec3 vWorld;
        ${ATMOSPHERE_GLSL}
        void main() {
          vec3 view = normalize(cameraPosition - vWorld);
          float behind = pow(max(dot(-view, sun), 0.), 4.);
          vec3 stem = mix(vec3(.10, .13, .03), vec3(.20, .17, .07), vHeight);
          vec3 grain = vSeed < .45 ? vec3(.26, .20, .10)
            : mix(vec3(.46, .055, .30), vec3(.62, .16, .46), smoothstep(.70, .86, vHeight));
          vec3 color = mix(stem, grain, vGrain);
          color *= sunlight * mix(.7, 2., day) * (.4 + 1.25 * behind * mix(.4, 1., vGrain) + 1.1 * smoothstep(.2, .45, sun.y))
            + vec3(.26, .32, .40) * mix(.25, .8, vHeight);
          gl_FragColor = vec4(throughAir(color, vWorld), 1.);
        }`,
    },
    { side: THREE.DoubleSide },
  );
  return plantMesh(
    spikeShape(),
    compact ? 260 : 800,
    () => {
      const [side, z] = openField(random, 1.3, 7);
      // Por aquí pasa la cámara: una espiga pegada al lente taparía todo.
      const x = z > -1.6 && side > -0.6 && side < 1.6 ? side + 2.4 : side;
      const patch = 0.7 + valueNoise(x * 0.4, z * 0.4 + 5) * 0.7;
      const size = (0.42 + random() * 0.34) * patch;
      const birth = bloomTime(x, z, random()) + 0.05;
      return {
        site: [x, z, random() * 6.283, size],
        traits: [birth, random(), random(), random()],
      };
    },
    material,
  );
}

const openField = (random: Random, density: number, width: number): readonly [number, number] => {
  const depth = random() ** density;
  const x = (random() - 0.5) * (width + depth * 24);
  return [x, onLand(x, 0.9 - depth * 14, random())];
};

export function flowers(garden: Garden): THREE.Mesh {
  const { uniforms, random, compact } = garden;
  const count = compact ? 420 : 1300;
  const inFoot = count * 0.08;
  const material = fieldMaterial(
    uniforms,
    {
      vertexShader: /* glsl */ `
        attribute vec4 site, traits;
        attribute vec2 extra;
        uniform float time;
        varying vec2 vPart;
        varying float vHeight, vKind;
        varying vec3 vWorld;
        ${GROUND_GLSL}
        ${NOISE_GLSL}
        ${WIND_GLSL}
        ${TURN_GLSL}
        void main() {
          float size = site.w * smoothstep(traits.x, traits.x + .1, progress);
          // Unas son margaritas y otras botones de oro.
          vKind = step(.5, fract(site.x * 3.7 + site.y * 5.3));
          vPart = extra;
          vHeight = position.y;
          float head = extra.x > .5 ? 1. : 0.;
          vec3 at = position;
          at.xz *= .75 + traits.z * .5;
          at.y += head * (at.x * (traits.y - .5) + at.z * (traits.z + .2)) * .9;
          at.xz = turn(site.z) * at.xz;
          at *= size;
          vec2 lean = (traits.zw - .5) * .3;
          at.xz += (wind(site.xy, traits.y) * .8 + lean) * vHeight * vHeight * size;
          vWorld = rooted(at, site.xy);
          gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vPart;
        varying float vHeight, vKind;
        varying vec3 vWorld;
        ${ATMOSPHERE_GLSL}
        void main() {
          vec3 view = normalize(cameraPosition - vWorld);
          vec3 stem = vec3(.08, .12, .03) * (.4 + vHeight);
          vec3 petal = mix(vec3(.80, .78, .72), vec3(.86, .52, .015), vKind) * (.45 + .55 * vPart.y);
          vec3 center = mix(vec3(.75, .42, .04), vec3(.38, .18, .02), vPart.y);
          vec3 color = vPart.x < .5 ? stem : vPart.x < 1.5 ? petal : center;
          float behind = pow(max(dot(-view, sun), 0.), 3.);
          color *= sunlight * mix(.35, 1.1, day) * (.5 + .8 * behind + 2.2 * smoothstep(.2, .45, sun.y))
            + vec3(.30, .36, .44) * .6;
          gl_FragColor = vec4(throughAir(color, vWorld), 1.);
        }`,
    },
    { side: THREE.DoubleSide },
  );
  return plantMesh(
    flowerShape(),
    count,
    (i) => {
      if (i < inFoot) {
        const step = stepAt(i);
        const [x, z] = insideStep(step, garden, [0.8, 1.5]);
        return {
          site: [x, z, random() * 6.283, 0.14 + random() * 0.1],
          traits: [step.at + 0.06 + random() * 0.06, random(), random(), 0.5],
        };
      }
      const [x, z] = openField(random, 1.2, 6);
      return {
        site: [x, z, random() * 6.283, 0.24 + random() * 0.2],
        traits: [bloomTime(x, z, random()) + 0.08, random(), random(), random()],
      };
    },
    material,
  );
}

/** Polen: miles de motas que el viento arremolina y que se encienden contra el sol. */
export function pollen({ uniforms, random, compact }: Garden): THREE.Points {
  const count = compact ? 260 : 1100;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++)
    positions.set(
      [(random() - 0.5) * 16, random() * random() * 3 + 0.08, 3 - random() * 17],
      i * 3,
    );
  const points = new THREE.Points(
    new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(positions, 3)),
    fieldMaterial(
      uniforms,
      {
        vertexShader: /* glsl */ `
          uniform float time;
          varying float vAlpha;
          varying vec3 vWorld;
          void main() {
            float seed = fract(position.x * 7.13 + position.z * 3.71);
            vec3 q = position * 1.3 + time * vec3(.10, .06, .08);
            vec3 at = position + vec3(sin(q.z) + cos(q.y), sin(q.x) + cos(q.z), sin(q.y) + cos(q.x)) * vec3(.32, .13, .32);
            at.x = mod(at.x + time * (.08 + seed * .16) + 8., 16.) - 8.;
            at.y += sin(time * (.4 + seed) + seed * 40.) * .06;
            vWorld = at;
            vec4 view = viewMatrix * vec4(at, 1.);
            vAlpha = smoothstep(.4, 2., -view.z) * smoothstep(16., 4., -view.z) * (.25 + seed);
            vAlpha *= .5 + .5 * sin(time * (.7 + seed * 2.) + seed * 60.);
            gl_PointSize = clamp((6. + 16. * seed * seed) / -view.z, 1.5, 14.);
            gl_Position = projectionMatrix * view;
          }`,
        fragmentShader: /* glsl */ `
          varying float vAlpha;
          varying vec3 vWorld;
          uniform float progress;
          ${ATMOSPHERE_GLSL}
          void main() {
            float speck = smoothstep(.5, .05, length(gl_PointCoord - .5));
            float behind = pow(max(dot(normalize(vWorld - cameraPosition), sun), 0.), 5.);
            float light = (.1 + 1.8 * behind) * day * smoothstep(.1, .5, progress);
            gl_FragColor = vec4(sunlight * speck * vAlpha * light, 1.);
          }`,
      },
      { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending },
    ),
  );
  points.frustumCulled = false;
  return points;
}
