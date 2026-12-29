import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import type { Random } from "@/shared/kernel/random";

import { NOISE_GLSL } from "../../noise.glsl";
import { ATMOSPHERE_GLSL } from "./atmosphere.glsl";
import { fieldMaterial, type FieldUniforms } from "./field";
import { FJORD_GLSL, PLACED_GLSL, SECTOR, sunRays, WATER_LEVEL } from "./fjord";
import { SKIN_GLSL } from "./surfaces";

/** Un arbusto: ramilletes de hojas sueltos sobre una bóveda. */
function bush(random: Random): THREE.BufferGeometry {
  const sprigs = Array.from({ length: 34 }, () => {
    const [turn, lift] = [random() * 6.283, random() ** 0.8];
    const out = Math.sqrt(1 - lift * lift) * (0.55 + random() * 0.45);
    const at = new THREE.Vector3(
      Math.cos(turn) * out,
      lift * (0.75 + random() * 0.35),
      Math.sin(turn) * out,
    );
    const size = 0.34 + random() * 0.26;
    const sprig = new THREE.PlaneGeometry(size, size)
      .rotateX((random() - 0.5) * 2.2)
      .rotateY(random() * 6.283)
      .translate(at.x, at.y, at.z);
    const normals = sprig.getAttribute("normal");
    for (let i = 0; i < normals.count; i++) normals.setXYZ(i, at.x, at.y + 0.15, at.z);
    return sprig;
  });
  return mergeGeometries(sprigs);
}

/** Una piedra partida: caras planas y ninguna curva. */
function boulder(random: Random): THREE.BufferGeometry {
  const stone = new THREE.IcosahedronGeometry(1, 1);
  const position = stone.getAttribute("position");
  const reach = new Map<string, number>();
  const at = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    const corner = at
      .fromBufferAttribute(position, i)
      .toArray()
      .map((v) => v.toFixed(2))
      .join();
    if (!reach.has(corner)) reach.set(corner, 0.68 + random() * 0.5);
    at.multiplyScalar(reach.get(corner) ?? 1);
    position.setXYZ(i, at.x, at.y, at.z);
  }
  stone.computeVertexNormals();
  return stone;
}

/** Abedules enanos y brezo, o piedras sueltas: lo que le da volumen y escala a las laderas. */
export function scatter(
  uniforms: FieldUniforms,
  random: Random,
  { kind, count, compact }: { kind: "bush" | "stone"; count: number; compact: boolean },
): THREE.Mesh {
  const shape = kind === "bush" ? bush(random) : boulder(random);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = shape.index;
  for (const name of ["position", "normal", "uv"])
    geometry.setAttribute(name, shape.getAttribute(name));
  const sites = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const turn = SECTOR.from + random() * (SECTOR.to - SECTOR.from);
    const away = 24 * 6 ** (random() ** 1.25);
    sites.set([Math.sin(turn) * away, -Math.cos(turn) * away, random(), random()], i * 4);
  }
  geometry.setAttribute("site", new THREE.InstancedBufferAttribute(sites, 4));
  geometry.instanceCount = count;
  const mesh = new THREE.Mesh(
    geometry,
    fieldMaterial(
      uniforms,
      {
        vertexShader: /* glsl */ `
        attribute vec4 site;
        varying vec3 vWorld, vNormal_;
        varying vec2 vLeaf;
        varying float vTone, vDeep, vSize;
        ${NOISE_GLSL}
        ${FJORD_GLSL}
        ${PLACED_GLSL}
        void main() {
          vec4 land = textureLod(fjord, fjordUv(site.xy), 1.);
          float slope = dot(land.rg, land.rg), chance = site.w * site.w;
          #if BUSH
            // Se juntan en las hondonadas y al pie de las laderas.
            float together = noise(site.xy * .21 + 7.) * .6 + noise(site.xy * .8) * .4;
            float grows = smoothstep(.43 + .018 * land.b, .56 + .018 * land.b, together);
            grows *= step(.40, land.b) * step(land.b, 12.) * step(slope, .45);
            float size = mix(.09, .30, chance) * grows * mix(1., .6, smoothstep(2., 10., land.b));
            vec3 shape = vec3(1., .75 + .7 * site.z, 1.);
          #else
            // Ruedan hasta la orilla.
            float size = mix(.04, .26, chance * site.w) * step(.03, land.b) * step(land.b, 1.1 + 5. * chance) * step(slope, .5);
            vec3 shape = vec3(1.15, .62, .8);
          #endif
          float turn = site.z * 97.;
          mat2 spin = mat2(cos(turn), -sin(turn), sin(turn), cos(turn));
          vec3 at = position * shape;
          at.xz = spin * at.xz;
          vNormal_ = normal;
          vNormal_.xz = spin * vNormal_.xz;
          vLeaf = uv;
          vTone = fract(site.z * 31.);
          vDeep = length(position);
          vSize = size;
          vWorld = vec3(site.x, ${WATER_LEVEL.toFixed(2)} + land.b, site.y) + at * size;
          gl_Position = placed(vWorld);
        }`,
        fragmentShader: /* glsl */ `
        varying vec3 vWorld, vNormal_;
        varying vec2 vLeaf;
        varying float vTone, vDeep, vSize;
        uniform sampler2D openSky;
        ${ATMOSPHERE_GLSL}
        ${FJORD_GLSL}
        ${SKIN_GLSL}
        ${sunRays(compact ? 6 : 12)}
        void main() {
          vec3 n = normalize(vNormal_), color;
          float open = texture2D(openSky, fjordUv(vWorld.xz)).r;
          #if BUSH
            // Cada ramillete se recorta en hojas.
            vec4 leaf = texture2D(turfSkin, vLeaf * .045 + vTone * 7.);
            float fringe = texture2D(turfSkin, vLeaf * .19 + vTone * 3.).b;
            if (length(vLeaf - .5) > .33 + (fringe - .5) * 1.7 + (leaf.b - .5) * .4) discard;
            color = mix(vec3(.020, .040, .008), vec3(.074, .108, .018), leaf.a * .8 + vTone * .4 - .1);
            color = mix(color, vec3(.105, .075, .030), step(.82, vTone) * .6);
            n = normalize(n + vec3(leaf.r - .5, 0., leaf.g - .5) * 1.6);
            open = mix(.35, 1.05, smoothstep(.45, 1., vDeep)) * mix(open, 1., .5);
          #else
            Skin chip = skinAt(rockSkin, vWorld, mat2x3(dFdx(vWorld), dFdy(vWorld)), sidesOf(n), 1.3);
            color = mix(vec3(.075, .069, .063), vec3(.22, .20, .17), chip.tint) * (.4 + 1.2 * chip.high);
            n = normalize(n + chip.bump * .8);
            open = mix(.3, .8, open);
          #endif
          float light = sunReaches(vWorld + sun * vSize * .8, .10), high = smoothstep(.2, .45, sun.y);
          vec3 lit = sunlight * mix(5.4, 8.2, high) * max(dot(n, sun) * .75 + .25, 0.) * light * day * mix(open, 1., .4);
          lit += skyBase(normalize(n * vec3(.5, .3, .5) + vec3(0., 1., 0.))) * mix(2.2, 2., high) * open * (.6 + .4 * n.y);
          gl_FragColor = vec4(fjordAir(color * lit, vWorld, 0.), 1.);
        }`,
      },
      { side: THREE.DoubleSide, defines: { BUSH: kind === "bush" ? 1 : 0 } },
    ),
  );
  mesh.frustumCulled = false;
  return mesh;
}
