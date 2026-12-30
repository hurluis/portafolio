import * as THREE from "three";

import { NOISE_GLSL } from "../../noise.glsl";
import { ATMOSPHERE_GLSL } from "./atmosphere.glsl";
import { fieldMaterial, type FieldUniforms } from "./field";
import { FJORD_GLSL, SECTOR, SUN_MAP_GLSL, WATER_LEVEL } from "./fjord";
import { SKIN_GLSL } from "./surfaces";

/** Pedazos en que se parte el terreno, a lo ancho y a lo hondo. */
const PIECES = { across: 8, deep: 4 } as const;
/** Alturas entre las que cabe todo el relieve: sirven para saber si un pedazo se alcanza a ver. */
const SPAN = { middle: 17, half: 25 } as const;

/**
 * Abanico de terreno frente a la cámara, en pedazos: el que queda fuera de cuadro ni se calcula, y los
 * demás se pintan de cerca a lejos, para no gastar en lo tapado.
 */
function fan(columns: number, rows: number): THREE.BufferGeometry[] {
  const [wide, deep] = [columns / PIECES.across, rows / PIECES.deep];
  return Array.from({ length: PIECES.across * PIECES.deep }, (_, piece) => {
    const [left, front] = [
      (piece % PIECES.across) * wide,
      Math.floor(piece / PIECES.across) * deep,
    ];
    const geometry = new THREE.PlaneGeometry(1, 1, wide, deep);
    const position = geometry.getAttribute("position");
    for (let i = 0; i < position.count; i++) {
      const across = (left + (i % (wide + 1))) / columns;
      const along = (front + Math.floor(i / (wide + 1))) / rows;
      const turn = SECTOR.to - across * (SECTOR.to - SECTOR.from);
      const away = SECTOR.near * (SECTOR.far / SECTOR.near) ** along;
      position.setXYZ(i, Math.sin(turn) * away, 0, -Math.cos(turn) * away);
    }
    // La altura la pone el sombreador: aquí se deja el espacio.
    geometry.computeBoundingSphere();
    const room = geometry.boundingSphere as THREE.Sphere;
    room.center.y = SPAN.middle;
    room.radius = Math.hypot(room.radius, SPAN.half);
    return geometry;
  });
}

/**
 * Roca, pasto y nieve: cada uno donde la pendiente, la altura y las grietas lo dejan estar. Las que se ven
 * en el agua (`mirrored`) van con menos malla y sin el grano fino, que las olas borran.
 */
export function mountains(
  uniforms: FieldUniforms,
  { compact, mirrored = false }: { compact: boolean; mirrored?: boolean },
): THREE.Group {
  const material = fieldMaterial(
    uniforms,
    {
      vertexShader: /* glsl */ `
        varying vec3 vWorld;
        ${FJORD_GLSL}
        void main() {
          vWorld = position;
          vWorld.y = ${WATER_LEVEL.toFixed(2)} + textureLod(fjord, fjordUv(position.xz), ${compact ? "1." : "1.3"}).b;
          gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vWorld;
        uniform sampler2D openSky;
        uniform float time, detail;
        ${NOISE_GLSL}
        ${ATMOSPHERE_GLSL}
        ${FJORD_GLSL}
        ${SKIN_GLSL}
        ${SUN_MAP_GLSL}
        const float WATER = ${WATER_LEVEL.toFixed(2)};
        void main() {
          vec2 uv = fjordUv(vWorld.xz);
          vec4 land = texture2D(fjord, uv);
          float height = land.b, gully = land.a, above = vWorld.y - WATER;
          vec3 dir = vWorld - cameraPosition;
          float distance_ = length(dir);
          dir /= distance_;
          vec3 ground = vec3(land.r, sqrt(max(1. - dot(land.rg, land.rg), .01)), land.g);

          // La misma piedra a tres tamaños: paredes, bloques y grano.
          mat2x3 walk = mat2x3(dFdx(vWorld), dFdy(vWorld)) * detail;
          // En un acantilado manda la cara real de la malla: con la normal del mapa la piedra se estiraría.
          vec3 face = normalize(cross(walk[0], walk[1]));
          face *= sign(dot(face, -dir));
          vec3 sides = sidesOf(normalize(ground * .35 + face));
          float upright_ = min(ground.y, face.y + .12);
          Skin wall = skinAt(rockSkin, vWorld, walk, sides, 29.), block = skinAt(rockSkin, vWorld + 5., walk, sides, 7.3);
          Skin sward = skinAt(turfSkin, vWorld, walk, sides, 6.), tuft = Skin(vec3(0.), .5, .5), grit = tuft;
          #if !MIRRORED
            grit = skinAt(rockSkin, vWorld + 11., walk, sides, 1.9);
          #endif
          // De cerca aparece el grano fino, el que se alcanza a tocar.
          float close_ = smoothstep(${compact ? "9., 4." : "24., 9."}, distance_);
          Skin dust = Skin(vec3(0.), .5, .5);
          if (close_ > 0.) dust = skinAt(rockSkin, vWorld + 3., walk, sides, .53);
          float relief = wall.high * .40 + block.high * .38 + grit.high * .22 + (dust.high - .5) * .30 * close_;

          float patches = fbm(vWorld.xz * .20 + 3.), spots = noise(vWorld.xz * 1.3);
          // El pasto entra por las grietas y las repisas, y se rinde donde la pared se para.
          float grows = upright_ - .60 + (patches - .5) * .62 + gully * .16 + (.5 - relief) * .75;
          grows -= smoothstep(12., 32., height + (patches - .5) * 14.) * .55;
          grows += (sward.high - .5) * .22 - smoothstep(.55, .12, above + distance_ * .0022) * .9;
          grows -= smoothstep(.50, .72, noise(vWorld.xz * .34 + 30.) * .7 + spots * .3) * .42 * smoothstep(18., 8., height);
          float grass = smoothstep(-.05, .07, grows);
          if (grass > 0. && MIRRORED == 0) tuft = skinAt(turfSkin, vWorld + 7., walk, sides, 1.5);

          vec3 rock = mix(vec3(.052, .047, .046), vec3(.205, .180, .158), smoothstep(.25, .85, wall.tint * .55 + block.tint * .45));
          rock *= .34 + 1.32 * relief;
          // Líquenes claros y chorreones negros de agua.
          rock = mix(rock, vec3(.235, .222, .180) * (.6 + .8 * grit.high), smoothstep(.60, .74, block.tint * .6 + grit.tint * .4) * .55);
          rock *= 1. - .5 * smoothstep(.55, .80, noise(vec2((vWorld.x + vWorld.z) * 1.1, vWorld.y * .13))) * (1. - ground.y);

          vec3 lush = mix(vec3(.020, .034, .009), vec3(.080, .092, .022), smoothstep(.25, .85, sward.tint * .5 + tuft.tint * .3 + patches * .25));
          lush = mix(lush, vec3(.118, .092, .028), smoothstep(.42, .72, patches + (tuft.tint - .5) * .4) * smoothstep(1., 16., height) * .7);
          lush *= .22 + 1.5 * (sward.high * .5 + tuft.high * .5);
          vec3 color = mix(rock, lush, grass);

          vec3 bump = mix(wall.bump * 1.1 + block.bump * mix(.95, 1.35, close_) + grit.bump * mix(.6, 1.2, close_) + dust.bump * .9 * close_, sward.bump * .95 + tuft.bump * .95, grass);
          // En la pared parada el mapa solo cambia hacia los lados y dibujaría rayas de arriba abajo.
          vec3 base = normalize(mix(ground, face, smoothstep(.62, .25, face.y) * .8));
          // Con el sol de refilón cada filo se encendería como un hilo: ahí el relieve pesa menos.
          vec3 n = normalize(base + bump * mix(.42, 1., smoothstep(-.05, .55, dot(base, sun))));

          // La nieve que queda en verano: lenguas al fondo de las cárcavas.
          float cold = height * .55 + patches * 7. - gully * 15. + (.5 - relief) * 5.;
          float snow = smoothstep(17., 17.8, cold) * smoothstep(.36, .52, ground.y);
          color = mix(color, vec3(.80, .84, .90), snow);
          n = normalize(mix(n, ground, snow * .8));
          // La marea deja la piedra limpia y, más abajo, negra de algas y mojada.
          color = mix(color, vec3(.20, .182, .160) * (.35 + 1.2 * relief), smoothstep(.50, .15, above) * (1. - grass) * smoothstep(110., 60., distance_));
          color *= mix(.22, 1., smoothstep(.0, .15, above + (block.high - .5) * .10));

          float high = smoothstep(.2, .45, sun.y);
          float light = texture2D(sunMap, uv).r;
          float open = texture2D(openSky, uv).r, hollow = mix(relief, sward.high * .5 + tuft.high * .5, grass);
          open *= mix(.55, 1., open) * mix(.45, 1.15, smoothstep(.15, .65, hollow));
          float wrap = .10 + .12 * grass, facing = max((dot(n, sun) + wrap) / (1. + wrap), 0.);
          // El grano hondo se queda en sombra cuando la luz llega rasante.
          facing *= smoothstep(-.12, .30, dot(n, sun) + (hollow - .42) * .8);
          vec3 lit = sunlight * mix(5.4, 8.2, high) * facing * light * day;
          lit += skyBase(normalize(n + vec3(0., .7, 0.))) * mix(2.8, 3.1, high) * open;
          // El agua devuelve el cielo sobre la piedra de la orilla.
          lit += skyBase(vec3(0., 1., 0.)) * 2.4 * exp(-max(above, 0.) * .45) * (1. - .6 * n.y) * high;
          // Luz que rebota de la ladera de enfrente.
          lit += sunlight * vec3(.20, .22, .13) * mix(.2, .9, high) * max(-dot(n, vec3(sun.x, 0., sun.z)), 0.) * day * open;
          // Pasto a contraluz: la hoja deja pasar el sol.
          lit += sunlight * vec3(.9, 1., .2) * grass * light * day * pow(max(dot(dir, sun), 0.), 3.) * 1.4;
          color *= lit;

          // Un banco de niebla baja al fondo del fiordo.
          float low = above + (noise(vec2(dir.x * 6. + time * .015, above * .8 - time * .02)) - .5) * 5.;
          float mist = exp(-max(low, 0.) * .55) * mix(.72, .22, high) * smoothstep(75., 150., distance_);
          gl_FragColor = vec4(fjordAir(color, vWorld, mist), 1.);
        }`,
    },
    { defines: { MIRRORED: mirrored ? 1 : 0 } },
  );
  const [columns, rows] = compact ? [416, 240] : [896, 520];
  const less = mirrored ? 2 : 1;
  const group = new THREE.Group();
  group.add(...fan(columns / less, rows / less).map((piece) => new THREE.Mesh(piece, material)));
  return group;
}
