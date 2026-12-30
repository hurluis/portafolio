import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";

import { NOISE_GLSL } from "../../noise.glsl";
import { ATMOSPHERE_GLSL } from "./atmosphere.glsl";
import { fieldMaterial, type FieldUniforms } from "./field";
import { BRIDGE, BRIDGE_PILLARS, FJORD_GLSL, SUN_MAP_GLSL, WATER_LEVEL } from "./fjord";

/** Dónde termina la pradera y empieza la bajada al agua. */
export const shoreAt = (x: number): number =>
  -15 + 1.5 * Math.sin(x * 0.21 + 1) + 0.8 * Math.sin(x * 0.53);
export const SHORE_GLSL = /* glsl */ `
  float shoreAt(float x) { return -15. + 1.5 * sin(x * .21 + 1.) + .8 * sin(x * .53); }`;

/** Abanico que viaja con la cámara: muy tupido al pie y abierto hacia el horizonte. */
const REACH = { near: 0.05, far: 420, turn: 1.3 } as const;

const PILLARS = BRIDGE_PILLARS.map((k) =>
  BRIDGE.from.map((from, axis) => (from + (BRIDGE.to[axis]! - from) * k).toFixed(2)).join(", "),
);

/** Tres copias de la baldosa de oleaje, a tamaños y giros distintos para que no se note que se repite. */
const SWELL_GLSL = /* glsl */ `
  uniform sampler2D ripples;
  uniform float time;
  const mat2 TURN_A = mat2(.96, .28, -.28, .96), TURN_B = mat2(.62, -.78, .78, .62), TURN_C = mat2(-.33, .94, -.94, -.33);
  const float LONG = 15., MID = 4.3, SHORT = 1.13;
  // La brisa pasa por franjas: unas partes quedan de espejo y otras se rizan.
  float breezeAt(vec2 at) {
    float gust = noise(at * vec2(.055, .16) + vec2(time * .02, time * .05)) * .6 + noise(at * vec2(.21, .50) - vec2(time * .05, 0.)) * .4;
    return smoothstep(.40, .78, gust);
  }
  vec3 swellOf(float breeze) { return vec3(.016 + .046 * breeze, .012 + .10 * breeze, .010 + .14 * breeze); }`;

/**
 * El fiordo: oleaje que se mueve de verdad, reflejo con rugosidad, el fondo que se alcanza a ver en la
 * orilla con su red de luz, espuma, y las chispas del sol. `hidden` es lo que no hace falta reflejar y `mirrored`, lo que solo se ve
 * en el reflejo.
 */
export function lake(
  uniforms: FieldUniforms,
  swell: THREE.Texture,
  compact: boolean,
  { hidden, mirrored }: { hidden: readonly THREE.Object3D[]; mirrored: THREE.Object3D },
): THREE.Mesh {
  const resolution = compact ? 896 : 1536;
  const water = new Reflector(
    new THREE.PlaneGeometry(1, 1, compact ? 70 : 140, compact ? 110 : 240),
    {
      textureWidth: resolution,
      textureHeight: resolution / 2,
      clipBias: 0.003,
      multisample: 0,
    },
  );
  const mirror = water.getRenderTarget().texture;
  mirror.generateMipmaps = true;
  mirror.minFilter = THREE.LinearMipmapLinearFilter;
  const plain = water.material as THREE.ShaderMaterial;
  const textureMatrix = plain.uniforms["textureMatrix"]?.value as THREE.Matrix4;
  plain.dispose();

  const material = fieldMaterial(uniforms, {
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      varying float vHigh;
      ${NOISE_GLSL}
      ${SWELL_GLSL}
      void main() {
        vec2 ahead = -vec2(viewMatrix[0][2], viewMatrix[2][2]);
        float turn = position.x * ${(REACH.turn * 2).toFixed(2)};
        float away = ${REACH.near} * pow(${(REACH.far / REACH.near).toFixed(1)}, .5 + position.y);
        ahead = normalize(ahead) * mat2(cos(turn), -sin(turn), sin(turn), cos(turn));
        vec2 at = cameraPosition.xz + ahead * away;
        // De cerca el agua sube y baja de verdad: por eso moja y destapa las piedras.
        float level = max(log2(away * 1.2), 0.), breeze = breezeAt(at);
        vec3 swell = swellOf(breeze);
        vHigh = textureLod(ripples, TURN_A * at / LONG, level).b * LONG * swell.x
          + textureLod(ripples, TURN_B * at / MID, level + 1.8).b * MID * swell.y;
        vHigh *= 1. - smoothstep(20., 60., away);
        vWorld = vec3(at.x, ${WATER_LEVEL.toFixed(2)} + vHigh, at.y);
        gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D mirror, rockSkin;
      uniform mat4 textureMatrix;
      varying vec3 vWorld;
      varying float vHigh;
      ${NOISE_GLSL}
      ${ATMOSPHERE_GLSL}
      ${SWELL_GLSL}
      ${FJORD_GLSL}
      ${SUN_MAP_GLSL}
      const float WATER = ${WATER_LEVEL.toFixed(2)};
      const vec3 ABSORB = vec3(5.2, 1.5, 1.35);

      // Lo que el agua quieta vería al mirar hacia ese lado.
      vec3 mirrored(vec3 from, vec3 dir, float blur) {
        vec3 hit = from + dir * 34.;
        vec4 on = textureMatrix * vec4(hit.x, -hit.z, hit.y - WATER, 1.);
        vec2 uv = on.xy / on.w;
        // A los lados la imagen se dobla hacia adentro, y no se nota dónde termina. Por encima del espejo
        // solo quedaría cielo.
        vec3 seen = textureLod(mirror, 1. - abs(1. - abs(uv)), blur).rgb;
        return mix(seen, skyBase(dir), smoothstep(.80, 1.12, uv.y));
      }
      // Argollas: donde salta un pez y alrededor de las patas del puente.
      vec2 ring(vec2 away, float front, float width, float tight) {
        float far_ = length(away), at_ = far_ - front;
        return away / max(far_, .01) * sin(at_ * tight) * exp(-at_ * at_ / (width * width));
      }
      vec2 rings(vec2 at) {
        vec2 cell = floor(at / 5.), sum = vec2(0.);
        float seed = hash21(cell + 3.), beat = time * .13 + seed * 7., life = fract(beat);
        vec2 spot = (vec2(hash21(cell + floor(beat)), hash21(cell - floor(beat) - 9.)) * .5 + .25) * 5.;
        sum += ring(at - cell * 5. - spot, life * 1.5, .10 + life * .14, 34.) * pow(1. - life, 2.) * step(.62, seed) * .32;
        vec2 legs[${PILLARS.length}] = vec2[](${PILLARS.map((at) => `vec2(${at})`).join(", ")});
        for (int i = 0; i < ${PILLARS.length}; i++) {
          vec2 away = at - legs[i];
          float far_ = length(away);
          sum += away / max(far_, .01) * sin(far_ * 11. - time * 2.4) * .10 * exp(-far_ * .9);
        }
        return sum;
      }
      void main() {
        vec2 at = vWorld.xz;
        vec3 view = cameraPosition - vWorld;
        float distance_ = length(view);
        view /= distance_;

        // --- Superficie: tres tamaños de ola, cada uno con el filtro que le toca.
        float breeze = breezeAt(at);
        vec3 swell = swellOf(breeze);
        vec2 a = TURN_A * at / LONG, b = TURN_B * at / MID + time * vec2(.004, .010), c = TURN_C * at / SHORT - time * vec2(.031, .012);
        vec4 long_ = texture2D(ripples, a), mid = texture2D(ripples, b), short_ = texture2D(ripples, c);
        vec2 slope = long_.rg * TURN_A * swell.x + mid.rg * TURN_B * swell.y + short_.rg * TURN_C * swell.z;
        slope += rings(at) * exp(-distance_ * .03);
        // Lo que ya no cabe en un píxel no desaparece: se vuelve aspereza.
        vec3 grain = log2(max(fwidth(at.x) + fwidth(at.y), 1e-4) * ${compact ? 256 : 512}. / vec3(LONG, MID, SHORT));
        vec3 lost = smoothstep(vec3(-1.), vec3(6.), grain) * swell;
        float rough = sqrt(dot(lost, lost)) * .75;
        vec3 n = normalize(vec3(-slope.x, 1., -slope.y));
        // Las caras que miran para otro lado no se ven desde aquí.
        n = normalize(n + view * max(.02 - dot(n, view), 0.) * 1.4);

        float facing = max(dot(n, view), 0.);
        float fresnel = .02 + .98 * pow(1. - facing, 5. * exp(-2.69 * rough)) / (1. + 22.7 * pow(rough, 1.5));

        // --- Reflejo: con brisa se estira hacia abajo y se desenfoca.
        vec3 bounce = reflect(-view, n);
        bounce.y = abs(bounce.y) + .004;
        vec3 seen = vec3(0.);
        float stretch = .004 + rough * .34;
        for (float i = -1.5; i < 2.; i++)
          seen += mirrored(vWorld, normalize(bounce + vec3(0., i * stretch, 0.)), rough * 13.) * .25;

        // Lo más encendido se refleja un poco lavado; si no, la nieve al sol parece brasa.
        seen = mix(seen, vec3(dot(seen, vec3(.2126, .7152, .0722))), .55 * smoothstep(.10, 1.2, seen.r));

        // --- Lo que hay debajo: el rayo se quiebra al entrar y baja hasta tocar fondo.
        vec2 uv = fjordUv(at);
        bool mapped = uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.;
        float depth = mapped ? vHigh - textureLod(fjord, uv, 1.).b : 1.;
        // La sombra de un cerro se difumina dentro del agua: por eso se lee en varios puntos.
        float sunny = 1.;
        if (mapped) {
          sunny = 0.;
          for (float i = -2.; i < 3.; i++) sunny += sunHere(at + vec2(i * .35, i * .8)) * .2;
        }
        vec3 down = refract(-view, n, .75), bed = vWorld;
        float path = max(depth, 0.) / max(-down.y, .2);
        for (int i = 0; i < 2; i++) {
          bed = vWorld + down * path;
          path = max(vWorld.y - WATER - textureLod(fjord, fjordUv(bed.xz), 1.).b, 0.) / max(-down.y, .2);
        }
        path = mapped ? path : 1.;
        float sunk = path * max(-down.y, .2);
        // El mapa del fondo es bajito; en la mitad del canal se hunde mucho más de lo que dice.
        float deep = 1. + 7. * smoothstep(.16, .52, sunk);
        vec3 sky = skyBase(vec3(0., 1., 0.)), beam = sunlight * mix(5.4, 8.2, smoothstep(.2, .45, sun.y)) * day * sunny * max(sun.y, 0.);
        vec3 clear_ = exp(-ABSORB * (path + sunk * .5) * deep), floor_ = vec3(0.);
        vec2 stones = bed.xz, along = dFdx(stones), across = dFdy(stones);
        // Donde ya no llega la luz no hay fondo que dibujar.
        if (clear_.b > .004) {
        vec4 pebbles = textureGrad(rockSkin, stones / 1.3, along / 1.3, across / 1.3), slabs = textureGrad(rockSkin, stones / 5.1 + .3, along / 5.1, across / 5.1);
        floor_ = mix(vec3(.10, .088, .058), vec3(.34, .30, .22), pebbles.a * .6 + slabs.a * .4) * (.25 + 1.1 * pebbles.b * slabs.b * 2.);
        floor_ = mix(floor_, vec3(.040, .062, .020), smoothstep(.50, .70, noise(bed.xz * 1.7) * .6 + slabs.a * .4) * .8);
        // Red de luz: cada ola es un lente, y donde su curvatura enfoca, el fondo brilla.
        vec2 lens = bed.xz + sun.xz * sunk * .7;
        float focus_ = textureLod(ripples, TURN_B * lens / 2.1 + time * .012, 1.6).a + textureLod(ripples, TURN_C * lens / 1.7 - time * .014, 1.6).a;
        float net = clamp(.30 / max(abs(1. - focus_ * .034), .11), .25, 2.7);
        floor_ *= sky * 2.2 + beam * mix(1., net * 1.5, smoothstep(.01, .10, sunk));
        }
        // El agua también brilla por dentro: verde claro donde es bajita y en las crestas a contraluz.
        vec3 glow = vec3(.022, .150, .150) * (dot(sky, vec3(.33)) * 4.6 + dot(beam, vec3(.33)) * 1.2);
        glow += vec3(.02, .16, .12) * sunlight * day * sunny * max(vHigh * 5., 0.) * pow(max(dot(-view, sun), 0.) * .5 + .5, 4.);
        vec3 body = floor_ * clear_ + mix(glow * .38, glow, exp(-sunk * 3.)) * (1. - clear_);

        vec3 color = mix(body, seen, clamp(fresnel * 1.06 + .26, 0., 1.));

        // --- Camino de sol: aspereza para lo lejano, y chispas sueltas en las crestas de cerca.
        float a2 = max(rough * rough, .0009) * 2.2, high = max(dot(n, normalize(view + sun)), 0.);
        float lobe = a2 / max(pow(high * high * (a2 - 1.) + 1., 2.), 1e-6);
        float spark = smoothstep(.55, 1.1, texture2D(ripples, TURN_A * at / .37 + time * .05).b * 9. + noise(at * 9. + time * 2.) * .7);
        color += sunlight * min(lobe * .020, 9.) * (.35 + 2.4 * spark) * day * sunny;

        // Destellos: crestas chiquitas que por un instante quedan de cara al sol.
        vec4 chop = texture2D(ripples, TURN_C * at / .52 + time * vec2(.09, -.05));
        if (distance_ < 46.) {
          float tilt = dot(chop.rg, sun.xz) * .16 + dot(slope, sun.xz) * 1.6;
          float glint = smoothstep(.44, .70, tilt + noise(at * vec2(11., 30.) - time * 1.7) * .36) * smoothstep(46., 6., distance_);
          color += sunlight * vec3(1., .92, .72) * glint * 2.2 * day * sunny;
        }

        // --- Orilla: el agua lame la piedra, deja un hilo de espuma y se devuelve.
        if (depth < .12 && distance_ < 90.) {
        float edge = depth + (noise(at * 3.1 + time * .12) - .5) * .05;
        float lap = edge - .035 - .030 * sin(time * .9 + noise(at * .7) * 9.);
        // Burbujas: huecos redondos que se abren y se cierran con las olas.
        float lace = noise(at * 13. + slope * 4. + time * .2) * .45 + noise(at * 37. - time * .3) * .35 + noise(at * 83. + time * .4) * .2;
        float foam = smoothstep(.020, .0, abs(lap)) * smoothstep(.48, .62, lace) + smoothstep(.020, .0, edge) * smoothstep(.44, .60, lace);
        color = mix(color, vec3(.78, .80, .80) * (sky * 2.2 + beam * 1.1), clamp(foam, 0., 1.) * .8 * smoothstep(90., 30., distance_));
        }
        // El alfa le dice a la cámara que esto se mueve solo, y que no junte tantos cuadros.
        gl_FragColor = vec4(mix(color, throughAir(color, vWorld), .4), .25);
      }`,
  });
  material.uniforms["mirror"] = { value: mirror };
  material.uniforms["ripples"] = { value: swell };
  material.uniforms["textureMatrix"] = { value: textureMatrix };
  water.material = material;

  // El reflejo solo dibuja lo lejano, porque el pasto no alcanza a verse en el agua, y se refresca un
  // cuadro sí y otro no: con las olas encima no se nota.
  const reflect = water.onBeforeRender.bind(water);
  let fresh = false;
  water.onBeforeRender = (...frame) => {
    fresh = !fresh;
    if (!fresh) return;
    for (const piece of hidden) piece.visible = false;
    mirrored.visible = true;
    reflect(...frame);
    mirrored.visible = false;
    for (const piece of hidden) piece.visible = true;
  };
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, WATER_LEVEL, 0);
  water.frustumCulled = false;
  return water;
}
