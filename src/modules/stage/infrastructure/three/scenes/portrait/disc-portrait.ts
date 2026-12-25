import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import type { Random } from "@/shared/kernel/random";

/** Tablero donde se forma la foto, en unidades de la escena. La foto es 4:5. */
export const BOARD = { width: 8, height: 10 } as const;
/** Entre las cejas y la boca: desde aquí se arma el retrato. */
const FACE = { x: 0.03, y: 0.4 } as const;
const TOUCHES = 12;

const VERTEX = /* glsl */ `
  attribute vec2 cell;
  attribute vec4 seed;
  uniform sampler2D photo, relief;
  uniform vec2 board, face;
  uniform vec4 touches[${TOUCHES}];
  uniform float time, reveal, merge, leave, cellSize, blockLod;
  varying vec2 vCell, vAt;
  varying vec3 vNormal_, vWorld;
  varying float vSide, vMerged, vSpin, vPerson;

  const float HALF_TURN = 3.14159265;
  // Los discos giran sobre su diagonal, igual que en un tablero de verdad.
  vec3 flip(vec3 v, float angle) {
    vec3 axis = vec3(.70710678, .70710678, 0.);
    float c = cos(angle), s = sin(angle);
    return v * c + cross(axis, v) * s + axis * dot(axis, v) * (1. - c);
  }
  float easeOut(float x) { return 1. - pow(1. - x, 4.); }
  float easeInOut(float x) { return x * x * (3. - 2. * x); }

  void main() {
    vec2 home = (cell - .5) * board;
    float fromFace = distance(home * vec2(1.15, 1.), face);
    float person = textureLod(relief, cell, 0.).r;
    float tone = sqrt(textureLod(photo, cell, blockLod).g);

    // Llegada: vienen de adelante, girando, y se acomodan del rostro hacia afuera.
    float arrival = clamp((reveal - fromFace * .17 - seed.x * .4) / 1.7, 0., 1.);
    float settled = easeOut(arrival);
    float away = 1. - settled;
    float spin = away * HALF_TURN * (3. + 2. * floor(seed.y * 2.));

    // Donde la persona toca, cada disco da una vuelta completa.
    float turning = 0.;
    for (int i = 0; i < ${TOUCHES}; i++) {
      float reach = distance(home, touches[i].xy);
      if (reach > touches[i].w * (.7 + .5 * seed.z)) continue;
      float turn = clamp((time - touches[i].z - reach * .25) / .8, 0., 1.);
      spin += HALF_TURN * 2. * easeInOut(turn);
      turning = max(turning, sin(turn * HALF_TURN));
    }

    // Al crecer, los puntos se juntan y aparece la foto completa.
    float merged = easeInOut(clamp(merge * 1.7 - fromFace * .1 - seed.x * .12, 0., 1.));
    // Al final la foto vuelve a ser puntos, y los puntos se sueltan de abajo hacia arriba.
    merged *= 1. - smoothstep(0., .4, leave * 1.5 - cell.y * .2);
    float loose = clamp(leave * 2.2 - .35 - cell.y * .5 - seed.w * .35, 0., 1.);
    loose *= loose;
    spin += loose * HALF_TURN * (2. + 5. * seed.y);

    // Trama de puntos: el tamaño cuenta la luz. El fondo se apaga hacia los bordes del tablero.
    vec2 toEdge = board * .5 - abs(home);
    float edge = smoothstep(0., 2.2, min(toEdge.x, toEdge.y));
    float dot_ = mix(.20, .98, smoothstep(.10, .80, tone)) * mix(.42 * edge, 1., smoothstep(.1, .5, person));
    float size = cellSize * mix(dot_, 1.52, merged);
    size *= 1. - .36 * merged * turning;
    size *= smoothstep(0., .12, arrival) * (1. - loose * .75);

    vec3 at = flip(vec3(position.xy * size, position.z * cellSize), spin);
    vec3 place = vec3(home, person * .85 + seed.z * .004);
    place += away * vec3((seed.xy - .5) * vec2(9., 7.), 5. + seed.w * 13.);
    place += loose * vec3((seed.x - .5) * 7. + 2., 3. + seed.y * 5., 3. + seed.w * 12.);

    vCell = cell;
    vAt = cell + position.xy * size / board;
    vNormal_ = flip(normal, spin);
    vSide = normal.z;
    vMerged = merged;
    vPerson = person;
    vSpin = abs(sin(spin));
    vWorld = place + at;
    gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
  }`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D photo;
  uniform float blockLod;
  varying vec2 vCell, vAt;
  varying vec3 vNormal_, vWorld;
  varying float vSide, vMerged, vSpin, vPerson;

  // El revelado neutro oscurece las sombras. Se compensa para que la foto salga con sus tonos.
  vec3 beforeDevelop(vec3 color) {
    float low = min(color.r, min(color.g, color.b));
    float lifted = low < .04 ? sqrt(low / 6.25) : low + .04;
    return color + (lifted - low);
  }

  void main() {
    vec3 block = textureLod(photo, vCell, blockLod).rgb;
    vec3 bone = vec3(.90, .87, .80) * (.055 * vPerson + .95 * pow(block.g, .68));
    vec3 front = mix(bone, texture2D(photo, vAt).rgb, smoothstep(0., .55, vMerged));
    vec3 color = vSide > .5 ? front : vSide < -.5 ? vec3(.012) : front * mix(.45, 1., vMerged);

    vec3 n = normalize(vNormal_), light = normalize(vec3(-.45, .5, .9));
    vec3 view = normalize(cameraPosition - vWorld);
    float lit = .12 + .88 * max(dot(n, light), 0.) / light.z;
    float glint = pow(max(dot(n, normalize(light + view)), 0.), 36.) * vSpin;
    color = color * mix(1., lit, max(vSpin, 1. - vMerged)) + vec3(1., .93, .84) * glint * .55;
    gl_FragColor = vec4(beforeDevelop(color), 1.);
  }`;

export interface DiscPortrait {
  readonly mesh: THREE.Mesh;
  readonly uniforms: {
    readonly time: THREE.IUniform<number>;
    /** Segundos desde que el retrato empezó a armarse. */
    readonly reveal: THREE.IUniform<number>;
    /** De 0, puntos sueltos, a 1, foto continua. */
    readonly merge: THREE.IUniform<number>;
    /** De 0, armado, a 1, todos los discos se fueron. */
    readonly leave: THREE.IUniform<number>;
  };
  touch(x: number, y: number, radius: number): void;
}

function discShape(segments: number): THREE.BufferGeometry {
  const thickness = 0.09;
  const front = new THREE.CircleGeometry(0.5, segments).translate(0, 0, thickness / 2);
  const back = new THREE.CircleGeometry(0.5, segments)
    .rotateY(Math.PI)
    .translate(0, 0, -thickness / 2);
  const rim = new THREE.CylinderGeometry(0.5, 0.5, thickness, segments, 1, true).rotateX(
    Math.PI / 2,
  );
  return mergeGeometries([front, back, rim]);
}

/** Miles de discos que forman la foto: cada uno muestra su pedazo por una cara y negro por la otra. */
export function discPortrait(options: {
  photo: THREE.Texture;
  relief: THREE.Texture;
  compact: boolean;
  random: Random;
}): DiscPortrait {
  const { photo, relief, compact, random } = options;
  const columns = compact ? 56 : 84;
  const rows = Math.round((columns * BOARD.height) / BOARD.width);
  const count = columns * rows;

  const cells = new Float32Array(count * 2);
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    cells.set([((i % columns) + 0.5) / columns, (Math.floor(i / columns) + 0.5) / rows], i * 2);
    seeds.set([random(), random(), random(), random()], i * 4);
  }
  const shape = discShape(compact ? 14 : 20);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = shape.index;
  geometry.setAttribute("position", shape.getAttribute("position"));
  geometry.setAttribute("normal", shape.getAttribute("normal"));
  geometry.setAttribute("cell", new THREE.InstancedBufferAttribute(cells, 2));
  geometry.setAttribute("seed", new THREE.InstancedBufferAttribute(seeds, 4));
  geometry.instanceCount = count;

  const touches = Array.from({ length: TOUCHES }, () => new THREE.Vector4(0, 0, -99, 0));
  const { width } = photo.image as { width: number };
  const uniforms = {
    photo: { value: photo },
    relief: { value: relief },
    board: { value: new THREE.Vector2(BOARD.width, BOARD.height) },
    face: { value: new THREE.Vector2(FACE.x, FACE.y) },
    touches: { value: touches },
    cellSize: { value: BOARD.width / columns },
    blockLod: { value: Math.log2(width / columns) },
    time: { value: 0 },
    reveal: { value: 0 },
    merge: { value: 0 },
    leave: { value: 0 },
  };
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT }),
  );
  mesh.frustumCulled = false;

  let next = 0;
  return {
    mesh,
    uniforms,
    touch(x, y, radius) {
      touches[next]?.set(x, y, uniforms.time.value, radius);
      next = (next + 1) % TOUCHES;
    },
  };
}
