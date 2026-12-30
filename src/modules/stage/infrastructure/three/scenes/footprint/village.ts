import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { lerp } from "@/shared/kernel/interpolation";
import type { Random } from "@/shared/kernel/random";

import { NOISE_GLSL } from "../../noise.glsl";
import { ATMOSPHERE_GLSL } from "./atmosphere.glsl";
import { fieldMaterial, type FieldUniforms } from "./field";
import {
  BRIDGE,
  BRIDGE_PILLARS,
  FJORD_GLSL,
  HAMLETS,
  PLACED_GLSL,
  sunRays,
  WATER_LEVEL,
} from "./fjord";

const colors = (...list: string[]): THREE.Color[] => list.map((color) => new THREE.Color(color));
const RED = new THREE.Color("#6b1a12");
/** Rojo de óxido, blanco y ocre: los colores de las cabañas de pescadores. */
const PAINTS = colors("#8a1c12", "#8a1c12", "#7a1a12", "#d8d4c8", "#cfcabd", "#b98527");
/** Pizarra, zinc y el techo de pasto de las casas viejas. */
const ROOFS = colors("#26282c", "#26282c", "#3a3d40", "#4b2a22", "#3d4a1c");
const CONCRETE = new THREE.Color("#85817a");
const STONE = new THREE.Color("#5d5750");
const TRIM = new THREE.Color("#d9d6cc");

/** De qué está hecha cada cara. */
const PART = { plain: 0, wall: 1, roof: 2 } as const;
interface Finish {
  readonly paint: THREE.Color;
  readonly part: number;
  /** Tamaño de la cara en metros, para que tablas y ventanas no se estiren. */
  readonly size?: (normal: THREE.Vector3) => readonly [width: number, height: number];
  /** Punto del terreno sobre el que se apoya; sin él, la pieza ya está en su sitio. */
  readonly root?: readonly [x: number, z: number];
}

function finished(geometry: THREE.BufferGeometry, finish: Finish): THREE.BufferGeometry {
  const { paint, part, size, root } = finish;
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  flat.computeVertexNormals();
  const { count } = flat.getAttribute("position");
  const [normal, uv] = [flat.getAttribute("normal"), flat.getAttribute("uv")];
  const paints = new Float32Array(count * 3);
  const roots = new Float32Array(count * 4);
  const faces = new Float32Array(count * 4);
  const n = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const [width, height] = size?.(n.fromBufferAttribute(normal, i)) ?? [1, 1];
    paints.set(paint.toArray(), i * 3);
    roots.set([root?.[0] ?? 0, root?.[1] ?? 0, part, root ? 1 : 0], i * 4);
    faces.set([uv.getX(i) * width, uv.getY(i) * height, width, height], i * 4);
  }
  flat.setAttribute("paint", new THREE.BufferAttribute(paints, 3));
  flat.setAttribute("root", new THREE.BufferAttribute(roots, 4));
  flat.setAttribute("face", new THREE.BufferAttribute(faces, 4));
  return flat;
}

interface House {
  readonly long: number;
  readonly deep: number;
  readonly tall: number;
}

/** Una casa de tablas: cimiento de piedra, paredes con hastial, techo con alero y chimenea. */
function house(
  { long, deep, tall }: House,
  { paint, roof, root }: { paint: THREE.Color; roof: THREE.Color; root: readonly [number, number] },
): THREE.BufferGeometry[] {
  const base = 0.06;
  const rise = deep * 0.46;
  const eave = 0.055;
  const slope = Math.atan2(rise, deep / 2);
  const reach = (deep / 2 + eave) / Math.cos(slope);
  const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
  const side = (n: THREE.Vector3) => [Math.abs(n.x) > 0.5 ? deep : long, tall] as const;

  const gables = [1, -1].map((end) => {
    const shape = new THREE.BufferGeometry();
    const [x, y] = [(end * long) / 2, base + tall];
    shape.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        [x, y, end * (deep / 2), x, y, -end * (deep / 2), x, y + rise, 0],
        3,
      ),
    );
    shape.setAttribute(
      "uv",
      new THREE.Float32BufferAttribute([0, 1, 1, 1, 0.5, 1 + rise / tall], 2),
    );
    return finished(shape, { paint, part: PART.wall, size: () => [deep, tall], root });
  });
  const slabs = [1, -1].flatMap((way) => {
    const place = (part: THREE.BufferGeometry) =>
      part
        .translate(0, 0.012, (way * reach) / 2)
        .rotateX(way * slope)
        .translate(0, base + tall + rise, 0);
    return [
      finished(place(box(long + 0.1, 0.024, reach)), {
        paint: roof,
        part: PART.roof,
        size: () => [long + 0.1, reach],
        root,
      }),
      // La tabla blanca que remata el borde del techo.
      ...[1, -1].map((end) =>
        finished(place(box(0.014, 0.05, reach).translate((end * (long + 0.112)) / 2, -0.01, 0)), {
          paint: TRIM,
          part: PART.plain,
          root,
        }),
      ),
    ];
  });
  const chimney = box(0.07, 0.2, 0.07).translate(long * 0.2, base + tall + rise + 0.03, 0.03);
  return [
    finished(box(long - 0.03, 0.7, deep - 0.03).translate(0, base - 0.35, 0), {
      paint: STONE,
      part: PART.plain,
      root,
    }),
    finished(box(long, tall, deep).translate(0, base + tall / 2, 0), {
      paint,
      part: PART.wall,
      size: side,
      root,
    }),
    ...gables,
    ...slabs,
    finished(chimney, { paint: STONE, part: PART.plain, root }),
  ];
}

const pick = <T>(list: readonly T[], random: Random): T =>
  list[Math.floor(random() * list.length)] as T;

/** Una cabaña, a veces con un cuerpo más bajo pegado al costado. */
function cabin(random: Random, root: readonly [number, number]): THREE.BufferGeometry[] {
  const main = {
    long: 0.72 + random() * 0.5,
    deep: 0.46 + random() * 0.12,
    tall: random() < 0.4 ? 0.46 : 0.27,
  };
  // En la otra orilla el sol pega de frente: las blancas se quemarían, así que todas van de rojo.
  const paint = pick(PAINTS, random);
  const finish = { paint: root[0] < -20 ? RED : paint, roof: pick(ROOFS, random), root };
  const parts = house(main, finish);
  if (random() < 0.45) {
    const wing = { long: main.deep * 0.9, deep: 0.34, tall: 0.23 };
    const moved = new THREE.Matrix4()
      .makeRotationY(Math.PI / 2)
      .setPosition(main.long * 0.2, 0, main.deep * 0.75);
    parts.push(...house(wing, finish).map((part) => part.applyMatrix4(moved)));
  }
  const turn = new THREE.Matrix4().makeRotationY(-0.25 + (random() - 0.5) * 0.9);
  return parts.map((part) => part.applyMatrix4(turn));
}

/** El puente que une el pueblo con la otra orilla: un arco largo, con barandas, de roca a roca. */
function bridge(): THREE.BufferGeometry[] {
  const from = new THREE.Vector3(BRIDGE.from[0], 0, BRIDGE.from[1]);
  const to = new THREE.Vector3(BRIDGE.to[0], 0, BRIDGE.to[1]);
  const length = from.distanceTo(to);
  const arch = (k: number): number =>
    lerp(BRIDGE.heights[0], BRIDGE.heights[1], k) + Math.sin(k * Math.PI) * 0.95;
  const curved = (geometry: THREE.BufferGeometry): THREE.BufferGeometry => {
    const position = geometry.getAttribute("position");
    for (let i = 0; i < position.count; i++)
      position.setY(i, position.getY(i) + arch(position.getX(i) / length + 0.5));
    return geometry;
  };
  const beam = (tall: number, deep: number, y: number, z: number) =>
    curved(new THREE.BoxGeometry(length, tall, deep, 72, 1, 1).translate(0, y, z));
  const posts = Array.from({ length: 73 }, (_, i) => (i / 72 - 0.5) * length).flatMap((x) =>
    [-0.15, 0.15].map((z) =>
      curved(new THREE.BoxGeometry(0.012, 0.09, 0.012).translate(x, 0.09, z)),
    ),
  );
  const pillars = BRIDGE_PILLARS.flatMap((k) => [
    new THREE.BoxGeometry(0.15, 4, 0.24).translate((k - 0.5) * length, arch(k) - 2, 0),
    new THREE.BoxGeometry(0.4, 0.7, 0.5).translate((k - 0.5) * length, -0.22, 0),
  ]);
  // Los estribos: donde el puente deja de volar y se apoya en la roca.
  const landings = [0, 1].map((k) =>
    new THREE.BoxGeometry(1.1, 1.6, 0.4).translate((k - 0.5) * length, arch(k) - 0.8, 0),
  );
  const place = new THREE.Matrix4()
    .makeRotationY(-Math.atan2(to.z - from.z, to.x - from.x))
    .setPosition(from.clone().lerp(to, 0.5));
  return [
    beam(0.05, 0.34, 0.02, 0),
    beam(0.09, 0.18, -0.05, 0),
    beam(0.014, 0.016, 0.135, -0.15),
    beam(0.014, 0.016, 0.135, 0.15),
    ...posts,
    ...pillars,
    ...landings,
  ].map((part) => finished(part.applyMatrix4(place), { paint: CONCRETE, part: PART.plain }));
}

/** Reparte las casas sin que se pisen. */
function streets(random: Random): (readonly [number, number])[] {
  const roots: (readonly [number, number])[] = [];
  for (const { x, z, spread, cabins } of HAMLETS) {
    for (let placed = 0, tries = 0; placed < cabins && tries < 400; tries++) {
      const angle = random() * 6.283;
      const away = Math.sqrt(random()) * spread;
      const root = [x + Math.cos(angle) * away, z + Math.sin(angle) * away * 0.7] as const;
      if (roots.some((other) => Math.hypot(root[0] - other[0], root[1] - other[1]) < 1.15))
        continue;
      roots.push(root);
      placed++;
    }
  }
  return roots;
}

const TIP = [-8.8, -56.6] as const;
/** La otra orilla también tiene casas, pero ninguna en la salida del puente. */
const onBridge = ([x, z]: readonly [number, number]): boolean =>
  Math.hypot(x - BRIDGE.from[0], z - BRIDGE.from[1]) < 1.3;

/** El pueblo de pescadores, con las ventanas encendidas hasta que aclara. */
export function village(uniforms: FieldUniforms, random: Random, compact: boolean): THREE.Mesh {
  const cabins = streets(random).flatMap((root) => {
    const parts = cabin(random, root);
    // La punta por donde entra el puente cae al agua: ahí una casa quedaría en zancos.
    return Math.hypot(root[0] - TIP[0], root[1] - TIP[1]) < 3.6 || onBridge(root) ? [] : parts;
  });
  const mesh = new THREE.Mesh(
    mergeGeometries([...cabins, ...bridge()]),
    fieldMaterial(uniforms, {
      vertexShader: /* glsl */ `
        attribute vec3 paint;
        attribute vec4 root, face;
        varying vec3 vWorld, vNormal_, vPaint;
        varying vec4 vFace;
        varying float vPart;
        ${FJORD_GLSL}
        ${PLACED_GLSL}
        void main() {
          vec4 land = textureLod(fjord, fjordUv(root.xy), 3.);
          // Las que caerían al agua o en una pendiente no se dibujan.
          float stands = root.w < .5 ? 1. : step(.45, land.b) * step(land.b, 3.6) * step(dot(land.rg, land.rg), .13);
          vWorld = (position + vec3(root.x, land.b, root.y) * root.w) * stands;
          vWorld.y += ${WATER_LEVEL.toFixed(2)} - (1. - stands) * 9.;
          vNormal_ = normal;
          vPaint = paint;
          vFace = face;
          vPart = root.z;
          #ifdef STAMP
            // El mapa de sombras solo sabe de alturas: ahí el puente sería un muro macizo.
            vWorld.y -= 99. * (1. - root.w);
          #endif
          gl_Position = placed(vWorld);
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vWorld, vNormal_, vPaint;
        varying vec4 vFace;
        varying float vPart;
        uniform sampler2D openSky;
        ${NOISE_GLSL}
        ${ATMOSPHERE_GLSL}
        ${FJORD_GLSL}
        ${sunRays(compact ? 8 : 18)}
        // Rectángulo con el borde suavizado al tamaño del píxel.
        float pane(vec2 at, vec2 half_) {
          vec2 soft = fwidth(at) * .75 + 1e-4, inside = smoothstep(half_ + soft, half_ - soft, abs(at));
          return inside.x * inside.y;
        }
        void main() {
          vec3 n = normalize(vNormal_), color = vPaint, view = normalize(vWorld - cameraPosition);
          vec2 at = vFace.xy, size = vFace.zw;
          float worn = noise(vWorld.xz * 9. + vWorld.y * 23.), open = 1., glass = 0.;
          color *= .78 + .36 * worn;
          float grain = 1. - smoothstep(.2, .7, fwidth(at.x) * 34.);
          if (vPart > .5 && vPart < 1.5) {
            // Tablas verticales y esquineros blancos.
            color *= 1. - .42 * grain * smoothstep(.36, .48, abs(fract(at.x * 34.) - .5));
            float corner = min(at.x, size.x - at.x);
            color = mix(color, vec3(.70, .68, .62), smoothstep(.020, .014, corner) * step(at.y, size.y));
            // Ventanas de marco blanco, en uno o dos pisos, y una puerta.
            float columns = max(floor(size.x / .21), 1.), floors = size.y > .4 ? 2. : 1.;
            vec2 cell = vec2(size.x / columns, size.y / floors), id = floor(at / cell);
            vec2 spot = (fract(at / cell) - vec2(.5, .54)) * cell;
            float door = step(abs(id.x - floor(columns * .5)), .1) * step(id.y, .5) * step(.55, size.x) * step(hash21(floor(size * 90.)), .7);
            vec2 half_ = mix(vec2(.036, .050), vec2(.036, .082), door);
            spot.y += door * .028;
            float inWall = step(at.y, size.y);
            color = mix(color, vec3(.74, .72, .66), pane(spot, half_ + .014) * inWall);
            glass = pane(spot, half_) * inWall * (1. - door);
            color = mix(color, vec3(.10, .13, .12), pane(spot, half_) * door * inWall);
            float bars = max(1. - pane(spot, vec2(.004, 1.)), 0.) * max(1. - pane(spot, vec2(1., .004)), 0.);
            glass *= bars;
            // El alero y el suelo le quitan luz a la pared.
            open = mix(.45, 1., smoothstep(0., .10, at.y)) * mix(1., .55, smoothstep(size.y - .09, size.y, at.y) * inWall);
          } else if (vPart > 1.5) {
            float sod = step(vPaint.b * 2.4, vPaint.g);
            float rows = smoothstep(.34, .5, abs(fract(at.y * 24.) - .5)) * (1. - smoothstep(.2, .7, fwidth(at.y) * 24.));
            color *= mix(1. - .45 * rows, .5 + 1.1 * noise(at * 60.), sod);
          }
          if (vPart < .5) {
            // Concreto: poros, manchas que escurren y las juntas que dejó la formaleta.
            vec2 on = abs(n.y) > .6 ? mat2(.911, -.413, .413, .911) * vWorld.xz : vec2(dot(vWorld.xz, vec2(-n.z, n.x)), vWorld.y);
            float near_ = 1. - smoothstep(.004, .03, fwidth(on.x) + fwidth(on.y));
            float stain = noise(on * vec2(9., 1.3)) * .6 + noise(on * vec2(31., 4.)) * .4, pore = noise(on * 64.) * .6 + noise(on * 140.) * .4;
            vec2 seam = smoothstep(.006, .002, abs(fract(on / vec2(.46, .23)) - .5) * vec2(.46, .23));
            color *= (.62 + .62 * stain) * mix(1., .72 + .56 * pore, near_) * (1. - .45 * max(seam.x, seam.y) * near_);
            // La pata queda oscura y verdosa hasta donde sube la marea.
            color *= mix(vec3(.24, .25, .18), vec3(1.), smoothstep(.05, .55, vWorld.y - (${WATER_LEVEL.toFixed(2)}) + worn * .12));
          }
          open *= texture2D(openSky, fjordUv(vWorld.xz)).r * .4 + .6;

          float light = sunReaches(vWorld + n * .03, .10), high = smoothstep(.2, .45, sun.y);
          vec3 lit = sunlight * mix(3.2, 7.4, high) * max(dot(n, sun), 0.) * light * day;
          // Lo que mira hacia abajo no ve el cielo sino el agua, que devuelve poca luz.
          vec3 toSky = normalize(n + vec3(0., .7, 0.));
          open *= mix(1., .30, smoothstep(0., -.8, n.y));
          lit += skyBase(vec3(toSky.x, abs(toSky.y), toSky.z)) * mix(vec3(2.5, 1.75, 1.15), vec3(1.9, 1.7, 1.5), high) * open;
          lit += sunlight * .22 * day * open;
          color *= lit;
          // El vidrio refleja el cielo de día y deja ver la lámpara de noche.
          vec3 lamp = vec3(1., .56, .20) * mix(3.6, 0., smoothstep(.16, .36, sun.y));
          vec3 mirror = skyBase(normalize(reflect(view, n) + vec3(0., .12, 0.))) * mix(.25, 1.1, pow(1. - abs(dot(view, n)), 3.));
          color = mix(color, mirror + lamp, glass);
          gl_FragColor = vec4(fjordAir(color, vWorld, 0.), 1.);
        }`,
    }),
  );
  mesh.frustumCulled = false;
  return mesh;
}
